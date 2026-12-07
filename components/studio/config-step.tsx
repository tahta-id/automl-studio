"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  CircleAlert,
  Cpu,
  Database,
  Gauge,
  Info,
  Loader2,
  Play,
  Search,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Target,
  Timer,
  Wand2,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { algorithmsForTask } from "@/lib/algorithms";
import { columnIssue, suggestConfig } from "@/lib/data";
import { useStudioStore } from "@/lib/store";
import type { ColumnMeta } from "@/lib/types";
import { cn, formatNumber, formatPercent } from "@/lib/utils";

const KIND_STYLES: Record<ColumnMeta["kind"], { label: string; className: string }> = {
  numeric: { label: "angka", className: "bg-sky-50 text-sky-700 border-sky-200" },
  categorical: { label: "kategori", className: "bg-violet-50 text-violet-700 border-violet-200" },
  datetime: { label: "tanggal", className: "bg-amber-50 text-amber-700 border-amber-200" },
  empty: { label: "kosong", className: "bg-ink-100 text-ink-500 border-ink-200" },
};

function Cell({ value }: { value: string | number | boolean | null }) {
  if (value === null || value === undefined || value === "") return <span className="text-ink-300">—</span>;
  const text = String(value);
  return <span title={text}>{text.length > 32 ? `${text.slice(0, 30)}…` : text}</span>;
}

