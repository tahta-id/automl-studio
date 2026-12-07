"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Check,
  CircleAlert,
  Clock,
  Code2,
  Download,
  FileText,
  Gauge,
  Info,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Database,
  Wand2,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useStudioStore } from "@/lib/store";
import type { ModelResult, TaskType, TrainingReport } from "@/lib/types";
import { cn, formatDuration, formatMetric, formatNumber, formatPercent } from "@/lib/utils";

function scoreOf(model: ModelResult, task: TaskType): number | null {
  if (task === "clustering") {
    const value = model.metrics.silhouette ?? (model.metrics.daviesBouldin == null ? null : -model.metrics.daviesBouldin);
    return typeof value === "number" ? value : null;
  }
  const value = task === "classification" ? model.metrics.f1 : model.metrics.r2;
  return typeof value === "number" ? value : null;
}

function formatAxis(value: number, task: TaskType) {
  if (task === "classification") return `${Math.round(value * 100)}%`;
  return Number(value).toFixed(2);
}

function chartTooltipFormatter(value: unknown, task: TaskType) {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return "—";
  if (task === "clustering") return formatNumber(number, 4);
  return task === "classification" ? formatPercent(number) : formatNumber(number, 4);
}

function ChartCard({
  title,
  subtitle,
  right,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("surface overflow-hidden", className)}>
      <div className="flex flex-col justify-between gap-2 border-b border-ink-100 px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-extrabold text-ink-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[10px] text-ink-400">{subtitle}</p>}
        </div>
        {right}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function ModelComparisonChart({
  models,
  task,
  useCv,
}: {
  models: ModelResult[];
  task: TaskType;
  useCv: boolean;
}) {
  const data = useMemo(
    () =>
      models
        .filter((model) => !model.error)
        .map((model) => {
          const value = useCv ? model.metrics.cvScore : scoreOf(model, task);
          return {
            name: model.name,
            score: typeof value === "number" ? value : 0,
            color: model.color,
          };
        })
        .sort((a, b) => b.score - a.score),
    [models, task, useCv],
  );

  if (data.length === 0) {
    return <p className="py-10 text-center text-xs text-ink-400">Data perbandingan belum tersedia.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={Math.max(220, 54 + data.length * 40)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 52, bottom: 0, left: 4 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eef2f7" />
        <XAxis
          type="number"
          domain={task === "classification" ? [0, 1] : ["auto", "auto"]}
          tickFormatter={(value: number) => formatAxis(value, task)}
          tick={{ fontSize: 10, fill: "#94a3b8" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          width={144}
          tick={{ fontSize: 10, fill: "#475569", fontWeight: 600 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: "#f8fafc" }}
          contentStyle={{
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            fontSize: 11,
            boxShadow: "0 10px 30px -12px rgba(15,23,42,.25)",
          }}
          formatter={(value) => [chartTooltipFormatter(value, task), useCv ? "CV score" : "Skor uji"]}
        />
        <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={18} background={{ fill: "#f1f5f9", radius: 6 }}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function FeatureImportanceChart({
  items,
}: {
  items: { name: string; value: number }[];
}) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl bg-ink-50/70 py-10 text-center">
        <Info className="h-5 w-5 text-ink-300" />
        <p className="mt-2 text-xs font-semibold text-ink-500">Feature importance tidak tersedia</p>
        <p className="mt-1 max-w-xs text-[10px] text-ink-400">
          Model ini tidak menyediakan skor kontribusi fitur yang stabil. Coba Random Forest atau
          Gradient Boosting untuk interpretasi yang lebih baik.
        </p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={Math.max(220, 40 + items.length * 32)}>
      <BarChart data={items} layout="vertical" margin={{ top: 0, right: 46, bottom: 0, left: 4 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eef2f7" />
        <XAxis
          type="number"
          domain={[0, 1]}
          tickFormatter={(value: number) => `${Math.round(value * 100)}%`}
          tick={{ fontSize: 9, fill: "#94a3b8" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          width={132}
          tick={{ fontSize: 10, fill: "#475569", fontWeight: 600 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: "#f8fafc" }}
          contentStyle={{
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            fontSize: 11,
          }}
          formatter={(value) => [formatPercent(Number(value)), "Kontribusi"]}
        />
        <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={14}>
          {items.map((item, index) => (
            <Cell key={item.name} fill={index === 0 ? "#4f46e5" : index < 3 ? "#818cf8" : "#c7d2fe"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function ConfusionMatrix({ model }: { model: ModelResult }) {
  const data = model.confusionMatrix;
  if (!data) {
    return <p className="py-8 text-center text-xs text-ink-400">Confusion matrix tidak tersedia.</p>;
  }
  if (data.labels.length > 12) {
    return (
      <div className="rounded-xl bg-ink-50 p-5 text-center">
        <Info className="mx-auto h-5 w-5 text-ink-300" />
        <p className="mt-2 text-xs font-semibold text-ink-500">
          Terlalu banyak kelas ({data.labels.length}) untuk ditampilkan rapi.
        </p>
        <p className="mt-1 text-[10px] text-ink-400">
          Gunakan laporan PDF atau unduh prediksi CSV untuk analisis per kelas.
        </p>
      </div>
    );
  }

  const max = Math.max(...data.matrix.flat(), 1);
  return (
    <div className="overflow-x-auto">
      <div className="mx-auto w-fit min-w-full">
        <p className="mb-1 text-center text-[9px] font-bold uppercase tracking-[0.14em] text-ink-400">
          Prediksi
        </p>
        <div className="flex">
          <div className="flex items-center justify-center pr-2">
            <p className="whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.14em] text-ink-400 [writing-mode:vertical-rl] [transform:rotate(180deg)]">
              Aktual
            </p>
          </div>
          <table className="border-separate border-spacing-1">
            <thead>
              <tr>
                <th />
                {data.labels.map((label) => (
                  <th
                    key={label}
                    className="max-w-[100px] truncate px-1.5 py-1 text-[9px] font-bold text-ink-500"
                    title={label}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.matrix.map((row, rowIndex) => {
                const rowTotal = row.reduce((sum, value) => sum + value, 0) || 1;
                return (
                  <tr key={data.labels[rowIndex]}>
                    <th
                      className="max-w-[100px] truncate px-1.5 text-right text-[9px] font-bold text-ink-500"
                      title={data.labels[rowIndex]}
                    >
                      {data.labels[rowIndex]}
                    </th>
                    {row.map((value, columnIndex) => {
                      const correct = rowIndex === columnIndex;
                      const intensity = value / max;
                      return (
                        <td key={columnIndex}>
                          <div
                            className="grid h-12 min-w-12 place-items-center rounded-md text-center transition"
                            style={{
                              backgroundColor: correct
                                ? `rgba(16, 185, 129, ${0.08 + intensity * 0.75})`
                                : value > 0
                                  ? `rgba(244, 63, 94, ${0.06 + intensity * 0.55})`
                                  : "#f8fafc",
                              color: intensity > 0.5 ? "#fff" : "#334155",
                            }}
                            title={`Aktual ${data.labels[rowIndex]} → prediksi ${data.labels[columnIndex]}: ${value}`}
                          >
                            <span className="text-[11px] font-extrabold leading-none">{value}</span>
                            <span className={`mt-0.5 text-[8px] ${intensity > 0.5 ? "text-white/80" : "text-ink-400"}`}>
                              {Math.round((value / rowTotal) * 100)}%
                            </span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[9px] text-ink-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-300" /> Prediksi benar
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-200" /> Prediksi salah
        </span>
        <span>Warna makin pekat = jumlah makin besar</span>
      </div>
    </div>
  );
}

function RegressionScatter({ model }: { model: ModelResult }) {
  const points = (model.predictions ?? []).filter(
    (point) => typeof point.actual === "number" && typeof point.predicted === "number",
  ) as { actual: number; predicted: number }[];

  if (points.length < 2) {
    return <p className="py-8 text-center text-xs text-ink-400">Grafik prediksi belum tersedia.</p>;
  }

  const values = points.flatMap((point) => [point.actual, point.predicted]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min) * 0.06 || 1;
  const domain: [number, number] = [min - pad, max + pad];

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ScatterChart margin={{ top: 8, right: 18, bottom: 18, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
        <XAxis
          type="number"
          dataKey="actual"
          name="Aktual"
          domain={domain}
          tick={{ fontSize: 9, fill: "#94a3b8" }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(value: number) => formatNumber(value, 2)}
        />
        <YAxis
          type="number"
          dataKey="predicted"
          name="Prediksi"
          domain={domain}
          tick={{ fontSize: 9, fill: "#94a3b8" }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(value: number) => formatNumber(value, 2)}
        />
        <Tooltip
          cursor={{ strokeDasharray: "3 3" }}
          contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 11 }}
          formatter={(value) => formatNumber(Number(value), 3)}
        />
        <ReferenceLine
          segment={[
            { x: min, y: min },
            { x: max, y: max },
          ]}
          stroke="#cbd5e1"
          strokeDasharray="5 5"
          ifOverflow="extendDomain"
        />
        <Scatter data={points} fill="#6366f1" fillOpacity={0.55} isAnimationActive={false} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

function MetricCard({
  label,
  value,
  hint,
  highlight = false,
}: {
  label: string;
  value: string;
  hint?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border px-4 py-3.5",
        highlight ? "border-brand-200 bg-brand-50/70" : "border-ink-200/80 bg-white",
      )}
    >
      <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink-400">{label}</p>
      <p className={cn("mt-1 text-xl font-extrabold tracking-tight", highlight ? "text-brand-700" : "text-ink-900")}>
        {value}
      </p>
      {hint && <p className="mt-0.5 text-[9px] text-ink-400">{hint}</p>}
    </div>
  );
}

function ProcessedDataTable({
  columns,
  rows,
}: {
  columns?: string[] | null;
  rows?: (number | null)[][] | null;
}) {
  const safeColumns = columns ?? [];
  const safeRows = rows ?? [];
  if (safeColumns.length === 0 || safeRows.length === 0) {
    return <p className="py-8 text-center text-xs text-ink-400">Data processed tidak tersedia.</p>;
  }

  return (
    <div className="max-h-[480px] overflow-auto">
      <table className="table-clean w-full whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-white">
          <tr>{safeColumns.map((column) => <th key={column}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {safeRows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {safeColumns.map((_, columnIndex) => {
                const value = row[columnIndex];
                return <td key={columnIndex}>{value === null || value === undefined ? "—" : formatNumber(value, 6)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ClusteringResults({
  report,
  onStep,
}: {
  report: TrainingReport;
  onStep: (step: number) => void;
}) {
  const selectOutputModel = useStudioStore((state) => state.selectOutputModel);
  const outputKey = report.outputKey ?? report.bestKey;
  const best = report.models.find((model) => model.key === report.bestKey && !model.error) ?? report.models.find((model) => !model.error) ?? report.models[0];
  const selected = report.models.find((model) => model.key === outputKey && !model.error) ?? best;
  const ranked = [...report.models]
    .filter((model) => !model.error)
    .sort((a, b) => (scoreOf(b, "clustering") ?? Number.NEGATIVE_INFINITY) - (scoreOf(a, "clustering") ?? Number.NEGATIVE_INFINITY));
  const clusterSizes = Object.entries(selected?.metrics.clusterSizes ?? {}).sort((a, b) => b[1] - a[1]);
  const warnings = [...report.warnings, ...report.preprocessing.notes];

  if (!best || !selected) {
    return <p className="surface p-8 text-center text-sm text-ink-500">Tidak ada model clustering yang berhasil.</p>;
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow"><Trophy className="h-3 w-3" /> Clustering</span>
          <h1 className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-ink-900 sm:text-[34px]">Kelompok data terbentuk.</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-500">
            {report.datasetInfo.rows} baris · {report.features.length} fitur · Model terbaik {best.name} · Output {selected.name}. Clustering tidak memiliki target eksternal; periksa kualitas + domain.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => onStep(2)}><ArrowLeft className="h-4 w-4" /> Ubah konfigurasi</Button>
          <Button onClick={() => onStep(5)}>Coba data baru <ArrowRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-[11px] text-ink-600">
        <strong>Pilih model output:</strong> klik salah satu model di “Semua model” atau detail di bawah. Ekspor + PDF + model + assignment + prediksi memakai <strong>{selected.name}</strong>; <strong>{best.name}</strong> tetap model terbaik otomatis.
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Model output" value={selected.name} highlight />
        <MetricCard label="Jumlah cluster" value={String(selected.metrics.nClusters ?? clusterSizes.filter(([label]) => label !== "-1").length ?? "—")} />
        <MetricCard label="Silhouette" value={formatNumber(selected.metrics.silhouette ?? null, 4)} hint="Lebih tinggi lebih baik" highlight />
        <MetricCard label="Davies-Bouldin" value={formatNumber(selected.metrics.daviesBouldin ?? null, 4)} hint="Lebih rendah lebih baik" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Calinski-Harabasz" value={formatNumber(selected.metrics.calinskiHarabasz ?? null, 4)} />
        <MetricCard label="Noise points" value={String(selected.metrics.noisePoints ?? 0)} />
        <MetricCard label="Inertia" value={formatNumber(selected.metrics.inertia ?? null, 4)} />
        <MetricCard label="Waktu" value={formatDuration(selected.trainSeconds)} />
      </div>

      <ChartCard title="Perbandingan clustering" subtitle="Silhouette lebih tinggi lebih baik; jika tidak tersedia, fallback Davies-Bouldin dibalik.">
        <ModelComparisonChart models={report.models} task="clustering" useCv={false} />
      </ChartCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Ukuran cluster" subtitle="Cluster -1 berarti noise/outlier pada model density clustering.">
          {clusterSizes.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-400">Tidak ada cluster.</p>
          ) : (
            <div className="space-y-2">
              {clusterSizes.map(([cluster, count]) => (
                <div key={cluster} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 text-[11px] font-bold">{cluster === "-1" ? "Noise (-1)" : `Cluster ${cluster}`}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(2, (count / report.datasetInfo.rows) * 100)}%` }} /></div>
                  <span className="w-12 text-right text-[10px] font-bold">{count}</span>
                </div>
              ))}
            </div>
          )}
        </ChartCard>

        <ChartCard title="Semua model" subtitle="Model gagal ditandai error dan tidak dipilih.">
          <div className="max-h-[320px] overflow-auto">
            <table className="w-full text-left text-[10px]">
              <thead><tr><th className="p-2">Model</th><th className="p-2">Cluster</th><th className="p-2">Silhouette</th><th className="p-2">DB</th><th className="p-2">Noise</th></tr></thead>
              <tbody>
                {[...report.models].map((model) => (
                  <tr
                    key={model.key}
                    className={model.error ? "border-t border-ink-100" : "cursor-pointer border-t border-ink-100 hover:bg-ink-50"}
                    onClick={() => !model.error && void selectOutputModel(model.key)}
                  >
                    <td className="p-2 font-bold">{model.name}{model.key === outputKey ? " · OUTPUT" : ""}{model.key === report.bestKey ? " · BEST" : ""}</td>
                    {model.error ? <td colSpan={4} className="p-2 text-rose-600">{model.error}</td> : <>
                      <td className="p-2">{model.metrics.nClusters ?? "—"}</td>
                      <td className="p-2">{formatNumber(model.metrics.silhouette ?? null, 3)}</td>
                      <td className="p-2">{formatNumber(model.metrics.daviesBouldin ?? null, 3)}</td>
                      <td className="p-2">{model.metrics.noisePoints ?? 0}</td>
                    </>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      </div>

      <ChartCard title={`Data diproses lengkap · ${selected.name}`} subtitle={`${(selected.processedRows ?? []).length} baris · ${(selected.processedColumns ?? []).length} fitur processed + cluster output tersedia untuk ekspor.`}>
        <ProcessedDataTable columns={selected.processedColumns} rows={selected.processedRows} />
      </ChartCard>

      {warnings.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[11px] leading-relaxed text-amber-800">
          <p className="font-extrabold">Catatan</p>
          <ul className="mt-2 list-disc space-y-1 pl-4">{warnings.slice(0, 8).map((warning) => <li key={warning}>{warning}</li>)}</ul>
        </div>
      )}

      {ranked.length > 0 && <p className="text-[10px] text-ink-400">Ranking berdasarkan intrinsic metric; intrinsic metric tidak menjamin cluster benar secara domain.</p>}
    </div>
  );
}

export function ResultsStep() {
  const dataset = useStudioStore((state) => state.dataset);
  const report = useStudioStore((state) => state.report);
  const setStep = useStudioStore((state) => state.setStep);
  const [chartMode, setChartMode] = useState<"test" | "cv">("test");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  if (!report) {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <BarChart3 className="h-5 w-5" />
        </span>
        <h2 className="mt-4 text-lg font-extrabold text-ink-900">Belum ada hasil pelatihan</h2>
        <p className="mt-1.5 text-sm text-ink-500">
          Latih model terlebih dahulu untuk melihat evaluasi dan perbandingannya.
        </p>
        <Button className="mt-5" onClick={() => setStep(2)}>
          <ArrowLeft className="h-4 w-4" /> Atur konfigurasi
        </Button>
      </div>
    );
  }

  if (report.task === "clustering") {
    return <ClusteringResults report={report} onStep={setStep} />;
  }

  const task = report.task;
  const selectOutputModel = useStudioStore((state) => state.selectOutputModel);
  const outputKey = report.outputKey ?? report.bestKey;
  const best = report.models.find((model) => model.key === report.bestKey) ?? report.models[0];
  const selected = report.models.find((model) => model.key === (selectedKey ?? outputKey)) ?? report.models.find((model) => model.key === outputKey) ?? best;
  const primaryLabel = task === "classification" ? "F1-score" : "R²";
  const primaryValue = formatMetric(scoreOf(best, task), task);
  const classes = report.datasetInfo.classes ?? [];
  const datasetName = dataset?.fileName ?? "Dataset";
  const allPredictions = selected.predictions ?? [];
  const hyperparameters = selected.hyperparameters ?? {};

  async function chooseModel(key: string) {
    setSelectedKey(key);
    await selectOutputModel(key);
  }
  const warnings = [...report.warnings, ...report.preprocessing.notes];

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">
            <Trophy className="h-3 w-3" />
            Hasil pelatihan
          </span>
          <h1 className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-ink-900 sm:text-[34px]">
            Model terbaik sudah dipilih.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-500">
            {datasetName} · target <strong className="font-semibold text-ink-700">{report.target}</strong> ·{" "}
            {report.datasetInfo.rows.toLocaleString("id-ID")} baris · {report.features.length} fitur
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setStep(2)}>
            <Wand2 className="h-4 w-4" />
            Ubah konfigurasi
          </Button>
          <Button onClick={() => setStep(5)}>
            <Target className="h-4 w-4" />
            Prediksi manual
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink-950 via-ink-900 to-brand-950 p-6 text-white shadow-lift sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-amber-400/15 blur-[80px]" />
        <div className="pointer-events-none absolute inset-0 bg-grid-faint bg-[size:36px_36px] opacity-[0.07]" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/10 text-amber-300 ring-1 ring-white/15 backdrop-blur">
              <Trophy className="h-6 w-6" />
            </span>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.14em] text-amber-300 ring-1 ring-amber-400/20">
                <Award className="h-3 w-3" /> Model terbaik
              </span>
              <p className="mt-1.5 text-2xl font-extrabold tracking-tight">{best.name}</p>
              <p className="mt-0.5 text-[10px] text-white/45">
                {best.algorithmFamily} · dilatih {best.trainSeconds.toFixed(1)} detik · model{" "}
                {report.modelSizeKb ? `${formatNumber(report.modelSizeKb, 1)} KB` : "final"}
              </p>
            </div>
          </div>
          <div className="flex items-end gap-8">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/40">
                {primaryLabel} · data uji
              </p>
              <p className="mt-1 text-4xl font-extrabold leading-none tracking-tight">{primaryValue}</p>
            </div>
            <div className="border-l border-white/10 pl-6">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/40">Cross-val</p>
              <p className="mt-1 text-2xl font-extrabold leading-none">
                {formatMetric(best.metrics.cvScore, task)}
              </p>
              <p className="mt-1.5 text-[9px] text-white/35">
                {report.datasetInfo.testRows} baris uji
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-[11px] leading-relaxed text-ink-600">
        <strong>Pilih model output:</strong> klik baris model di Leaderboard. Output aktif: <strong>{selected.name}</strong>;
        model terbaik otomatis: <strong>{best.name}</strong>. Ekspor + PDF + model + data + prediksi memakai output aktif.
      </div>

      {selected.metrics.metricReason && (
        <p className="rounded-xl border border-ink-200/70 bg-white/60 px-4 py-2.5 text-[11px] leading-relaxed text-ink-500">
          {selected.metrics.metricReason}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {task === "classification" ? (
          <>
            <MetricCard label="Accuracy" value={formatPercent(best.metrics.accuracy)} highlight />
            <MetricCard label="Precision (weighted)" value={formatPercent(best.metrics.precision)} />
            <MetricCard label="Recall (weighted)" value={formatPercent(best.metrics.recall)} />
            <MetricCard
              label="ROC-AUC"
              value={best.metrics.rocAuc !== null && best.metrics.rocAuc !== undefined ? formatNumber(best.metrics.rocAuc, 4) : "—"}
              hint={classes.length === 2 ? "Biner" : "Multiclass weighted"}
            />
          </>
        ) : (
          <>
            <MetricCard label="R²" value={formatNumber(best.metrics.r2, 4)} highlight />
            <MetricCard label="RMSE" value={formatNumber(best.metrics.rmse, 4)} hint="Semakin kecil makin baik" />
            <MetricCard label="MAE" value={formatNumber(best.metrics.mae, 4)} hint="Semakin kecil makin baik" />
            <MetricCard
              label="MAPE"
              value={best.metrics.mape !== null && best.metrics.mape !== undefined ? formatPercent(best.metrics.mape) : "—"}
              hint="Rata-rata error relatif"
            />
          </>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Skor train" value={formatMetric(best.metrics.trainScore ?? null, task)} hint="Sebelum menyimpulkan kualitas" />
        <MetricCard label="Baseline" value={formatMetric(best.metrics.baselineScore ?? null, task)} hint="Pembanding paling sederhana" />
        <MetricCard
          label="Overfit gap"
          value={formatMetric(best.metrics.overfitGap ?? null, task)}
          hint={best.metrics.isOverfit ? "Gap besar; sederhanakan/regularisasi" : "Semakin kecil semakin baik"}
          highlight={best.metrics.isOverfit}
        />
        <MetricCard label="Stabilitas CV" value={formatMetric(best.metrics.stability ?? null, task)} hint="CV − data uji" />
        {task === "classification" ? (
          <>
            <MetricCard label="PR-AUC" value={best.metrics.prAuc !== null && best.metrics.prAuc !== undefined ? formatNumber(best.metrics.prAuc, 4) : "—"} hint="Biner; baik saat imbalance" />
            <MetricCard label="Brier score" value={best.metrics.brierScore !== null && best.metrics.brierScore !== undefined ? formatNumber(best.metrics.brierScore, 4) : "—"} hint="Kalibrasi; kecil lebih baik" />
            <MetricCard label="CV ± std" value={`${formatMetric(best.metrics.cvScore, task)} ± ${formatNumber(best.metrics.cvStd, 4)}`} hint="Mean ± simpangan CV" />
            <MetricCard label="Class imbalance" value={best.metrics.classImbalance !== null && best.metrics.classImbalance !== undefined ? `${formatNumber(best.metrics.classImbalance, 1)}:1` : "—"} hint="Rasio kelas terbesar/terkecil" />
          </>
        ) : (
          <MetricCard label="CV ± std" value={`${formatMetric(best.metrics.cvScore, task)} ± ${formatNumber(best.metrics.cvStd, 4)}`} hint="Mean ± simpangan CV" />
        )}
      </div>

      {best.metrics.overfitWarning && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] text-amber-800">
          {best.metrics.overfitWarning}
        </div>
      )}

      {(best.metrics.classMetrics?.length ?? 0) > 0 && (
        <section className="surface p-4">
          <p className="text-sm font-extrabold text-ink-900">Metrik per kelas</p>
          <div className="mt-3 overflow-x-auto">
            <table className="table-clean w-full">
              <thead><tr><th>Kelas</th><th>Precision</th><th>Recall</th><th>F1</th><th>Support</th></tr></thead>
              <tbody>
                {best.metrics.classMetrics!.map((item) => (
                  <tr key={item.label}>
                    <td className="font-semibold">{item.label}</td>
                    <td>{formatPercent(item.precision)}</td>
                    <td>{formatPercent(item.recall)}</td>
                    <td>{formatPercent(item.f1)}</td>
                    <td>{item.support}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.15fr_1fr]">
        <ChartCard
          title="Perbandingan model"
          subtitle={
            chartMode === "test"
              ? `Skor ${primaryLabel} pada data uji`
              : "Skor cross-validation (rata-rata lipatan)"
          }
          right={
            <div className="flex rounded-lg border border-ink-200 bg-ink-50 p-0.5">
              {[
                ["test", "Data uji"],
                ["cv", "Cross-val"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setChartMode(key as "test" | "cv")}
                  className={cn(
                    "h-7 rounded-md px-2.5 text-[10px] font-bold transition",
                    chartMode === key ? "bg-white text-brand-700 shadow-sm" : "text-ink-500",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          }
        >
          <ModelComparisonChart models={report.models} task={task} useCv={chartMode === "cv"} />
        </ChartCard>

        <ChartCard
          title="Leaderboard lengkap"
          subtitle={`${report.models.filter((model) => !model.error).length} model berhasil · ${report.datasetInfo.testRows} baris uji`}
        >
          <div className="-mx-1 overflow-x-auto">
            <table className="table-clean w-full">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Model</th>
                  <th>{task === "classification" ? "F1" : "R²"}</th>
                  <th className="hidden sm:table-cell">{task === "classification" ? "Acc." : "RMSE"}</th>
                  <th className="hidden sm:table-cell">CV</th>
                  <th className="hidden md:table-cell">Waktu</th>
                </tr>
              </thead>
              <tbody>
                {[...report.models]
                  .sort((a, b) => (scoreOf(b, task) ?? -Infinity) - (scoreOf(a, task) ?? -Infinity))
                  .map((model, index) => {
                    const score = scoreOf(model, task);
                    return (
                      <tr
                        key={model.key}
                        onClick={() => !model.error && void chooseModel(model.key)}
                        className={cn(
                          "transition",
                          !model.error && "cursor-pointer hover:bg-ink-50/70",
                          model.key === report.bestKey && "bg-brand-50/50",
                          selected.key === model.key && "bg-brand-50/80",
                        )}
                      >
                        <td className="font-mono text-[10px] text-ink-300">{index + 1}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: model.color }} />
                            <span className="max-w-[148px] truncate font-semibold text-ink-800">
                              {model.name}
                            </span>
                            {model.key === report.bestKey && (
                              <span className="rounded bg-amber-100 px-1 py-0.5 text-[8px] font-extrabold text-amber-700">
                                BEST
                              </span>
                            )}
                            {model.key === outputKey && (
                              <span className="rounded bg-brand-100 px-1 py-0.5 text-[8px] font-extrabold text-brand-700">
                                OUTPUT
                              </span>
                            )}
                          </div>
                          {model.error && (
                            <p className="mt-0.5 max-w-[200px] truncate text-[9px] text-rose-500">
                              {model.error}
                            </p>
                          )}
                        </td>
                        <td>
                          {model.error ? (
                            <span className="text-[10px] text-ink-300">—</span>
                          ) : (
                            <span className="font-bold text-ink-900">{formatMetric(score, task)}</span>
                          )}
                        </td>
                        <td className="hidden sm:table-cell">
                          {model.error
                            ? "—"
                            : task === "classification"
                              ? formatPercent(model.metrics.accuracy)
                              : formatNumber(model.metrics.rmse, 3)}
                        </td>
                        <td className="hidden text-[11px] sm:table-cell">{formatMetric(model.metrics.cvScore, task)}</td>
                        <td className="hidden text-[10px] text-ink-400 md:table-cell">{model.trainSeconds.toFixed(1)} dtk</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[9px] text-ink-400">
            <Info className="h-3 w-3" /> Klik baris untuk melihat detail model tersebut di bawah.
          </p>
        </ChartCard>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-xl border border-ink-200/70 bg-white/60 px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: selected.color }} />
          <p className="text-[11px] font-bold text-ink-800">Detail: {selected.name}</p>
          {selected.key === report.bestKey && <Badge variant="warning">Model terbaik</Badge>}
          {selected.key === outputKey && <Badge variant="success">Model output</Badge>}
        </div>
        {selected.key !== outputKey && (
          <button
            type="button"
            onClick={() => void chooseModel(outputKey)}
            className="text-[10px] font-bold text-brand-700 hover:underline"
          >
            Kembali ke model output
          </button>
        )}
      </div>

      {selected.error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
          Model ini gagal dilatih: {selected.error}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {task === "classification" ? (
            <ChartCard
              title="Confusion matrix"
              subtitle="Jumlah prediksi aktual vs prediksi model"
            >
              <ConfusionMatrix model={selected} />
            </ChartCard>
          ) : (
            <ChartCard
              title="Prediksi vs aktual"
              subtitle="Semakin dekat ke garis diagonal, semakin akurat"
            >
              <RegressionScatter model={selected} />
              <div className="mt-2 flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2">
                <span className="text-[9px] text-ink-500">Garis putus-putus = prediksi sempurna</span>
                <span className="text-[10px] font-bold text-ink-800">
                  R² {formatNumber(selected.metrics.r2, 4)}
                </span>
              </div>
            </ChartCard>
          )}

          <ChartCard
            title="Fitur paling berpengaruh"
            subtitle={`Kontribusi relatif terhadap prediksi ${selected.name}`}
          >
            <FeatureImportanceChart items={selected.featureImportance ?? []} />
          </ChartCard>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <ChartCard
          title="Hasil prediksi lengkap pada data uji"
          subtitle={`${allPredictions.length} baris output · nilai aktual, prediksi, keyakinan/selisih · output ${selected.name}`}
        >
          <div className="overflow-x-auto">
            <table className="table-clean w-full [&_td]:px-2 [&_th]:px-2 sm:[&_td]:px-3 sm:[&_th]:px-3">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Aktual</th>
                  <th>Prediksi</th>
                  <th>Status</th>
                  <th className="hidden sm:table-cell">{task === "classification" ? "Keyakinan" : "Selisih"}</th>
                </tr>
              </thead>
              <tbody>
                {allPredictions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[11px] text-ink-400">
                      Hasil prediksi tidak tersedia.
                    </td>
                  </tr>
                )}
                {allPredictions.map((point, index) => {
                  const correct = String(point.actual) === String(point.predicted);
                  return (
                    <tr key={index}>
                      <td className="font-mono text-[10px] text-ink-300">{index + 1}</td>
                      <td className="font-semibold text-ink-800">{String(point.actual)}</td>
                      <td className="font-semibold text-ink-800">{String(point.predicted)}</td>
                      <td>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold",
                            correct ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600",
                          )}
                        >
                          {correct ? <Check className="h-2.5 w-2.5" /> : <X className="h-2.5 w-2.5" />}
                          {correct ? "Tepat" : "Meleset"}
                        </span>
                      </td>
                      <td className="hidden text-[10px] sm:table-cell">
                        {task === "classification"
                          ? point.probability !== null && point.probability !== undefined
                            ? formatPercent(point.probability)
                            : "—"
                          : formatNumber(Number(point.predicted) - Number(point.actual), 4)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </ChartCard>

        <ChartCard
          title={`Data diproses lengkap · ${selected.name}`}
          subtitle={`${(selected.processedRows ?? []).length} baris · ${(selected.processedColumns ?? []).length} kolom processed + output; unduh versi CSV lengkap di ekspor`}
          className="xl:col-span-2"
        >
          <ProcessedDataTable columns={selected.processedColumns} rows={selected.processedRows} />
        </ChartCard>

        <ChartCard
          title="Preprocessing & data"
          subtitle="Ringkasan perlakuan otomatis sebelum model dilatih"
        >
          <div className="grid grid-cols-2 gap-2">
            <MetricCard label="Fitur dipakai" value={String(report.features.length)} />
            <MetricCard label="Fitur setelah encoding" value={String(report.preprocessing.encodedFeatures)} />
            <MetricCard label="Nilai kosong diisi" value={report.preprocessing.missingFilled.toLocaleString("id-ID")} />
            <MetricCard label="Durasi total" value={formatDuration(report.durationSeconds)} />
          </div>
          <div className="mt-3 space-y-2">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wide text-ink-400">Numerik</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {report.preprocessing.numeric.length ? (
                  report.preprocessing.numeric.map((feature) => (
                    <span key={feature} className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[9px] font-semibold text-sky-700">
                      {feature}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] text-ink-400">Tidak ada</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wide text-ink-400">Kategorikal</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {report.preprocessing.categorical.length ? (
                  report.preprocessing.categorical.map((feature) => (
                    <span key={feature} className="rounded-md bg-violet-50 px-1.5 py-0.5 text-[9px] font-semibold text-violet-700">
                      {feature}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] text-ink-400">Tidak ada</span>
                )}
              </div>
            </div>
            {task === "classification" && report.datasetInfo.classDistribution && (
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wide text-ink-400">Distribusi kelas</p>
                <div className="mt-1.5 space-y-1.5">
                  {report.datasetInfo.classDistribution.slice(0, 5).map((item) => {
                    const total = report.datasetInfo.rows || 1;
                    return (
                      <div key={item.label} className="flex items-center gap-2">
                        <span className="w-20 truncate text-[9px] font-semibold text-ink-600" title={item.label}>
                          {item.label}
                        </span>
                        <Progress value={(item.count / total) * 100} className="h-1.5 flex-1" />
                        <span className="w-12 text-right text-[9px] text-ink-400">{item.count} baris</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </ChartCard>
      </div>

      <section className="surface p-5">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-ink-100 text-ink-600">
            <ListChecks className="h-3.5 w-3.5" />
          </span>
          <h2 className="text-sm font-extrabold text-ink-900">
            Hyperparameter · {selected.name}
          </h2>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.keys(hyperparameters).length === 0 && (
            <p className="text-[11px] text-ink-400">Menggunakan parameter bawaan yang aman.</p>
          )}
          {Object.entries(hyperparameters).map(([key, value]) => (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-ink-50/60 px-2.5 py-1.5 font-mono text-[9.5px] text-ink-600"
            >
              <span className="font-sans font-bold text-ink-800">{key}</span>
              <span className="text-ink-300">=</span>
              <span className="max-w-[160px] truncate" title={JSON.stringify(value)}>
                {typeof value === "boolean" ? String(value) : typeof value === "string" ? value : JSON.stringify(value)}
              </span>
            </span>
          ))}
        </div>
      </section>

      {warnings.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-5">
          <div className="flex items-center gap-2">
            <CircleAlert className="h-4 w-4 text-amber-600" />
            <h2 className="text-xs font-extrabold text-amber-900">Catatan & peringatan</h2>
          </div>
          <ul className="mt-2 space-y-1">
            {warnings.slice(0, 8).map((warning) => (
              <li key={warning} className="text-[10.5px] leading-relaxed text-amber-800">
                · {warning}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-ink-200/70 bg-white/60 px-4 py-3 sm:flex-row">
        <button
          type="button"
          onClick={() => setStep(3)}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-500 hover:text-ink-900"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Kembali ke training
        </button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setStep(6)}>
            <Download className="h-3.5 w-3.5" /> Ekspor hasil
          </Button>
          <Button size="sm" onClick={() => setStep(5)}>
            Coba prediksi <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
