import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type {
  Dataset,
  DatasetConfig,
  ManualPrediction,
  ModelResult,
  PredictionResult,
  TrainingReport,
} from "./types";
import {
  formatDuration,
  formatNumber,
  formatPercent,
  slugify,
} from "./utils";

export interface PdfReportInput {
  dataset: Dataset;
  config: DatasetConfig;
  report: TrainingReport;
  history?: ManualPrediction[];
  prediction?: PredictionResult | null;
  manualValues?: Record<string, string>;
}

export interface PdfReportOutput {
  blob: Blob;
  filename: string;
  pageCount: number;
}

type RGB = [number, number, number];

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 14;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const CONTENT_TOP = 58;
const CONTENT_BOTTOM = 274;

const INK: RGB = [15, 23, 42];
const INK_SOFT: RGB = [51, 65, 85];
const SLATE: RGB = [100, 116, 139];
const SLATE_LIGHT: RGB = [148, 163, 184];
const BORDER: RGB = [226, 232, 240];
const SOFT: RGB = [248, 250, 252];
const BRAND: RGB = [79, 70, 229];
const BRAND_DARK: RGB = [49, 46, 129];
const BRAND_SOFT: RGB = [238, 242, 255];
const BRAND_LIGHT: RGB = [165, 180, 252];
const EMERALD: RGB = [16, 185, 129];
const EMERALD_SOFT: RGB = [236, 253, 245];
const AMBER: RGB = [245, 158, 11];
const AMBER_SOFT: RGB = [255, 251, 235];
const ROSE: RGB = [244, 63, 94];
const ROSE_SOFT: RGB = [255, 241, 242];
const WHITE: RGB = [255, 255, 255];
const COVER_BG: RGB = [9, 14, 30];
const COVER_CARD: RGB = [17, 27, 49];
const COVER_BORDER: RGB = [43, 55, 82];

function rgb(hex: string): RGB {
  const clean = hex.replace("#", "");
  const value = clean.length === 3
    ? clean.split("").map((char) => char + char).join("")
    : clean;
  const number = Number.parseInt(value, 16);
  if (!Number.isFinite(number)) return BRAND;
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
}

function mix(from: RGB, to: RGB, amount: number): RGB {
  const t = Math.max(0, Math.min(1, amount));
  return [
    Math.round(from[0] + (to[0] - from[0]) * t),
    Math.round(from[1] + (to[1] - from[1]) * t),
    Math.round(from[2] + (to[2] - from[2]) * t),
  ];
}

function setFill(doc: jsPDF, color: RGB) {
  doc.setFillColor(color[0], color[1], color[2]);
}

function setTextColor(doc: jsPDF, color: RGB) {
  doc.setTextColor(color[0], color[1], color[2]);
}

function setDraw(doc: jsPDF, color: RGB) {
  doc.setDrawColor(color[0], color[1], color[2]);
}

function font(doc: jsPDF, style: "normal" | "bold" | "italic", size: number, color: RGB = INK) {
  doc.setFont("helvetica", style);
  doc.setFontSize(size);
  setTextColor(doc, color);
}