export function ConfigStep() {
  const dataset = useStudioStore((state) => state.dataset);
  const config = useStudioStore((state) => state.config);
  const warnings = useStudioStore((state) => state.configWarnings);
  const engineStatus = useStudioStore((state) => state.engineStatus);
  const engineMessage = useStudioStore((state) => state.engineMessage);
  const trainingStatus = useStudioStore((state) => state.trainingStatus);
  const report = useStudioStore((state) => state.report);
  const setStep = useStudioStore((state) => state.setStep);
  const setTarget = useStudioStore((state) => state.setTarget);
  const setTask = useStudioStore((state) => state.setTask);
  const toggleFeature = useStudioStore((state) => state.toggleFeature);
  const setFeatures = useStudioStore((state) => state.setFeatures);
  const setTestSize = useStudioStore((state) => state.setTestSize);
  const setCvFolds = useStudioStore((state) => state.setCvFolds);
  const setOptimize = useStudioStore((state) => state.setOptimize);
  const setNClusters = useStudioStore((state) => state.setNClusters);
  const toggleAlgorithm = useStudioStore((state) => state.toggleAlgorithm);
  const setAllAlgorithms = useStudioStore((state) => state.setAllAlgorithms);
  const ensureEngine = useStudioStore((state) => state.ensureEngine);
  const startTraining = useStudioStore((state) => state.startTraining);
  const [search, setSearch] = useState("");
  const autoStarted = useRef(false);

  useEffect(() => {
    if (!autoStarted.current) {
      autoStarted.current = true;
      void ensureEngine();
    }
  }, [ensureEngine]);

  if (!dataset) {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <p className="text-sm font-bold text-ink-900">Belum ada dataset.</p>
        <Button className="mt-4" onClick={() => setStep(1)}>
          <ArrowLeft className="h-4 w-4" /> Kembali ke upload
        </Button>
      </div>
    );
  }

  const algorithms = algorithmsForTask(config.task);
  const targetMeta = dataset.meta.find((column) => column.name === config.target);
  const isClustering = config.task === "clustering";
  const recommendation = suggestConfig(dataset, config.target);
  const recommendedSet = useMemo(() => new Set(recommendation.features), [recommendation.features]);
  const candidates = dataset.meta.filter(
    (column) => column.name !== config.target && column.kind !== "empty",
  );
  const filteredCandidates = candidates.filter((column) =>
    column.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const selectedSet = new Set(config.features);
  const numericTargetIssue = config.task === "regression" && targetMeta?.kind !== "numeric";
  const targetReady = isClustering || Boolean(config.target);
  const trainDisabled =
    config.features.length === 0 ||
    !targetReady ||
    numericTargetIssue ||
    dataset.rowCount < 18 ||
    trainingStatus === "running";
  const estimatedTestRows = Math.max(1, Math.round(dataset.rowCount * config.testSize));
  const notes = Array.from(new Set([...dataset.warnings, ...warnings]));
  const previewRows = dataset.rows.slice(0, 6);

  return (
    <div className="animate-fade-up space-y-5">
      <div className="surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-lg shadow-brand-500/25">
            <Database className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-extrabold text-ink-900">{dataset.fileName}</p>
              {dataset.source === "sample" && <Badge variant="violet">Sampel</Badge>}
            </div>
            <p className="mt-0.5 text-[11px] text-ink-500">
              {dataset.rowCount.toLocaleString("id-ID")} baris · {dataset.columns.length} kolom ·{" "}
              {dataset.meta.filter((column) => column.missing > 0).length} kolom dengan missing value
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="success">
            <Target className="h-3 w-3" />
            Target: {config.target || "—"}
          </Badge>
          <Badge variant={config.task === "classification" ? "brand" : "info"}>
            {config.task === "classification" ? "Klasifikasi" : "Regresi"}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => setStep(1)}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Ganti dataset
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <section className="surface p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <Target className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm font-extrabold text-ink-900">
                {isClustering ? "Apa yang ingin dikelompokkan?" : "Apa yang ingin diprediksi?"}
              </h2>
            </div>
            <div className="mt-4 space-y-3">
              {!isClustering && (
                <div>
                  <label htmlFor="target" className="label mb-1.5 block text-xs">
                    Kolom target
                  </label>
                  <div className="relative">
                    <select
                      id="target"
                      className="input appearance-none pr-9"
                      value={config.target}
                      onChange={(event) => setTarget(event.target.value)}
                    >
                      {dataset.meta
                        .filter((column) => column.kind !== "empty")
                        .map((column) => (
                          <option key={column.name} value={column.name}>
                            {column.name} ({KIND_STYLES[column.kind].label})
                          </option>
                        ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  </div>
                </div>
              )}
              <div>
                <span className="label mb-1.5 block text-xs">Jenis tugas</span>
                <div className="grid grid-cols-3 rounded-xl border border-ink-200 bg-ink-50 p-1">
                  {(["classification", "regression", "clustering"] as const).map((task) => (
                    <button
                      key={task}
                      type="button"
                      onClick={() => setTask(task)}
                      className={cn(
                        "h-9 rounded-lg px-2 text-[10px] font-bold transition",
                        config.task === task
                          ? "bg-white text-ink-900 shadow-sm"
                          : "text-ink-500 hover:text-ink-800",
                      )}
                    >
                      {task === "classification" ? "Klasifikasi" : task === "regression" ? "Regresi" : "Clustering"}
                    </button>
                  ))}
                </div>
              </div>
              {isClustering && (
                <div>
                  <label htmlFor="n-clusters" className="label mb-1.5 block text-xs">
                    Jumlah cluster (k)
                  </label>
                  <input
                    id="n-clusters"
                    type="number"
                    min={2}
                    max={50}
                    step={1}
                    value={config.nClusters ?? 3}
                    onChange={(event) => setNClusters(Number(event.target.value))}
                    className="input h-10"
                  />
                  <p className="mt-1 text-[10px] text-ink-500">
                    Dipakai K-Means, MiniBatchKMeans, Agglomerative, Spectral, BIRCH, GMM. DBSCAN/HDBSCAN/OPTICS/MeanShift/Affinity menemukan cluster sendiri. k dibatasi agar valid.
                  </p>
                </div>
              )}
            </div>

            {!isClustering && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-ink-500">
                <Info className="h-3 w-3 text-brand-500" />
                {targetMeta?.kind === "numeric" && targetMeta.unique > 15 ? (
                  <span>Target berupa angka kontinu, cocok untuk regresi.</span>
                ) : (
                  <span>Target berupa kelas/kategori, cocok untuk klasifikasi.</span>
                )}
                {targetMeta && (
                  <span className="text-ink-400">
                    · {targetMeta.unique.toLocaleString("id-ID")} nilai unik ·{" "}
                    {formatPercent(targetMeta.missing / dataset.rowCount)} kosong
                  </span>
                )}
              </div>
            )}

            {isClustering && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-[11px] text-sky-800">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Clustering tidak membutuhkan kolom target. Pilih fitur numerik/kategorikal; kosong otomatis diimputasi + di-encode + discale. Silhouette/Davies-Bouldin/Calinski-Harabasz dievaluasi jika cluster valid.
              </div>
            )}

            {numericTargetIssue && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] text-rose-700">
                <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Target regresi harus berupa angka. Pilih kolom angka atau ubah tugas menjadi
                klasifikasi.
              </div>
            )}
          </section>

          <section className="surface overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-ink-100 p-5 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-50 text-violet-600">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </span>
                  <h2 className="text-sm font-extrabold text-ink-900">Pilih fitur</h2>
                  <Badge variant={config.features.length > 0 ? "success" : "danger"}>
                    {config.features.length}/{candidates.length} dipilih
                  </Badge>
                </div>
                <p className="mt-1.5 text-[11px] text-ink-500">
                  Gunakan kolom yang relevan. Kolom ID unik sebaiknya tidak dipakai.
                </p>
              </div>
              <div className="flex gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setFeatures(recommendation.features)}>
                  <Sparkles className="h-3 w-3" />
                  Rekomendasi
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFeatures(candidates.filter((column) => column.kind !== "datetime").map((column) => column.name))}
                >
                  Semua
                </Button>
              </div>
            </div>

            <div className="p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Cari dari ${candidates.length} kolom…`}
                  className="input h-9 pl-9 text-xs"
                />
              </div>

              <div className="mt-3 max-h-[368px] space-y-1.5 overflow-y-auto pr-1">
                {filteredCandidates.map((column) => {
                  const selected = selectedSet.has(column.name);
                  const issue = columnIssue(column, dataset.rowCount);
                  const recommended = recommendedSet.has(column.name);
                  return (
                    <label
                      key={column.name}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition",
                        selected
                          ? "border-brand-200 bg-brand-50/60"
                          : "border-transparent hover:border-ink-200 hover:bg-ink-50/60",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleFeature(column.name)}
                        className="h-3.5 w-3.5 shrink-0 accent-brand-600"
                      />
                      <span
                        className={cn(
                          "shrink-0 rounded border px-1.5 py-0.5 text-[8px] font-bold uppercase",
                          KIND_STYLES[column.kind].className,
                        )}
                      >
                        {KIND_STYLES[column.kind].label}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-[11.5px] font-bold text-ink-800">
                            {column.name}
                          </span>
                          {recommended && !selected && (
                            <span className="rounded bg-brand-50 px-1 py-0.5 text-[8px] font-bold text-brand-600">
                              rekomendasi
                            </span>
                          )}
                          {issue && (
                            <span title={issue} className="text-amber-500">
                              <AlertTriangle className="h-3 w-3" />
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[9px] text-ink-400">
                          <span>{column.unique.toLocaleString("id-ID")} unik</span>
                          {column.missing > 0 && (
                            <span className={column.missing / dataset.rowCount > 0.5 ? "text-rose-500" : ""}>
                              {formatPercent(column.missing / dataset.rowCount)} kosong
                            </span>
                          )}
                          {column.sampleValues[0] && (
                            <span className="max-w-[180px] truncate">contoh: {column.sampleValues[0]}</span>
                          )}
                        </span>
                      </span>
                    </label>
                  );
                })}
                {filteredCandidates.length === 0 && (
                  <p className="py-6 text-center text-xs text-ink-400">Tidak ada kolom yang cocok.</p>
                )}
              </div>

              {notes.length > 0 && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold text-amber-800">
                    <AlertTriangle className="h-3 w-3" />
                    Perlu diperhatikan
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {notes.slice(0, 5).map((warning) => (
                      <li key={warning} className="text-[10px] leading-relaxed text-amber-700">
                        · {warning}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <details className="group border-t border-ink-100">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3.5 text-[11px] font-bold text-ink-600 transition hover:bg-ink-50/60">
                <span className="flex items-center gap-2">
                  <Database className="h-3.5 w-3.5 text-ink-400" />
                  Lihat preview data ({dataset.rowCount.toLocaleString("id-ID")} baris)
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-ink-400 transition group-open:rotate-180" />
              </summary>
              <div className="overflow-x-auto border-t border-ink-100">
                <table className="w-full text-left text-[10px]">
                  <thead className="bg-ink-50/80">
                    <tr>
                      {dataset.columns.map((column) => (
                        <th
                          key={column}
                          className={cn(
                            "whitespace-nowrap px-3 py-2 text-[9px] font-bold uppercase tracking-wide text-ink-500",
                            column === config.target && "bg-brand-50 text-brand-700",
                          )}
                        >
                          {column}
                          {column === config.target && " ★"}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, index) => (
                      <tr key={index} className="border-t border-ink-100">
                        {row.map((cell, cellIndex) => (
                          <td key={cellIndex} className="max-w-[180px] truncate px-3 py-2 text-ink-600">
                            <Cell value={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-ink-100 px-5 py-2 text-[9px] text-ink-400">
                Menampilkan 6 baris pertama.{!isClustering ? " Kolom ★ adalah target." : " Tidak ada kolom target pada clustering."}
              </div>
            </details>
          </section>
        </div>

        <div className="space-y-5">
          <section className="surface p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-sky-50 text-sky-600">
                <Settings2 className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm font-extrabold text-ink-900">Pengaturan pelatihan</h2>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="test-size" className="text-[11px] font-bold text-ink-700">
                    Ukuran data uji
                  </label>
                  <span className="rounded-md bg-ink-100 px-2 py-0.5 font-mono text-[10px] font-bold text-ink-700">
                    {Math.round(config.testSize * 100)}%
                  </span>
                </div>
                <input
                  id="test-size"
                  type="range"
                  min={10}
                  max={40}
                  step={5}
                  value={Math.round(config.testSize * 100)}
                  onChange={(event) => setTestSize(Number(event.target.value) / 100)}
                  className="mt-2.5 w-full"
                />
                <p className="mt-1 text-[9px] text-ink-400">
                  ±{estimatedTestRows.toLocaleString("id-ID")} baris untuk menguji model.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-ink-700">Cross-validation</span>
                  <div className="flex rounded-lg border border-ink-200 bg-ink-50 p-0.5">
                    {[3, 5].map((fold) => (
                      <button
                        key={fold}
                        type="button"
                        onClick={() => setCvFolds(fold)}
                        className={cn(
                          "h-7 rounded-md px-2.5 text-[10px] font-bold transition",
                          config.cvFolds === fold
                            ? "bg-white text-brand-700 shadow-sm"
                            : "text-ink-500 hover:text-ink-800",
                        )}
                      >
                        {fold}-fold
                      </button>
                    ))}
                  </div>
                </div>
                <p className="mt-1 text-[9px] text-ink-400">
                  Semakin banyak fold, evaluasi makin stabil tetapi lebih lama.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOptimize(!config.optimize)}
                className="flex w-full items-start gap-3 rounded-xl border border-ink-200 bg-white p-3 text-left transition hover:border-brand-200"
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition",
                    config.optimize ? "bg-brand-600" : "bg-ink-200",
                  )}
                >
                  <span
                    className={cn(
                      "h-4 w-4 rounded-full bg-white shadow transition",
                      config.optimize && "translate-x-4",
                    )}
                  />
                </span>
                <span>
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-ink-800">
                    Optimasi hyperparameter
                    <span className="rounded bg-amber-50 px-1 py-0.5 text-[8px] font-bold text-amber-700">
                      lebih lambat
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[9.5px] leading-relaxed text-ink-400">
                    Grid search kecil untuk model terpilih. Dijalankan otomatis hanya untuk
                    dataset ≤ 8.000 baris.
                  </span>
                </span>
              </button>
            </div>
          </section>

          <section className="surface p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-amber-50 text-amber-600">
                  <Cpu className="h-3.5 w-3.5" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-ink-900">Algoritma</h2>
                  <p className="text-[9.5px] text-ink-400">{config.algorithms.length} model akan dilatih</p>
                </div>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" className="h-7 px-2 text-[10px]" onClick={() => setAllAlgorithms(false)}>
                  Min
                </Button>
                <Button variant="outline" size="sm" className="h-7 px-2 text-[10px]" onClick={() => setAllAlgorithms(true)}>
                  Semua
                </Button>
              </div>
            </div>

            <div className="mt-3.5 space-y-1">
              {algorithms.map((algorithm) => {
                const checked = config.algorithms.includes(algorithm.key);
                return (
                  <label
                    key={algorithm.key}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 transition",
                      checked
                        ? "border-brand-200 bg-brand-50/50"
                        : "border-transparent hover:bg-ink-50",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAlgorithm(algorithm.key)}
                      className="h-3.5 w-3.5 shrink-0 accent-brand-600"
                    />
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: algorithm.color }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-bold text-ink-800">
                        {algorithm.name}
                      </span>
                      <span className="block text-[9px] text-ink-400">{algorithm.family}</span>
                    </span>
                    {(algorithm.key === "svm" || algorithm.key === "svr") && (
                      <span title="Algoritma ini lebih berat untuk dataset besar" className="text-amber-500">
                        <Timer className="h-3 w-3" />
                      </span>
                    )}
                  </label>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-ink-100 bg-ink-50/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[10px] font-bold text-ink-700">
                  <Cpu className="h-3 w-3 text-brand-500" />
                  Mesin ML
                  {engineStatus === "loading" && <Loader2 className="h-3 w-3 animate-spin text-amber-500" />}
                  {engineStatus === "ready" && <Check className="h-3 w-3 text-emerald-500" />}
                </span>
                {engineStatus === "error" && (
                  <button
                    type="button"
                    onClick={() => void ensureEngine()}
                    className="text-[9px] font-bold text-brand-700 hover:underline"
                  >
                    Coba lagi
                  </button>
                )}
              </div>
              <p className="mt-1 text-[9.5px] leading-relaxed text-ink-500">
                {engineStatus === "idle" && "Mesin Python akan dimuat saat Anda mulai."}
                {engineStatus === "loading" && (engineMessage || "Menyiapkan Pyodide & scikit-learn…")}
                {engineStatus === "ready" && "scikit-learn siap di browser. Dataset tetap lokal."}
                {engineStatus === "error" && (engineMessage || "Gagal memuat mesin. Periksa koneksi internet.")}
              </p>
              {engineStatus === "loading" && <Progress value={0} indeterminate className="mt-2 h-1" />}
            </div>
          </section>

          <section className="surface border-brand-100 bg-gradient-to-b from-brand-50/60 to-white p-5">
            <div className="flex items-start gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-600 text-white shadow-lg shadow-brand-500/25">
                <Zap className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-ink-900">Siap melatih?</h2>
                <p className="mt-0.5 text-[10px] leading-relaxed text-ink-500">
                  {dataset.rowCount.toLocaleString("id-ID")} baris · {config.features.length} fitur ·{" "}
                  {config.algorithms.length} model · {config.cvFolds}-fold CV
                </p>
              </div>
            </div>

            {trainDisabled && (
              <p className="mt-3 rounded-lg bg-rose-50 px-2.5 py-2 text-[9.5px] font-medium text-rose-700">
                {config.features.length === 0
                  ? "Pilih minimal satu fitur."
                  : !targetReady
                    ? "Pilih kolom target."
                  : numericTargetIssue
                    ? "Target regresi harus berupa angka."
                    : dataset.rowCount < 18
                      ? "Dataset minimal 18 baris."
                      : "Pelatihan sedang berjalan."}
              </p>
            )}

            <Button
              className="mt-4 w-full"
              size="lg"
              disabled={trainDisabled}
              onClick={() => void startTraining()}
            >
              <Play className="h-4 w-4 fill-current" />
              {report ? "Latih ulang model" : `Latih ${config.algorithms.length} model`}
              <ArrowRight className="h-4 w-4" />
            </Button>
            <p className="mt-2.5 flex items-center justify-center gap-1 text-center text-[9px] text-ink-400">
              <Wand2 className="h-2.5 w-2.5" />
              Preprocessing & pemilihan model terbaik berjalan otomatis.
            </p>
          </section>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-ink-200/70 bg-white/60 px-4 py-3">
        <button
          type="button"
          onClick={() => setStep(1)}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-500 hover:text-ink-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke upload
        </button>
        <div className="flex items-center gap-2 text-[10px] text-ink-400">
          <Gauge className="h-3 w-3" />
          Semakin banyak model, semakin lama prosesnya.
        </div>
      </div>
    </div>
  );
}
