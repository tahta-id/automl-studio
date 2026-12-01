import type { Dataset, DatasetConfig } from "./types";

function normalizeName(value: string): string {
  return value.toLowerCase().replace(/[_\-\s]/g, "").replace(/[()]/g, "");
}

export function detectQualityWarnings(dataset: Dataset, config: DatasetConfig): string[] {
  const warnings: string[] = [];
  const target = config.target;
  const targetNorm = normalizeName(target);

  // Leakage nama: fitur yang nyaris sama dengan target.
  for (const feature of config.features) {
    const norm = normalizeName(feature);
    if (!norm || !targetNorm) continue;
    if (
      feature !== target &&
      (norm === targetNorm ||
        norm.startsWith(targetNorm + "_") ||
        norm.endsWith("_" + targetNorm) ||
        norm.includes(targetNorm + "copy") ||
        norm.includes(targetNorm + "final"))
    ) {
      warnings.push(`Kemungkinan target leakage: fitur "${feature}" sangat mirip target "${target}". Cek sebelum latih.`);
    }
  }

  // Fitur ID / konstan / high-cardinality yang dipilih.
  for (const feature of config.features) {
    const meta = dataset.meta.find((column) => column.name === feature);
    if (!meta) continue;
    if (meta.isConstant) {
      warnings.push(`Fitur "${feature}" konstan; biasanya tidak berguna.`);
    }
    if (meta.isLikelyId) {
      warnings.push(`Fitur "${feature}" terlihat seperti ID; berisiko overfitting.`);
    }
    if (meta.kind === "empty") {
      warnings.push(`Fitur "${feature}" kosong; akan diabaikan atau hanya noise.`);
    }
    if (meta.missing > 0 && meta.uniqueRatio > 0.2) {
      // hanya peringatan ringan; imputasi otomatis tetap berjalan
    }
    if (meta.highCardinality && meta.kind === "categorical") {
      warnings.push(`Fitur kategorikal "${feature}" berkardinalitas tinggi; one-hot bisa membesar.`);
    }
  }

  // Dataset kecil + fitur banyak.
  if (dataset.rowCount < 50) {
    warnings.push("Dataset sangat kecil (<50 baris); hasil CV bisa tidak stabil.");
  }
  if (config.features.length > Math.max(1, Math.floor(dataset.rowCount / 10))) {
    warnings.push(`Fitur banyak (${config.features.length}) dibanding baris (${dataset.rowCount}); risiko overfitting. Kurangi fitur atau tambah data.`);
  }

  // Class imbalance klasifikasi.
  if (config.task === "classification") {
    const targetIndex = dataset.columns.indexOf(target);
    if (targetIndex >= 0 && dataset.rowCount > 0) {
      const counts = new Map<string, number>();
      for (const row of dataset.rows) {
        const cell = row[targetIndex];
        if (cell === null || cell === undefined || cell === "") continue;
        const key = String(cell);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      const values = Array.from(counts.values());
      if (values.length >= 2) {
        const max = Math.max(...values);
        const min = Math.min(...values);
        const ratio = max / Math.max(1, min);
        if (ratio >= 5) {
          warnings.push(`Kelas target tidak seimbang (rasio ~${ratio.toFixed(1)}:1). Lihat PR-AUC/recall per kelas, bukan hanya accuracy.`);
        }
        const rare = Array.from(counts.entries()).filter(([, count]) => count < 2);
        if (rare.length > 0) {
          warnings.push(`Ada ${rare.length} kelas dengan <2 baris; kelas ini dibuang otomatis atau CV tidak stabil.`);
        }
      }
    }
  }

  // Duplikat baris sederhana pada sampel.
  const seen = new Set<string>();
  let duplicates = 0;
  const sample = dataset.rows.slice(0, 5000);
  for (const row of sample) {
    const key = JSON.stringify(row);
    if (seen.has(key)) duplicates += 1;
    else seen.add(key);
  }
  if (duplicates > 0) {
    warnings.push(`Ditemukan ~${duplicates} baris duplikat (sampel); hapus duplikat untuk evaluasi lebih jujur.`);
  }

  return Array.from(new Set(warnings));
}