function fitText(doc: jsPDF, value: string, maxWidth: number): string {
  const text = String(value ?? "");
  if (doc.getTextWidth(text) <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && doc.getTextWidth(`${result}...`) > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result}...`;
}

function wrapLines(doc: jsPDF, text: string, width: number): string[] {
  return doc.splitTextToSize(String(text ?? ""), width) as string[];
}

function paragraph(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  width: number,
  size = 8.5,
  color: RGB = INK_SOFT,
  lineHeight = 4.4,
): number {
  font(doc, "normal", size, color);
  const lines = wrapLines(doc, text, width);
  lines.forEach((line, index) => {
    doc.text(line, x, y + index * lineHeight);
  });
  return y + lines.length * lineHeight;
}

function sectionLabel(
  doc: jsPDF,
  x: number,
  y: number,
  title: string,
  subtitle?: string,
): number {
  setFill(doc, BRAND);
  doc.roundedRect(x, y - 3, 2.6, 2.6, 0.8, 0.8, "F");
  font(doc, "bold", 10.5, INK);
  doc.text(title, x + 5.5, y);
  if (subtitle) {
    font(doc, "normal", 7.6, SLATE);
    doc.text(subtitle, x + 5.5, y + 4.2);
    return y + 10;
  }
  return y + 5;
}

function card(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number,
  options: { fill?: RGB; border?: RGB; radius?: number } = {},
) {
  const { fill = WHITE, border = BORDER, radius = 3 } = options;
  setFill(doc, fill);
  setDraw(doc, border);
  doc.setLineWidth(0.18);
  doc.roundedRect(x, y, width, height, radius, radius, "FD");
}

function pill(
  doc: jsPDF,
  x: number,
  y: number,
  text: string,
  options: {
    fill?: RGB;
    text?: RGB;
    size?: number;
    paddingX?: number;
    height?: number;
  } = {},
): number {
  const {
    fill = BRAND_SOFT,
    text: textColor = BRAND_DARK,
    size = 6.8,
    paddingX = 2,
    height = 5,
  } = options;
  font(doc, "bold", size, textColor);
  const width = doc.getTextWidth(text) + paddingX * 2;
  setFill(doc, fill);
  doc.roundedRect(x, y, width, height, height / 2, height / 2, "F");
  doc.text(text, x + paddingX, y + height / 2 + size * 0.34);
  return width;
}

function primaryScore(model: ModelResult, task: TrainingReport["task"]): number | null {
  if (model.error) return null;
  const value = task === "classification" ? model.metrics.f1 : model.metrics.r2;
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function scoreLabel(value: number | null | undefined, task: TrainingReport["task"]): string {
  if (value === null || value === undefined) return "-";
  return task === "classification" ? formatPercent(value) : formatNumber(value, 4);
}

function metricLabel(task: TrainingReport["task"]): string {
  return task === "classification" ? "F1-score" : "R²";
}

function shortTask(task: TrainingReport["task"]): string {
  return task === "classification" ? "Klasifikasi" : "Regresi";
}

function drawCover(doc: jsPDF, input: PdfReportInput) {
  const { dataset, report, config } = input;
  const models = report.models.filter((model) => !model.error);
  const automaticBest = models.find((model) => model.key === report.bestKey) ?? models[0];
  const best = models.find((model) => model.key === (report.outputKey ?? report.bestKey)) ?? automaticBest;
  const primary = primaryScore(best, report.task);
  const generated = new Date().toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  setFill(doc, COVER_BG);
  doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, "F");

  // Grid halus agar cover terasa seperti dashboard.
  setDraw(doc, [20, 29, 51]);
  doc.setLineWidth(0.12);
  for (let x = 0; x <= PAGE_WIDTH; x += 14) {
    doc.line(x, 0, x, PAGE_HEIGHT);
  }
  for (let y = 0; y <= PAGE_HEIGHT; y += 14) {
    doc.line(0, y, PAGE_WIDTH, y);
  }

  // Glow dekoratif.
  setFill(doc, [40, 42, 97]);
  doc.circle(184, 42, 44, "F");
  setFill(doc, [18, 38, 64]);
  doc.circle(18, 262, 52, "F");

  // Logo.
  setFill(doc, BRAND);
  doc.roundedRect(MARGIN, 15, 10, 10, 2.6, 2.6, "F");
  font(doc, "bold", 8.5, WHITE);
  doc.text("AS", MARGIN + 5, 21.3, { align: "center" });
  font(doc, "bold", 10.5, WHITE);
  doc.text("AutoML Studio", MARGIN + 13.5, 20.4);
  font(doc, "normal", 5.8, [148, 163, 184]);
  doc.text("NO-CODE MACHINE LEARNING", MARGIN + 13.5, 24.3);

  font(doc, "normal", 7.2, [148, 163, 184]);
  doc.text(generated, PAGE_WIDTH - MARGIN, 20.4, { align: "right" });
  font(doc, "bold", 6.2, [129, 140, 248]);
  doc.text("LAPORAN PELATIHAN", PAGE_WIDTH - MARGIN, 24.3, { align: "right" });

  // Judul.
  font(doc, "bold", 7.2, BRAND_LIGHT);
  doc.text("HASIL ANALISIS MODEL", MARGIN, 49);
  font(doc, "bold", 25, WHITE);
  doc.text("Laporan Analisis", MARGIN, 62);
  font(doc, "bold", 25, [165, 180, 252]);
  doc.text("Machine Learning", MARGIN, 74);

  const subtitle =
    "Perbandingan algoritma, evaluasi model terbaik, dan ringkasan hasil pelatihan yang dibuat otomatis dari sesi AutoML Studio.";
  paragraph(doc, subtitle, MARGIN, 84, 150, 8.4, [148, 163, 184], 4.6);

  // Dataset + target.
  font(doc, "bold", 8.2, WHITE);
  doc.text(fitText(doc, dataset.fileName, 92), MARGIN, 102);
  font(doc, "normal", 7.2, [148, 163, 184]);
  doc.text(
    `${report.datasetInfo.rows.toLocaleString("id-ID")} baris · ${report.features.length} fitur · target ${report.target}`,
    MARGIN,
    107,
  );
  const taskPillWidth = pill(
    doc,
    PAGE_WIDTH - MARGIN - 27,
    98,
    report.task === "classification" ? "KLASIFIKASI" : "REGRESI",
    {
      fill: [30, 41, 68],
      text: [199, 210, 254],
      size: 6.3,
      paddingX: 2.4,
      height: 5.4,
    },
  );
  if (taskPillWidth < 27) {
    // ruang cadangan agar posisi pill tetap rapi
  }

  // Kartu model terbaik.
  card(doc, MARGIN, 116, CONTENT_WIDTH, 60, {
    fill: COVER_CARD,
    border: COVER_BORDER,
    radius: 4,
  });
  setFill(doc, AMBER);
  doc.roundedRect(MARGIN, 116, 2.2, 60, 1, 1, "F");
  font(doc, "bold", 6.6, [252, 211, 77]);
  doc.text("MODEL OUTPUT", MARGIN + 7, 126.5);
  font(doc, "bold", 16.5, WHITE);
  doc.text(fitText(doc, best?.name ?? report.outputKey ?? report.bestKey, 108), MARGIN + 7, 136.5);
  font(doc, "normal", 7.4, [148, 163, 184]);
  doc.text(
    `${best?.algorithmFamily ?? "Machine learning"} · model terbaik otomatis ${automaticBest?.name ?? report.bestKey} · ${models.length} model berhasil`,
    MARGIN + 7,
    142.5,
  );
  font(doc, "normal", 7.2, [148, 163, 184]);
  doc.text(
    `Waktu pelatihan ${formatDuration(report.durationSeconds)} · CV ${config.cvFolds}-fold`,
    MARGIN + 7,
    149,
  );
  font(doc, "bold", 6.4, [165, 180, 252]);
  doc.text("METRIK UTAMA PADA DATA UJI", MARGIN + 7, 163);

  font(doc, "bold", 6.6, [199, 210, 254]);
  doc.text(metricLabel(report.task), PAGE_WIDTH - MARGIN - 7, 126.5, { align: "right" });
  font(doc, "bold", 27, WHITE);
  doc.text(scoreLabel(primary, report.task), PAGE_WIDTH - MARGIN - 7, 140, { align: "right" });
  font(doc, "normal", 6.8, [148, 163, 184]);
  doc.text(
    `${report.datasetInfo.testRows} baris uji · ${
      report.task === "classification"
        ? `${report.datasetInfo.classes?.length ?? 0} kelas`
        : "target kontinu"
    }`,
    PAGE_WIDTH - MARGIN - 7,
    146,
    { align: "right" },
  );

  // Tiga kartu metrik.
  const metrics =
    report.task === "classification"
      ? [
          ["ACCURACY", formatPercent(best?.metrics.accuracy)],
          ["ROC-AUC", best?.metrics.rocAuc != null ? formatNumber(best.metrics.rocAuc, 4) : "-"],
          ["CV SCORE", scoreLabel(best?.metrics.cvScore, report.task)],
        ]
      : [
          ["RMSE", formatNumber(best?.metrics.rmse, 4)],
          ["MAE", formatNumber(best?.metrics.mae, 4)],
          ["CV SCORE", scoreLabel(best?.metrics.cvScore, report.task)],
        ];
  metrics.forEach(([label, value], index) => {
    const x = MARGIN + index * 62;
    card(doc, x, 187, 58, 25, { fill: [14, 23, 42], border: COVER_BORDER, radius: 3 });
    font(doc, "bold", 6.1, [148, 163, 184]);
    doc.text(label, x + 5, 195);
    font(doc, "bold", 12.5, WHITE);
    doc.text(String(value), x + 5, 204.5);
  });

  // Catatan privasi.
  setFill(doc, [16, 30, 51]);
  doc.roundedRect(MARGIN, 228, CONTENT_WIDTH, 16, 3, 3, "F");
  font(doc, "bold", 7, [110, 231, 183]);
  doc.text("100% DIPROSES DI BROWSER", MARGIN + 6, 234.5);
  font(doc, "normal", 6.8, [148, 163, 184]);
  doc.text(
    "Tidak ada dataset yang dikirim ke server. Laporan ini dibuat dari model yang dilatih di perangkat Anda.",
    MARGIN + 6,
    239.5,
  );

  font(doc, "normal", 6.6, [100, 116, 139]);
  doc.text(
    "AutoML Studio · laporan dibuat otomatis · scikit-learn di WebAssembly (Pyodide)",
    MARGIN,
    262,
  );
  const disclaimer =
    "Hasil evaluasi bergantung pada kualitas data dan pembagian data uji. Gunakan laporan ini sebagai dasar pengambilan keputusan, bukan satu-satunya acuan.";
  paragraph(doc, disclaimer, MARGIN, 267, CONTENT_WIDTH, 6.3, [71, 85, 105], 3.4);
}

function startSection(
  doc: jsPDF,
  kicker: string,
  title: string,
  description?: string,
): number {
  doc.addPage();
  font(doc, "bold", 6.8, BRAND);
  doc.text(kicker.toUpperCase(), MARGIN, 31);
  font(doc, "bold", 18, INK);
  doc.text(title, MARGIN, 40);
  let y = 46;
  if (description) {
    y = paragraph(doc, description, MARGIN, 47, CONTENT_WIDTH, 8, SLATE, 4.2) + 4;
  }
  setDraw(doc, BORDER);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  return y + 8;
}

function drawSummaryCards(
  doc: jsPDF,
  y: number,
  cards: { label: string; value: string; sub?: string }[],
): number {
  const gap = 3;
  const width = (CONTENT_WIDTH - gap * (cards.length - 1)) / cards.length;
  cards.forEach((item, index) => {
    const x = MARGIN + index * (width + gap);
    card(doc, x, y, width, 22);
    font(doc, "bold", 6.1, SLATE);
    doc.text(item.label.toUpperCase(), x + 4, y + 6.5);
    font(doc, "bold", 13, INK);
    doc.text(fitText(doc, item.value, width - 8), x + 4, y + 14);
    if (item.sub) {
      font(doc, "normal", 6, SLATE_LIGHT);
      doc.text(fitText(doc, item.sub, width - 8), x + 4, y + 18.5);
    }
  });
  return y + 26;
}

function drawTable(
  doc: jsPDF,
  startY: number,
  head: string[],
  body: (string | number)[][],
  options: {
    columnStyles?: Record<number, { halign?: "left" | "center" | "right"; cellWidth?: number }>;
    didParseCell?: (data: {
      section: string;
      row: { index: number };
      cell: { styles: Record<string, unknown> };
    }) => void;
    headFill?: RGB;
  } = {},
): number {
  autoTable(doc, {
    startY,
    head: [head],
    body,
    margin: { left: MARGIN, right: MARGIN, top: 28, bottom: 22 },
    theme: "plain",
    styles: {
      font: "helvetica",
      fontSize: 7.4,
      cellPadding: 2.2,
      textColor: INK_SOFT,
      lineColor: BORDER,
      lineWidth: 0.12,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: options.headFill ?? [241, 245, 249],
      textColor: [71, 85, 105],
      fontStyle: "bold",
      fontSize: 6.8,
      lineWidth: 0.12,
      lineColor: BORDER,
    },
    alternateRowStyles: { fillColor: [250, 252, 254] },
    columnStyles: options.columnStyles as never,
    didParseCell: options.didParseCell as never,
  });
  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY;
  return (finalY ?? startY) + 6;
}

function drawBullets(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  items: string[],
  options: { size?: number; color?: RGB; bullet?: RGB; gap?: number } = {},
): number {
  const { size = 7.6, color = INK_SOFT, bullet = BRAND, gap = 1.8 } = options;
  let cursor = y;
  for (const item of items) {
    setFill(doc, bullet);
    doc.circle(x + 1.2, cursor - 1.1, 0.9, "F");
    cursor = paragraph(doc, item, x + 4.5, cursor, width - 4.5, size, color, 3.9) + gap;
  }
  return cursor;
}

function drawCallout(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  title: string,
  body: string,
  tone: "warning" | "info" | "success" = "info",
): number {
  const palette =
    tone === "warning"
      ? { fill: AMBER_SOFT, border: [253, 230, 138] as RGB, accent: AMBER, text: [120, 53, 15] as RGB }
      : tone === "success"
        ? { fill: EMERALD_SOFT, border: [167, 243, 208] as RGB, accent: EMERALD, text: [6, 78, 59] as RGB }
        : { fill: BRAND_SOFT, border: [199, 210, 254] as RGB, accent: BRAND, text: [49, 46, 129] as RGB };
  const lines = wrapLines(doc, body, width - 12);
  const height = 10 + lines.length * 3.6;
  card(doc, x, y, width, height, { fill: palette.fill, border: palette.border });
  setFill(doc, palette.accent);
  doc.roundedRect(x, y, 1.8, height, 0.9, 0.9, "F");
  font(doc, "bold", 7.6, palette.text);
  doc.text(title, x + 5.5, y + 5.5);
  paragraph(doc, body, x + 5.5, y + 9.5, width - 12, 6.9, palette.text, 3.6);
  return y + height + 4;
}

function drawDistribution(
  doc: jsPDF,
  y: number,
  distribution: { label: string; count: number }[],
  total: number,
): number {
  y = sectionLabel(doc, MARGIN, y, "Distribusi kelas", "Jumlah baris per kelas target setelah pembersihan");
  const max = Math.max(1, ...distribution.map((item) => item.count));
  distribution.slice(0, 6).forEach((item, index) => {
    const rowY = y + index * 8.3;
    font(doc, "bold", 7.2, INK_SOFT);
    doc.text(fitText(doc, item.label, 34), MARGIN, rowY + 2.4);
    setFill(doc, SOFT);
    doc.roundedRect(MARGIN + 37, rowY - 0.9, 96, 4.5, 1.4, 1.4, "F");
    const ratio = item.count / max;
    setFill(doc, index === 0 ? BRAND : mix(BRAND, [14, 165, 233], Math.min(1, index * 0.22)));
    doc.roundedRect(MARGIN + 37, rowY - 0.9, Math.max(2, 96 * ratio), 4.5, 1.4, 1.4, "F");
    font(doc, "normal", 6.8, SLATE);
    const percent = total > 0 ? ` (${formatPercent(item.count / total)})` : "";
    doc.text(`${item.count.toLocaleString("id-ID")}${percent}`, PAGE_WIDTH - MARGIN, rowY + 2.4, {
      align: "right",
    });
  });
  return y + Math.min(6, distribution.length) * 8.3 + 2;
}

function drawModelBars(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  models: ModelResult[],
  task: TrainingReport["task"],
): number {
  const sorted = models
    .filter((model) => !model.error)
    .sort((a, b) => (primaryScore(b, task) ?? -Infinity) - (primaryScore(a, task) ?? -Infinity));
  const labelWidth = 50;
  const barX = x + labelWidth + 3;
  const barWidth = width - labelWidth - 22;
  sorted.forEach((model, index) => {
    const rowY = y + index * 9;
    font(doc, "bold", 7.2, INK_SOFT);
    doc.text(fitText(doc, model.name, labelWidth - 1), x, rowY + 2.5);
    setFill(doc, [241, 245, 249]);
    doc.roundedRect(barX, rowY - 1.2, barWidth, 4.2, 1.3, 1.3, "F");
    const score = primaryScore(model, task) ?? 0;
    const ratio = task === "classification" ? Math.max(0, Math.min(1, score)) : Math.max(0, Math.min(1, score));
    setFill(doc, rgb(model.color || "#6366f1"));
    doc.roundedRect(barX, rowY - 1.2, Math.max(2, barWidth * ratio), 4.2, 1.3, 1.3, "F");
    font(doc, "bold", 6.8, SLATE);
    doc.text(scoreLabel(primaryScore(model, task), task), x + width, rowY + 2.5, { align: "right" });
  });
  return y + sorted.length * 9;
}

function drawFeatureBars(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  items: { name: string; value: number }[],
): number {
  const labelWidth = 45;
  const barX = x + labelWidth + 3;
  const barWidth = width - labelWidth - 20;
  items.slice(0, 10).forEach((item, index) => {
    const rowY = y + index * 8.6;
    font(doc, "bold", 7.2, INK_SOFT);
    doc.text(fitText(doc, item.name, labelWidth - 1), x, rowY + 2.4);
    setFill(doc, [241, 245, 249]);
    doc.roundedRect(barX, rowY - 1.1, barWidth, 4, 1.3, 1.3, "F");
    const ratio = Math.max(0, Math.min(1, item.value));
    setFill(doc, index === 0 ? BRAND : index < 3 ? [129, 140, 248] : [199, 210, 254]);
    doc.roundedRect(barX, rowY - 1.1, Math.max(2, barWidth * ratio), 4, 1.3, 1.3, "F");
    font(doc, "bold", 6.8, SLATE);
    doc.text(formatPercent(item.value), x + width, rowY + 2.4, { align: "right" });
  });
  return y + Math.min(10, items.length) * 8.6;
}

function drawConfusionMatrix(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  labels: string[],
  matrix: number[][],
): number {
  if (labels.length > 12) {
    return (
      drawCallout(
        doc,
        x,
        y,
        width,
        "Confusion matrix terlalu besar",
        `Model memiliki ${labels.length} kelas. Gunakan file prediksi CSV untuk analisis per kelas.`,
        "warning",
      ) - 4
    );
  }
  const available = width - 34;
  const cell = Math.min(11, available / Math.max(1, labels.length));
  const gridWidth = cell * labels.length;
  const gridX = x + width - gridWidth - 8;
  const gridY = y + 10;
  const max = Math.max(1, ...matrix.flat());

  font(doc, "bold", 6.2, SLATE_LIGHT);
  doc.text("PREDIKSI", gridX + gridWidth / 2, y + 5.5, { align: "center" });

  labels.forEach((label, index) => {
    font(doc, "bold", 5.8, SLATE);
    doc.text(fitText(doc, label, cell - 1.5), gridX + index * cell + cell / 2, gridY - 2, {
      align: "center",
    });
    doc.text(fitText(doc, label, 24), gridX - 4, gridY + index * cell + cell / 2 + 1.4, {
      align: "right",
    });
  });

  matrix.forEach((row, rowIndex) => {
    row.forEach((value, columnIndex) => {
      const correct = rowIndex === columnIndex;
      const intensity = value / max;
      const fill = correct
        ? mix([240, 253, 244], EMERALD, 0.16 + intensity * 0.65)
        : value > 0
          ? mix([255, 241, 242], ROSE, 0.12 + intensity * 0.55)
          : SOFT;
      setFill(doc, fill);
      setDraw(doc, WHITE);
      doc.setLineWidth(0.7);
      doc.rect(gridX + columnIndex * cell, gridY + rowIndex * cell, cell, cell, "FD");
      font(doc, "bold", Math.max(5.5, Math.min(8.5, cell * 0.55)), intensity > 0.5 ? WHITE : INK_SOFT);
      doc.text(String(value), gridX + columnIndex * cell + cell / 2, gridY + rowIndex * cell + cell / 2 + 1, {
        align: "center",
      });
    });
  });

  // Label sumbu.
  font(doc, "normal", 5.8, SLATE_LIGHT);
  doc.text("AKTUAL", x + 1, gridY + 2);
  const legendY = gridY + labels.length * cell + 4;
  setFill(doc, mix([240, 253, 244], EMERALD, 0.7));
  doc.roundedRect(x, legendY - 2.4, 3, 3, 0.7, 0.7, "F");
  font(doc, "normal", 6, SLATE);
  doc.text("Prediksi benar", x + 4.5, legendY);
  setFill(doc, mix([255, 241, 242], ROSE, 0.5));
  doc.roundedRect(x + 31, legendY - 2.4, 3, 3, 0.7, 0.7, "F");
  doc.text("Prediksi salah", x + 35.5, legendY);

  return Math.max(legendY + 3, y + 20);
}

function drawScatter(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  points: { actual: number; predicted: number }[],
): number {
  const plotX = x + 12;
  const plotY = y + 10;
  const plotW = width - 20;
  const plotH = 54;
  const values = points.flatMap((point) => [point.actual, point.predicted]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min) * 0.06 || 1;
  const domainMin = min - pad;
  const domainMax = max + pad;
  const scaleX = (value: number) => plotX + ((value - domainMin) / (domainMax - domainMin)) * plotW;
  const scaleY = (value: number) => plotY + plotH - ((value - domainMin) / (domainMax - domainMin)) * plotH;

  setDraw(doc, BORDER);
  doc.setLineWidth(0.2);
  for (let index = 0; index <= 3; index += 1) {
    const gy = plotY + (plotH / 3) * index;
    doc.line(plotX, gy, plotX + plotW, gy);
    const gx = plotX + (plotW / 3) * index;
    doc.line(gx, plotY, gx, plotY + plotH);
  }

  setDraw(doc, [148, 163, 184]);
  doc.setLineWidth(0.5);
  doc.line(plotX, plotY + plotH, plotX + plotW, plotY);
  font(doc, "normal", 5.6, SLATE_LIGHT);
  doc.text("prediksi sempurna", plotX + plotW - 2, plotY - 2, { align: "right" });

  points.slice(0, 280).forEach((point) => {
    setFill(doc, mix(BRAND, WHITE, 0.15));
    doc.circle(scaleX(point.actual), scaleY(point.predicted), 1.05, "F");
  });

  font(doc, "bold", 5.8, SLATE_LIGHT);
  doc.text("AKTUAL", plotX + plotW / 2, plotY + plotH + 5, { align: "center" });
  doc.text("PREDIKSI", plotX - 5, plotY + 2, { angle: 90 });

  font(doc, "normal", 5.6, SLATE);
  doc.text(formatNumber(domainMin, 2), plotX, plotY + plotH + 9);
  doc.text(formatNumber(domainMax, 2), plotX + plotW, plotY + plotH + 9, { align: "right" });
  return plotY + plotH + 12;
}

function drawDatasetPage(doc: jsPDF, input: PdfReportInput) {
  const { dataset, report, config } = input;
  let y = startSection(
    doc,
    "Bagian 01 · Data",
    "Dataset & konfigurasi",
    "Ringkasan data yang dipakai, perlakuan otomatis sebelum pelatihan, dan konfigurasi evaluasi.",
  );

  y = drawSummaryCards(doc, y, [
    {
      label: "Baris data",
      value: report.datasetInfo.rows.toLocaleString("id-ID"),
      sub: `${report.datasetInfo.trainRows.toLocaleString("id-ID")} latih / ${report.datasetInfo.testRows.toLocaleString("id-ID")} uji`,
    },
    {
      label: "Fitur",
      value: String(report.features.length),
      sub: `${report.preprocessing.numeric.length} numerik · ${report.preprocessing.categorical.length} kategori`,
    },
    {
      label: "Setelah encoding",
      value: String(report.preprocessing.encodedFeatures),
      sub: `${report.preprocessing.missingFilled.toLocaleString("id-ID")} nilai kosong diisi`,
    },
    {
      label: "Durasi pelatihan",
      value: formatDuration(report.durationSeconds),
      sub: `${report.models.filter((model) => !model.error).length} model berhasil`,
    },
  ]);

  y = sectionLabel(doc, MARGIN, y + 4, "Informasi dataset", "Detail file, target, dan strategi evaluasi");
  y = drawTable(
    doc,
    y,
    ["Item", "Nilai"],
    [
      ["File dataset", dataset.fileName],
      ["Tipe tugas", shortTask(report.task)],
      ["Kolom target", report.target],
      ["Fitur dipakai", report.features.join(", ")],
      [
        "Pembagian data",
        `${report.datasetInfo.trainRows.toLocaleString("id-ID")} baris latih / ${report.datasetInfo.testRows.toLocaleString("id-ID")} baris uji (${Math.round(config.testSize * 100)}%)`,
      ],
      [
        "Cross-validation",
        `${config.cvFolds}-fold${config.optimize ? " · optimasi hyperparameter aktif" : " · parameter bawaan"}`,
      ],
      [
        "Preprocessing",
        `${report.preprocessing.missingFilled.toLocaleString("id-ID")} nilai kosong diisi · ${report.preprocessing.encodedFeatures} fitur setelah encoding`,
      ],
      ["Ukuran model", report.modelSizeKb ? `${formatNumber(report.modelSizeKb, 1)} KB` : "-"],
      ["Dibuat", new Date().toLocaleString("id-ID")],
    ],
    { columnStyles: { 0: { cellWidth: 38, halign: "left" }, 1: { halign: "left" } } },
  );

  if (report.task === "classification" && (report.datasetInfo.classDistribution?.length ?? 0) > 0) {
    y = drawDistribution(
      doc,
      y,
      report.datasetInfo.classDistribution ?? [],
      report.datasetInfo.rows,
    );
  }

  if (y > 228) {
    y = startSection(doc, "Bagian 01 · Lanjutan", "Preprocessing & catatan", "Perlakuan data yang dilakukan otomatis.");
  }
  y = sectionLabel(doc, MARGIN, y + 1, "Preprocessing otomatis", "Diterapkan identik pada data latih dan uji");
  const numeric = report.preprocessing.numeric;
  const categorical = report.preprocessing.categorical;
  const notes = [
    numeric.length > 0
      ? `${numeric.length} fitur numerik: nilai kosong diisi median, lalu diskalakan dengan StandardScaler.`
      : "Tidak ada fitur numerik yang dipakai.",
    categorical.length > 0
      ? `${categorical.length} fitur kategorikal: nilai kosong diisi modus, lalu one-hot encoding (maksimal 30 kategori per fitur).`
      : "Tidak ada fitur kategorikal yang dipakai.",
    `Data dibagi ${Math.round((1 - config.testSize) * 100)}% latih dan ${Math.round(config.testSize * 100)}% uji${report.task === "classification" ? " dengan stratifikasi kelas" : " secara acak"}.`,
    ...report.preprocessing.notes,
  ];
  y = drawBullets(doc, MARGIN, y, CONTENT_WIDTH, notes, { bullet: EMERALD });
  y += 1;
  const warnings = [
    ...report.warnings,
    ...report.models.filter((model) => model.error).map((model) => `${model.name}: ${model.error}`),
  ];
  if (warnings.length > 0) {
    y = drawCallout(
      doc,
      MARGIN,
      y,
      CONTENT_WIDTH,
      "Catatan & peringatan",
      warnings.slice(0, 5).join("  •  "),
      "warning",
    );
  }
}

function drawComparisonPage(doc: jsPDF, input: PdfReportInput) {
  const { report } = input;
  const task = report.task;
  const successful = report.models.filter((model) => !model.error);
  const sorted = [...successful].sort(
    (a, b) => (primaryScore(b, task) ?? -Infinity) - (primaryScore(a, task) ?? -Infinity),
  );
  const bestIndex = sorted.findIndex((model) => model.key === report.bestKey);
  const best = sorted[bestIndex] ?? sorted[0];
  let y = startSection(
    doc,
    "Bagian 02 · Perbandingan",
    "Leaderboard model",
    `${successful.length} algoritma dilatih pada pembagian data yang sama. Peringkat diurutkan berdasarkan ${metricLabel(task)} pada data uji.`,
  );

  const head = [
    "#",
    "Model",
    task === "classification" ? "F1" : "R²",
    task === "classification" ? "Accuracy" : "RMSE",
    task === "classification" ? "ROC-AUC" : "MAE",
    "CV score",
    "Waktu",
  ];
  const body = sorted.map((model, index) => [
    String(index + 1),
    model.name,
    scoreLabel(primaryScore(model, task), task),
    task === "classification" ? formatPercent(model.metrics.accuracy) : formatNumber(model.metrics.rmse, 4),
    task === "classification"
      ? model.metrics.rocAuc != null
        ? formatNumber(model.metrics.rocAuc, 4)
        : "-"
      : formatNumber(model.metrics.mae, 4),
    scoreLabel(model.metrics.cvScore, task),
    `${model.trainSeconds.toFixed(1)} dtk`,
  ]);

  y = drawTable(doc, y, head, body, {
    columnStyles: {
      0: { cellWidth: 8, halign: "center" },
      1: { cellWidth: 52, halign: "left" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
      6: { halign: "right" },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.row.index === bestIndex) {
        data.cell.styles.fillColor = BRAND_SOFT;
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.textColor = BRAND_DARK;
      }
    },
  });

  if (y > 205) {
    y = startSection(doc, "Bagian 02 · Lanjutan", "Perbandingan visual", "Skor utama setiap model pada data uji.");
  }
  y = sectionLabel(doc, MARGIN, y + 1, `Perbandingan ${metricLabel(task)}`, "Batang lebih panjang berarti skor lebih baik");
  y = drawModelBars(doc, MARGIN + 1, y + 2, CONTENT_WIDTH - 2, sorted, task);
  y += 2;

  const gaps = sorted
    .map((model) => {
      const score = primaryScore(model, task);
      return score === null ? null : { name: model.name, score };
    })
    .filter((item): item is { name: string; score: number } => item !== null);
  const top = gaps[0];
  const runnerUp = gaps[1];
  const margin = top && runnerUp ? Math.abs(top.score - runnerUp.score) : 0;

  const cards = [
    {
      label: "Model terbaik",
      value: best?.name ?? report.bestKey,
      sub: `${metricLabel(task)} ${scoreLabel(primaryScore(best, task), task)}`,
    },
    {
      label: "Selisih ke runner-up",
      value: task === "classification" ? formatPercent(margin) : formatNumber(margin, 4),
      sub: runnerUp ? `Runner-up: ${runnerUp.name}` : "Tidak ada pembanding",
    },
    {
      label: "Rata-rata waktu",
      value: `${formatNumber(
        successful.reduce((sum, model) => sum + model.trainSeconds, 0) / Math.max(1, successful.length),
        1,
      )} dtk`,
      sub: `${successful.length} model · ${report.datasetInfo.testRows} baris uji`,
    },
  ];
  const gap = 3;
  const cardWidth = (CONTENT_WIDTH - gap * 2) / 3;
  cards.forEach((item, index) => {
    const x = MARGIN + index * (cardWidth + gap);
    card(doc, x, y, cardWidth, 22);
    font(doc, "bold", 5.9, SLATE);
    doc.text(item.label.toUpperCase(), x + 4, y + 6);
    font(doc, "bold", 9.5, INK);
    doc.text(fitText(doc, item.value, cardWidth - 8), x + 4, y + 13);
    font(doc, "normal", 5.9, SLATE_LIGHT);
    doc.text(fitText(doc, item.sub, cardWidth - 8), x + 4, y + 18);
  });
}

function drawBestModelPage(doc: jsPDF, input: PdfReportInput) {
  const { report } = input;
  const task = report.task;
  const best = report.models.find((model) => model.key === (report.outputKey ?? report.bestKey)) ?? report.models[0];
  let y = startSection(
    doc,
    "Bagian 03 · Model output",
    "Analisis model terpilih",
    "Parameter, fitur paling berpengaruh, dan alasan model ini dipilih.",
  );

  card(doc, MARGIN, y, CONTENT_WIDTH, 25, { fill: [248, 250, 252] });
  setFill(doc, rgb(best.color || "#6366f1"));
  doc.roundedRect(MARGIN, y, 2.2, 25, 1.1, 1.1, "F");
  font(doc, "bold", 6.2, BRAND);
  doc.text("MODEL OUTPUT", MARGIN + 6, y + 6);
  font(doc, "bold", 13, INK);
  doc.text(fitText(doc, best.name, 105), MARGIN + 6, y + 13);
  font(doc, "normal", 6.8, SLATE);
  doc.text(
    `${best.algorithmFamily ?? "Machine learning"} · ${formatDuration(best.trainSeconds)} · dilatih ulang pada seluruh data`,
    MARGIN + 6,
    y + 18.5,
  );
  font(doc, "bold", 6.2, SLATE);
  doc.text(metricLabel(task), PAGE_WIDTH - MARGIN - 6, y + 6.5, { align: "right" });
  font(doc, "bold", 17, BRAND_DARK);
  doc.text(scoreLabel(primaryScore(best, task), task), PAGE_WIDTH - MARGIN - 6, y + 16, { align: "right" });
  font(doc, "normal", 6, SLATE_LIGHT);
  doc.text("skor data uji", PAGE_WIDTH - MARGIN - 6, y + 20.5, { align: "right" });
  y += 31;

  y = sectionLabel(doc, MARGIN, y, "Hyperparameter", "Parameter akhir yang dipakai model terbaik");
  const params = Object.entries(best.hyperparameters ?? {});
  if (params.length === 0) {
    paragraph(doc, "Model memakai parameter bawaan yang aman dari scikit-learn.", MARGIN, y + 1, CONTENT_WIDTH, 7.4, SLATE);
    y += 16;
  } else {
    y = drawTable(
      doc,
      y,
      ["Parameter", "Nilai"],
      params.slice(0, 8).map(([key, value]) => [
        key,
        typeof value === "boolean"
          ? String(value)
          : typeof value === "string"
            ? value
            : JSON.stringify(value),
      ]),
      { columnStyles: { 0: { cellWidth: 52, halign: "left" }, 1: { halign: "left" } } },
    );
  }

  if (y > 205) {
    y = startSection(doc, "Bagian 03 · Lanjutan", "Fitur paling berpengaruh", "Kontribusi relatif fitur terhadap prediksi model.");
  }
  y = sectionLabel(
    doc,
    MARGIN,
    y + 1,
    "Fitur paling berpengaruh",
    "Kontribusi relatif fitur (0-100%) pada model terbaik",
  );
  const importance = best.featureImportance ?? [];
  if (importance.length === 0) {
    y = drawCallout(
      doc,
      MARGIN,
      y,
      CONTENT_WIDTH,
      "Feature importance tidak tersedia",
      "Model ini tidak menyediakan skor kontribusi fitur yang stabil. Gunakan laporan model lain atau lihat koefisien pada kode Python.",
      "info",
    );
  } else {
    y = drawFeatureBars(doc, MARGIN + 1, y + 1, CONTENT_WIDTH - 2, importance);
    y += 2;
    const first = importance[0];
    y = drawCallout(
      doc,
      MARGIN,
      y,
      CONTENT_WIDTH,
      "Cara membaca",
      `Fitur ${first.name} memberikan kontribusi terbesar (${formatPercent(first.value)}) terhadap keputusan model. Kontribusi tinggi tidak berarti hubungan sebab-akibat; periksa konteks data sebelum mengambil kesimpulan.`,
      "info",
    );
  }
}

function drawEvaluationPage(doc: jsPDF, input: PdfReportInput) {
  const { report } = input;
  const task = report.task;
  const best = report.models.find((model) => model.key === (report.outputKey ?? report.bestKey)) ?? report.models[0];
  let y = startSection(
    doc,
    "Bagian 04 · Evaluasi",
    "Evaluasi pada data uji",
    "Confusion matrix untuk klasifikasi atau sebaran prediksi untuk regresi, beserta contoh hasil pada data uji.",
  );

  const cardWidth = 96;
  const rightX = MARGIN + cardWidth + 4;
  const rightWidth = CONTENT_WIDTH - cardWidth - 4;
  const matrixLabels = best.confusionMatrix?.labels.length ?? 0;
  const matrixCell =
    task === "classification" && matrixLabels > 0
      ? Math.min(11, (cardWidth - 8 - 34) / Math.max(1, matrixLabels))
      : 0;
  const cardHeight =
    task === "classification" && matrixLabels > 0
      ? Math.max(52, 38 + matrixLabels * matrixCell)
      : 88;
  card(doc, MARGIN, y, cardWidth, cardHeight);
  font(doc, "bold", 8.2, INK);
  doc.text(task === "classification" ? "Confusion matrix" : "Prediksi vs aktual", MARGIN + 4, y + 6);
  font(doc, "normal", 6.5, SLATE);
  doc.text(
    task === "classification" ? "Jumlah prediksi per kelas" : "Semakin dekat diagonal, semakin akurat",
    MARGIN + 4,
    y + 10,
  );

  if (task === "classification") {
    const matrix = best.confusionMatrix;
    if (matrix) {
      drawConfusionMatrix(doc, MARGIN + 4, y + 13, cardWidth - 8, matrix.labels, matrix.matrix);
    } else {
      paragraph(doc, "Confusion matrix tidak tersedia untuk model ini.", MARGIN + 4, y + 18, cardWidth - 8, 7, SLATE);
    }
  } else {
    const points = (best.predictions ?? []).filter(
      (point): point is { actual: number; predicted: number } =>
        typeof point.actual === "number" && typeof point.predicted === "number",
    );
    if (points.length > 1) {
      drawScatter(doc, MARGIN + 4, y + 13, cardWidth - 8, points);
    } else {
      paragraph(doc, "Grafik prediksi tidak tersedia untuk model ini.", MARGIN + 4, y + 18, cardWidth - 8, 7, SLATE);
    }
  }

  font(doc, "bold", 8.2, INK);
  doc.text("Ringkasan metrik", rightX, y + 6);
  const metricRows =
    task === "classification"
      ? [
          ["Accuracy", formatPercent(best.metrics.accuracy)],
          ["Precision (weighted)", formatPercent(best.metrics.precision)],
          ["Recall (weighted)", formatPercent(best.metrics.recall)],
          ["F1-score (weighted)", formatPercent(best.metrics.f1)],
          ["ROC-AUC", best.metrics.rocAuc != null ? formatNumber(best.metrics.rocAuc, 4) : "-"],
          ["CV score", scoreLabel(best.metrics.cvScore, task)],
        ]
      : [
          ["R²", formatNumber(best.metrics.r2, 4)],
          ["RMSE", formatNumber(best.metrics.rmse, 4)],
          ["MAE", formatNumber(best.metrics.mae, 4)],
          ["MAPE", best.metrics.mape != null ? formatPercent(best.metrics.mape) : "-"],
          ["CV score", scoreLabel(best.metrics.cvScore, task)],
        ];
  let rowY = y + 13;
  metricRows.forEach(([label, value], index) => {
    if (index % 2 === 0) {
      setFill(doc, SOFT);
      doc.roundedRect(rightX, rowY - 3.2, rightWidth, 6.2, 1, 1, "F");
    }
    font(doc, "normal", 6.9, SLATE);
    doc.text(label, rightX + 2, rowY + 0.6);
    font(doc, "bold", 7.2, INK);
    doc.text(value, rightX + rightWidth - 2, rowY + 0.6, { align: "right" });
    rowY += 6.4;
  });

  let noteY = rowY + 3;
  const cv = best.metrics.cvScore;
  const test = primaryScore(best, task);
  let stability = "";
  if (cv != null && test !== null) {
    const delta = Math.abs(cv - test);
    stability =
      delta <= 0.05
        ? "Skor cross-validation dan data uji relatif dekat, indikasi model cukup stabil."
        : "Selisih skor cukup besar. Model mungkin sensitif terhadap pembagian data; pertimbangkan menambah data.";
  }
  if (stability) {
    noteY = paragraph(doc, stability, rightX, noteY, rightWidth, 6.5, SLATE, 3.7) + 2;
  }
  paragraph(
    doc,
    report.task === "classification"
      ? "Metrik dihitung pada data uji yang tidak dipakai saat pelatihan. F1-score weighted memperhitungkan jumlah sampel tiap kelas."
      : "R² menunjukkan proporsi variasi target yang dijelaskan model. RMSE dan MAE mengukur rata-rata selisih prediksi terhadap nilai aktual.",
    rightX,
    noteY,
    rightWidth,
    6.3,
    SLATE_LIGHT,
    3.5,
  );
  y += task === "classification" ? Math.max(cardHeight + 6, 70) : 94;

  y = sectionLabel(doc, MARGIN, y, "Contoh hasil pada data uji", "Delapan baris pertama dari data uji");
  const preview = report.testPreview.length > 0 ? report.testPreview : (best.predictions ?? []).slice(0, 8);
  if (task === "classification") {
    y = drawTable(
      doc,
      y,
      ["#", "Aktual", "Prediksi", "Status", "Keyakinan"],
      preview.slice(0, 8).map((point, index) => [
        String(index + 1),
        String(point.actual),
        String(point.predicted),
        String(point.actual) === String(point.predicted) ? "Tepat" : "Meleset",
        point.probability != null ? formatPercent(point.probability) : "-",
      ]),
      {
        columnStyles: {
          0: { cellWidth: 9, halign: "center" },
          1: { halign: "left" },
          2: { halign: "left" },
          3: { halign: "left" },
          4: { halign: "right" },
        },
        didParseCell: (data) => {
          if (data.section === "body" && data.row.index >= 0) {
            const status = preview[data.row.index];
            if (status && String(status.actual) !== String(status.predicted)) {
              data.cell.styles.textColor = [190, 18, 60];
            }
          }
        },
      },
    );
  } else {
    y = drawTable(
      doc,
      y,
      ["#", "Aktual", "Prediksi", "Selisih"],
      preview.slice(0, 8).map((point, index) => {
        const actual = Number(point.actual);
        const predicted = Number(point.predicted);
        return [
          String(index + 1),
          formatNumber(actual, 4),
          formatNumber(predicted, 4),
          formatNumber(predicted - actual, 4),
        ];
      }),
      {
        columnStyles: {
          0: { cellWidth: 9, halign: "center" },
          1: { halign: "right" },
          2: { halign: "right" },
          3: { halign: "right" },
        },
      },
    );
  }
}

function drawHistoryAndNotesPage(doc: jsPDF, input: PdfReportInput) {
  const { report, history = [] } = input;
  const task = report.task;
  let y = startSection(
    doc,
    "Bagian 05 · Penggunaan",
    "Prediksi & catatan akhir",
    "Riwayat prediksi manual, metodologi, dan batasan yang perlu diketahui sebelum memakai model.",
  );

  if (history.length > 0) {
    const latest = history[0];
    card(doc, MARGIN, y, CONTENT_WIDTH, 22, { fill: [248, 250, 252] });
    font(doc, "bold", 6.1, SLATE);
    doc.text("PREDIKSI MANUAL TERAKHIR", MARGIN + 5, y + 6.5);
    font(doc, "bold", 12.5, INK);
    doc.text(
      task === "classification"
        ? `Kelas: ${latest.result.value}`
        : `Nilai: ${formatNumber(Number(latest.result.value), 4)}`,
      MARGIN + 5,
      y + 14.5,
    );
    font(doc, "normal", 6.7, SLATE);
    doc.text(
      `${new Date(latest.createdAt).toLocaleString("id-ID")}${
        latest.result.confidence != null
          ? ` · keyakinan ${formatPercent(latest.result.confidence)}`
          : ""
      }`,
      PAGE_WIDTH - MARGIN - 5,
      y + 14.5,
      { align: "right" },
    );
    y += 28;

    y = sectionLabel(doc, MARGIN, y, "Riwayat prediksi", `${history.length} prediksi manual pada sesi ini`);
    y = drawTable(
      doc,
      y,
      ["Waktu", "Hasil", "Keyakinan", "Variabel diisi"],
      history.slice(0, 8).map((record) => [
        new Date(record.createdAt).toLocaleString("id-ID", {
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }),
        task === "classification" ? String(record.result.value) : formatNumber(Number(record.result.value), 4),
        record.result.confidence != null ? formatPercent(record.result.confidence) : "-",
        String(Object.values(record.values).filter((value) => value !== "").length),
      ]),
      {
        columnStyles: {
          0: { halign: "left" },
          1: { halign: "left" },
          2: { halign: "right" },
          3: { halign: "right" },
        },
      },
    );
  } else {
    y = drawCallout(
      doc,
      MARGIN,
      y,
      CONTENT_WIDTH,
      "Belum ada prediksi manual",
      "Buka langkah Prediksi di AutoML Studio, isi nilai variabel, lalu hasil prediksi akan tercatat di sini saat laporan dibuat.",
      "info",
    );
  }

  if (y > 160) {
    y = startSection(doc, "Bagian 05 · Lanjutan", "Metodologi & batasan", "Cara model dilatih dan hal yang perlu diperhatikan.");
  }
  y = sectionLabel(doc, MARGIN, y + 1, "Metodologi", "Reproduksi alur pelatihan");
  y = drawBullets(
    doc,
    MARGIN,
    y,
    CONTENT_WIDTH,
    [
      `Dataset dibersihkan dari baris target kosong, lalu dibagi menjadi data latih dan data uji (${Math.round((1 - input.config.testSize) * 100)}% / ${Math.round(input.config.testSize * 100)}% sesuai konfigurasi sesi).`,
      "Preprocessing numerik memakai median + StandardScaler; kategorikal memakai modus + one-hot encoding dengan batas 30 kategori.",
      `Setiap algoritma dievaluasi dengan ${report.task === "classification" ? "stratified " : ""}cross-validation dan metrik utama ${metricLabel(task)}.`,
      "Model terbaik dipilih berdasarkan skor data uji, lalu dilatih ulang pada seluruh data agar siap menerima input baru.",
      "Seluruh pelatihan berjalan di browser melalui Pyodide (Python 3.14 + scikit-learn 1.8). Tidak ada data yang dikirim ke server.",
      "Paket ZIP berisi train_model.py, predict_model.py, requirements.txt, dataset, contoh input, dan perbandingan model untuk direproduksi di komputer lokal.",
    ],
    { bullet: BRAND },
  );
  y += 2;

  y = sectionLabel(doc, MARGIN, y, "Batasan & etika penggunaan", "Gunakan hasil secara bertanggung jawab");
  y = drawBullets(
    doc,
    MARGIN,
    y,
    CONTENT_WIDTH,
    [
      "Evaluasi memakai satu pembagian data uji. Dataset kecil dapat menghasilkan skor yang berubah cukup besar bila data diacak ulang.",
      "Korelasi antar fitur tidak membuktikan hubungan sebab-akibat. Jangan memakai model untuk keputusan berisiko tinggi tanpa validasi domain.",
      "Kualitas prediksi sangat bergantung pada kualitas dan keterwakilan data. Data baru di luar pola pelatihan dapat menghasilkan prediksi yang kurang tepat.",
      "Periksa bias data, terutama bila target menyangkut kelompok orang. Pertimbangkan audit model dan validasi manusia sebelum produksi.",
      "Model .joblib dibuat dengan scikit-learn di browser. Jika versi Python/library berbeda, jalankan train_model.py untuk membuat ulang model.",
    ],
    { bullet: AMBER },
  );

  if (report.warnings.length > 0) {
    y += 2;
    y = drawCallout(
      doc,
      MARGIN,
      y,
      CONTENT_WIDTH,
      "Catatan dataset",
      report.warnings.slice(0, 4).join("  •  "),
      "warning",
    );
  }

  // Footer penutup.
  setDraw(doc, BORDER);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, 272, PAGE_WIDTH - MARGIN, 272);
  font(doc, "bold", 7.4, INK);
  doc.text("AutoML Studio", MARGIN, 278);
  font(doc, "normal", 6.4, SLATE);
  doc.text(
    "Laporan ini dibuat otomatis dari sesi pelatihan. Data tetap berada di perangkat pengguna.",
    MARGIN,
    282,
  );
}

function addHeadersAndFooters(doc: jsPDF) {
  const total = doc.getNumberOfPages();
  const generated = new Date().toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  for (let page = 2; page <= total; page += 1) {
    doc.setPage(page);
    setFill(doc, [248, 250, 252]);
    doc.rect(0, 0, PAGE_WIDTH, 26, "F");
    setDraw(doc, BORDER);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, 26, PAGE_WIDTH - MARGIN, 26);

    setFill(doc, BRAND);
    doc.roundedRect(MARGIN, 8, 6.4, 6.4, 1.6, 1.6, "F");
    font(doc, "bold", 5.2, WHITE);
    doc.text("AS", MARGIN + 3.2, 12.4, { align: "center" });
    font(doc, "bold", 8.4, INK);
    doc.text("AutoML Studio", MARGIN + 9.5, 12.6);
    font(doc, "normal", 5.8, SLATE);
    doc.text("Laporan Analisis Model", MARGIN + 9.5, 16.2);

    font(doc, "normal", 6.4, SLATE);
    doc.text(`Dibuat ${generated}`, PAGE_WIDTH - MARGIN, 12.6, { align: "right" });

    setDraw(doc, BORDER);
    doc.line(MARGIN, 283, PAGE_WIDTH - MARGIN, 283);
    font(doc, "normal", 6.2, SLATE_LIGHT);
    doc.text("AutoML Studio · machine learning tanpa coding, 100% di browser", MARGIN, 288);
    font(doc, "bold", 6.4, SLATE);
    doc.text(`Halaman ${page} dari ${total}`, PAGE_WIDTH - MARGIN, 288, { align: "right" });
  }

  doc.setPage(1);
}

function generateClusteringPdfReport(input: PdfReportInput): PdfReportOutput {
  const { dataset, report } = input;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const automaticBest = report.models.find((model) => model.key === report.bestKey && !model.error) ?? report.models[0];
  const best = report.models.find((model) => model.key === (report.outputKey ?? report.bestKey) && !model.error) ?? automaticBest;
  const m = best?.metrics ?? {};
  const base = slugify(dataset.fileName.replace(/\.[^.]+$/, "")) || "dataset";

  // Cover
  setFill(doc, COVER_BG); doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, "F");
  font(doc, "bold", 22, WHITE); doc.text("AutoML Studio", MARGIN, 45);
  font(doc, "bold", 16, BRAND_LIGHT); doc.text("Laporan Clustering", MARGIN, 60);
  font(doc, "normal", 10, [203, 213, 225]); doc.text(fitText(doc, dataset.fileName, CONTENT_WIDTH), MARGIN, 75);
  doc.text(`Model terbaik: ${best?.name ?? report.bestKey}`, MARGIN, 86);
  doc.text(`${report.datasetInfo.rows} baris · ${report.features.length} fitur`, MARGIN, 96);
  doc.text(`Durasi ${formatDuration(report.durationSeconds)}`, MARGIN, 106);

  // Comparison page
  doc.addPage();
  let y = sectionLabel(doc, MARGIN, 58, "Clustering Landscape", "Perbandingan intrinsic metric; tidak ada target eksternal.");
  const rows = [...report.models].map((model) => [
    model.name,
    model.error ? `Error: ${model.error}` : String(model.metrics.nClusters ?? "—"),
    model.metrics.silhouette == null ? "—" : formatNumber(model.metrics.silhouette, 4),
    model.metrics.daviesBouldin == null ? "—" : formatNumber(model.metrics.daviesBouldin, 4),
    model.metrics.calinskiHarabasz == null ? "—" : formatNumber(model.metrics.calinskiHarabasz, 3),
    String(model.metrics.noisePoints ?? 0),
    formatDuration(model.trainSeconds),
  ]);
  autoTable(doc, {
    startY: y + 3,
    head: [["Model", "Cluster", "Silhouette", "Davies-Bouldin", "Calinski-H.", "Noise", "Waktu"]],
    body: rows,
    theme: "grid",
    styles: { fontSize: 7.2, cellPadding: 2.2, overflow: "linebreak" },
    headStyles: { fillColor: BRAND, textColor: WHITE },
    margin: { left: MARGIN, right: MARGIN },
  });

  // Best + sizes + methodology
  doc.addPage();
  y = sectionLabel(doc, MARGIN, 58, `Analisis ${best?.name ?? "Clustering"}`, "Silhouette lebih tinggi lebih baik; Davies-Bouldin lebih rendah lebih baik.");
  const summaryCards: [string, string][] = [
    ["Jumlah cluster", String(m.nClusters ?? "—")],
    ["Noise points", String(m.noisePoints ?? 0)],
    ["Silhouette", formatNumber(m.silhouette ?? null, 4)],
    ["Davies-Bouldin", formatNumber(m.daviesBouldin ?? null, 4)],
    ["Calinski-Harabasz", formatNumber(m.calinskiHarabasz ?? null, 4)],
    ["Inertia", formatNumber(m.inertia ?? null, 4)],
  ];
  summaryCards.forEach(([label, value], index) => {
    const col = index % 3; const row = Math.floor(index / 3); const x = MARGIN + col * (CONTENT_WIDTH / 3); const yy = y + row * 24;
    card(doc, x, yy, CONTENT_WIDTH / 3 - 3, 19, { fill: SOFT });
    font(doc, "bold", 7.5, SLATE); doc.text(label, x + 4, yy + 7);
    font(doc, "bold", 12, INK); doc.text(value, x + 4, yy + 15);
  });
  let sizesY = y + 55;
  const sizes = Object.entries(m.clusterSizes ?? {}).sort((a, b) => b[1] - a[1]);
  if (sizes.length) {
    autoTable(doc, {
      startY: sizesY,
      head: [["Cluster", "Jumlah baris", "Proporsi"]],
      body: sizes.map(([cluster, count]) => [cluster === "-1" ? "Noise (-1)" : `Cluster ${cluster}`, String(count), formatPercent(count / Math.max(1, report.datasetInfo.rows))]),
      theme: "grid", styles: { fontSize: 8 }, headStyles: { fillColor: BRAND, textColor: WHITE }, margin: { left: MARGIN, right: MARGIN },
    });
    sizesY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? sizesY;
  }

  // Methodology + warnings + notes
  doc.addPage();
  y = sectionLabel(doc, MARGIN, 58, "Metodologi + Batasan", "Clustering tidak memiliki label klasifikasi eksternal.");
  const notes = [
    `Fitur: ${report.features.join(", ")}`,
    `Preprocessing numeric imputation median + scaling; kategorikal imputation modus + one-hot encoding; kategori dibatasi; fitur kosong/konstan diabaikan di app.`,
    `Metrik intrinsic dihitung pada output model; silhouette/Davies-Bouldin/Calinski-Harabasz tidak menjamin cluster benar secara domain.`,
    `Model tanpa native prediction pada data baru memerlukan strategi assignment tambahan; cluster -1 dapat berarti noise.`,
    `Validasi stability + external labels + domain + privacy + reproducibility + data leakage + versioning.`,
    ...report.warnings,
    ...report.preprocessing.notes,
  ];
  let notesY = paragraph(doc, notes[0] ?? "", MARGIN, y + 3, CONTENT_WIDTH, 8.4);
  for (const note of notes.slice(1, 12)) {
    notesY += 2;
    notesY = paragraph(doc, `• ${note}`, MARGIN, notesY, CONTENT_WIDTH, 8, SLATE, 4.2);
    if (notesY > CONTENT_BOTTOM - 12) break;
  }

  addHeadersAndFooters(doc);
  return { blob: doc.output("blob"), filename: `automl-laporan-${base}-clustering.pdf`, pageCount: doc.getNumberOfPages() };
}

export function generatePdfReport(input: PdfReportInput): PdfReportOutput {
  if (input.report.task === "clustering") return generateClusteringPdfReport(input);
  const { dataset, report } = input;
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  drawCover(doc, input);
  drawDatasetPage(doc, input);
  drawComparisonPage(doc, input);
  drawBestModelPage(doc, input);
  drawEvaluationPage(doc, input);
  drawHistoryAndNotesPage(doc, input);
  addHeadersAndFooters(doc);

  const pageCount = doc.getNumberOfPages();
  const base = slugify(dataset.fileName.replace(/\.[^.]+$/, "")) || "dataset";
  const filename = `automl-laporan-${base}${report.task === "classification" ? "-klasifikasi" : "-regresi"}.pdf`;
  const blob = doc.output("blob");

  return { blob, filename, pageCount };
}
