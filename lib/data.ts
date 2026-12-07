import Papa from "papaparse";
import { readSheet } from "read-excel-file/browser";
import type { ColumnKind, ColumnMeta, Dataset, DatasetConfig, TaskType } from "./types";
import { withBasePath } from "./base-path";
import { parseNumeric } from "./utils";
import { TITANIC_FEATURES, IRIS_FEATURES, TIPS_FEATURES } from "./samples";

const MAX_BYTES = 50 * 1024 * 1024;
const MAX_ROWS = 100_000;
const UNIQUE_TRACK_LIMIT = 5000;
const NUMERIC_SAMPLE_LIMIT = 8000;
const TOP_VALUE_TRACK_LIMIT = 400;

export class DatasetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatasetError";
  }
}

function normalizeHeader(raw: unknown, index: number): string {
  const text = raw === null || raw === undefined ? "" : String(raw).trim();
  return text || `Kolom ${index + 1}`;
}

function normalizeCell(value: unknown): string | number | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const hasTime = value.getHours() || value.getMinutes() || value.getSeconds();
    return hasTime ? value.toISOString().slice(0, 19).replace("T", " ") : value.toISOString().slice(0, 10);
  }
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean") return value ? "true" : "false";
  const text = String(value).replace(/\r\n/g, "\n").trim();
  return text === "" ? null : text;
}

function isDateLike(value: string): boolean {
  const text = value.trim();
  if (!text || text.length < 6) return false;
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}([ T].*)?$/.test(text)) return true;
  if (/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}([ T].*)?$/.test(text)) return true;
  if (
    /^\d{1,2}\s+(jan|feb|mar|apr|mei|may|jun|jul|agu|aug|sep|okt|oct|nov|des|dec)[a-z]*\s+\d{2,4}/i.test(
      text,
    )
  ) {
    return true;
  }
  return false;
}

function dedupeHeaders(headers: string[]): string[] {
  const seen = new Map<string, number>();
  return headers.map((header) => {
    const count = seen.get(header) ?? 0;
    seen.set(header, count + 1);
    return count === 0 ? header : `${header} (${count + 1})`;
  });
}

function buildDataset(
  fileName: string,
  source: Dataset["source"],
  headerRow: unknown[],
  rawRows: unknown[][],
  extraWarnings: string[] = [],
): Dataset {
  const warnings = [...extraWarnings];
  const maxWidth = Math.max(headerRow.length, ...rawRows.map((row) => row.length), 0);
  if (maxWidth === 0) throw new DatasetError("File tidak memiliki kolom yang bisa dibaca.");

  const headers = headerRow.map((cell, index) => normalizeHeader(cell, index));
  while (headers.length < maxWidth) headers.push(`Kolom ${headers.length + 1}`);

  const widthUsed = Math.max(
    headers.length,
    ...rawRows.map((row) => {
      let last = -1;
      row.forEach((cell, index) => {
        if (cell !== null && cell !== undefined && String(cell).trim() !== "") last = index;
      });
      return last + 1;
    }),
    0,
  );

  const finalHeaders = dedupeHeaders(headers.slice(0, widthUsed));
  const rows: (string | number | null)[][] = [];

  for (const rawRow of rawRows) {
    if (rawRow.every((cell) => cell === null || cell === undefined || String(cell).trim() === "")) {
      continue;
    }
    const row: (string | number | null)[] = [];
    for (let index = 0; index < widthUsed; index += 1) {
      row.push(normalizeCell(rawRow[index]));
    }
    rows.push(row);
  }

  if (rows.length === 0) throw new DatasetError("File tidak memiliki baris data.");
  if (rows.length > MAX_ROWS) {
    rows.length = MAX_ROWS;
    warnings.push(
      `Dataset dipotong menjadi ${MAX_ROWS.toLocaleString("id-ID")} baris agar tetap stabil di browser.`,
    );
  }

  const meta = inferColumnMeta(finalHeaders, rows);
  const emptyCount = meta.filter((column) => column.kind === "empty").length;
  if (emptyCount > 0) {
    warnings.push(`${emptyCount} kolom kosong akan diabaikan secara otomatis.`);
  }
  if (rows.length > 20_000) {
    warnings.push(
      "Dataset cukup besar. Latih dengan mode cepat dan pilih beberapa algoritma saja agar proses tidak terlalu lama.",
    );
  }

  return {
    fileName,
    source,
    columns: finalHeaders,
    rows,
    meta,
    rowCount: rows.length,
    warnings,
  };
}

export async function parseDatasetFile(file: File): Promise<Dataset> {
  if (file.size > MAX_BYTES) {
    throw new DatasetError("Ukuran file maksimal 50 MB. Pecah dataset atau gunakan sampel data.");
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".xls")) {
    throw new DatasetError(
      "Format .xls lama belum didukung. Simpan ulang file sebagai .xlsx atau .csv terlebih dahulu.",
    );
  }

  if (lower.endsWith(".csv") || lower.endsWith(".txt") || lower.endsWith(".tsv")) {
    const buffer = await file.arrayBuffer();
    let text = "";
    let usedFallback = false;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    } catch {
      text = new TextDecoder("windows-1252").decode(buffer);
      usedFallback = true;
    }
    text = text.replace(/^\uFEFF/, "");
    if (!text.trim()) throw new DatasetError("File CSV kosong.");

    const parsed = Papa.parse<string[]>(text, {
      header: false,
      skipEmptyLines: "greedy",
      dynamicTyping: false,
    });
    if (parsed.data.length < 2) {
      throw new DatasetError("CSV harus memiliki baris judul dan minimal satu baris data.");
    }
    const [header, ...rows] = parsed.data;
    const warnings = usedFallback
      ? ["File terdeteksi memakai encoding non-UTF-8. Teks dibaca dengan Windows-1252."]
      : [];
    if (parsed.errors.length > 0) {
      warnings.push(`Beberapa baris CSV memiliki format tidak standar (${parsed.errors.length} peringatan parser).`);
    }
    return buildDataset(file.name, "csv", header, rows, warnings);
  }

  if (lower.endsWith(".xlsx")) {
    const excelRows = (await readSheet(file)) as unknown[][];
    if (!excelRows.length) throw new DatasetError("File Excel kosong.");
    const [header, ...rows] = excelRows;
    return buildDataset(file.name, "excel", header, rows, [
      "Hanya sheet pertama yang dibaca dari file Excel.",
    ]);
  }

  throw new DatasetError("Format belum didukung. Gunakan file .csv atau .xlsx.");
}

export async function loadSampleFile(sampleFile: string, displayName: string): Promise<Dataset> {
  const response = await fetch(withBasePath(sampleFile));
  if (!response.ok) throw new DatasetError("Dataset contoh gagal dimuat.");
  const text = await response.text();
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), {
    header: false,
    skipEmptyLines: "greedy",
    dynamicTyping: false,
  });
  if (parsed.data.length < 2) throw new DatasetError("Dataset contoh tidak valid.");
  const [header, ...rows] = parsed.data;
  return buildDataset(displayName, "sample", header, rows, []);
}

export function inferColumnMeta(columns: string[], rows: (string | number | null)[][]): ColumnMeta[] {
  const rowCount = rows.length;

  return columns.map((name, columnIndex) => {
    let missing = 0;
    let nonNull = 0;
    let numericCount = 0;
    let dateCount = 0;
    const numericSample: number[] = [];
    const uniqueSet = new Set<string>();
    const frequencies = new Map<string, number>();
    const samples: string[] = [];

    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      const raw = rows[rowIndex][columnIndex];
      if (raw === null || raw === undefined || raw === "") {
        missing += 1;
        continue;
      }
      nonNull += 1;
      const text = String(raw);
      if (uniqueSet.size < UNIQUE_TRACK_LIMIT) uniqueSet.add(text);
      if (frequencies.size < TOP_VALUE_TRACK_LIMIT || frequencies.has(text)) {
        frequencies.set(text, (frequencies.get(text) ?? 0) + 1);
      }
      if (samples.length < 5 && !samples.includes(text)) samples.push(text.length > 60 ? `${text.slice(0, 57)}…` : text);

      const number = parseNumeric(raw);
      if (number !== null) {
        numericCount += 1;
        if (numericSample.length < NUMERIC_SAMPLE_LIMIT) numericSample.push(number);
      } else if (typeof raw === "string" && isDateLike(raw)) {
        dateCount += 1;
      }
    }

    let kind: ColumnKind = "empty";
    if (nonNull > 0) {
      const numericRatio = numericCount / nonNull;
      const dateRatio = dateCount / nonNull;
      if (numericRatio >= 0.9) kind = "numeric";
      else if (dateRatio >= 0.9) kind = "datetime";
      else kind = "categorical";
    }

    let min: number | undefined;
    let max: number | undefined;
    let mean: number | undefined;
    let median: number | undefined;
    if (kind === "numeric" && numericSample.length > 0) {
      const sorted = [...numericSample].sort((a, b) => a - b);
      min = sorted[0];
      max = sorted[sorted.length - 1];
      mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
      const middle = Math.floor(sorted.length / 2);
      median =
        sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
    }

    const topValues =
      kind === "categorical"
        ? [...frequencies.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 20)
            .map(([value]) => value)
        : undefined;

    const unique = uniqueSet.size;
    const uniqueRatio = nonNull > 0 ? unique / nonNull : 0;
    const idNamePattern =
      /(^|[_\s-])(id|uuid|guid|passengerid|index|no|nomor|kode|code|ticket|cabin)([_\s-]|$)/i;
    const isLikelyId =
      nonNull > 0 &&
      (idNamePattern.test(name) || (kind === "categorical" && unique > 30 && uniqueRatio > 0.9));
    const highCardinality = kind === "categorical" && unique > 50;

    return {
      name,
      kind,
      missing,
      unique,
      sampleValues: samples,
      min,
      max,
      mean,
      median,
      topValues,
      isLikelyId,
      isConstant: nonNull > 0 && unique <= 1,
      highCardinality,
      uniqueRatio,
    };
  });
}

function strongTargetMatch(columns: string[]): string | null {
  const patterns = [
    /^survived$/i,
    /^target$/i,
    /^label$/i,
    /^kelas$/i,
    /^class$/i,
    /^outcome$/i,
    /^churn$/i,
    /^diagnosis$/i,
    /^harga$/i,
    /^price$/i,
    /^tip$/i,
    /^species$/i,
    /^sales$/i,
    /^penjualan$/i,
    /^amount$/i,
    /^nilai$/i,
    /^score$/i,
    /^rating$/i,
    /^y$/i,
  ];
  for (const pattern of patterns) {
    const match = columns.find((column) => pattern.test(column.trim()));
    if (match) return match;
  }
  return null;
}

export function suggestTarget(dataset: Dataset): string {
  const strong = strongTargetMatch(dataset.columns);
  if (strong) return strong;
  const fillable = dataset.meta.filter(
    (column) => column.kind !== "empty" && column.kind !== "datetime" && !column.isConstant,
  );
  if (fillable.length > 0) return fillable[fillable.length - 1].name;
  return dataset.columns[dataset.columns.length - 1];
}

export function detectTask(meta: ColumnMeta | undefined): TaskType {
  if (!meta) return "classification";
  if (meta.kind === "numeric" && meta.unique > 15) return "regression";
  return "classification";
}

export interface SuggestedConfig {
  target: string;
  task: TaskType;
  features: string[];
  warnings: string[];
}

export function suggestConfig(dataset: Dataset, overrideTarget?: string): SuggestedConfig {
  const target = overrideTarget && dataset.columns.includes(overrideTarget)
    ? overrideTarget
    : suggestTarget(dataset);
  const targetMeta = dataset.meta.find((column) => column.name === target);
  const task = detectTask(targetMeta);
  const warnings: string[] = [];

  const features = dataset.meta
    .filter((column) => {
      if (column.name === target) return false;
      if (column.kind === "empty" || column.kind === "datetime") return false;
      if (column.isConstant) return false;
      if (column.isLikelyId) return false;
      return true;
    })
    .map((column) => column.name);

  if (features.length === 0) {
    warnings.push("Tidak ada fitur yang bisa dipakai selain kolom target.");
  }
  const highCard = dataset.meta.filter(
    (column) => column.highCardinality && features.includes(column.name),
  );
  if (highCard.length > 0) {
    warnings.push(
      `Kolom berkardinalitas tinggi (${highCard.map((column) => column.name).join(", ")}) akan dibatasi kategorinya saat encoding.`,
    );
  }
  const manyMissing = dataset.meta.filter(
    (column) => features.includes(column.name) && column.missing / dataset.rowCount > 0.5,
  );
  if (manyMissing.length > 0) {
    warnings.push(
      `Lebih dari 50% nilai kosong pada ${manyMissing.map((column) => column.name).join(", ")}; pertimbangkan untuk tidak memakainya.`,
    );
  }
  if (task === "regression" && targetMeta?.kind !== "numeric") {
    warnings.push("Target regresi seharusnya berupa angka. Periksa kembali pemilihan target.");
  }

  return { target, task, features, warnings };
}

export function recommendedConfig(
  dataset: Dataset,
  sampleId?: string,
): DatasetConfig & { warnings: string[] } {
  let target = suggestTarget(dataset);
  let task = detectTask(dataset.meta.find((column) => column.name === target));
  let features: string[] | null = null;

  if (sampleId === "iris") {
    target = "species";
    task = "classification";
    features = IRIS_FEATURES;
  } else if (sampleId === "titanic") {
    target = "survived";
    task = "classification";
    features = TITANIC_FEATURES;
  } else if (sampleId === "tips") {
    target = "tip";
    task = "regression";
    features = TIPS_FEATURES;
  }

  const suggestion = suggestConfig(dataset, target);
  const selected = features
    ? features.filter((feature) => dataset.columns.includes(feature))
    : suggestion.features;

  return {
    target,
    task,
    features: selected,
    testSize: 0.2,
    cvFolds: dataset.rowCount < 1000 ? 5 : 3,
    optimize: false,
    algorithms: [],
    nClusters: 3,
    warnings: suggestion.warnings,
  };
}

export function columnIssue(column: ColumnMeta, rowCount: number): string | null {
  if (column.kind === "empty") return "Semua nilai kosong";
  if (column.isConstant) return "Nilai konstan";
  if (column.isLikelyId) return "Terlihat seperti ID unik";
  if (column.kind === "datetime") return "Tanggal belum didukung sebagai fitur";
  if (column.highCardinality) return "Kategori sangat banyak";
  if (column.missing / rowCount > 0.5) return "Lebih dari 50% kosong";
  return null;
}
