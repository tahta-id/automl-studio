"use client";

import { useMemo, useState } from "react";
import JSZip from "jszip";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Boxes,
  Check,
  CheckCircle2,
  ChevronRight,
  Code2,
  Database,
  Download,
  FileArchive,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  FileText,
  FolderTree,
  Info,
  Loader2,
  Lock,
  Package,
  Sparkles,
  Table2,
  Terminal,
  TriangleAlert,
  Trophy,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buildCsv, cn, downloadBase64, downloadBlob, downloadText, formatDuration, formatNumber, formatPercent } from "@/lib/utils";
import { buildProjectFiles, projectBaseName, type ProjectFilesInput } from "@/lib/generate-code";
import { generatePdfReport } from "@/lib/generate-pdf";
import { getMLClient } from "@/lib/ml-client";
import { useStudioStore } from "@/lib/store";

type BusyKey = "code" | "pdf" | "model" | "predictions" | "processed" | "bundle" | null;

interface ExportCard {
  key: Exclude<BusyKey, null>;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  tag: string;
  accent: string;
  iconColor: string;
  action: string;
}

const EXPORT_CARDS: ExportCard[] = [
  {
    key: "code",
    icon: Code2,
    title: "Paket kode Python",
    description:
      "Script pelatihan & prediksi siap jalan, requirements, dataset, contoh input, tabel perbandingan, model card, manifest.",
    tag: "ZIP · 11 file",
    accent: "border-emerald-200 bg-emerald-50/60",
    iconColor: "bg-emerald-100 text-emerald-700",
    action: "Unduh ZIP",
  },
  {
    key: "pdf",
    icon: FileText,
    title: "Laporan PDF",
    description:
      "Laporan multi-halaman berisi cover, ringkasan dataset, leaderboard, feature importance, evaluasi, dan metodologi.",
    tag: "PDF · multi-halaman",
    accent: "border-rose-200 bg-rose-50/60",
    iconColor: "bg-rose-100 text-rose-700",
    action: "Unduh PDF",
  },
  {
    key: "model",
    icon: Boxes,
    title: "Model terlatih",
    description:
      "Pipeline lengkap (preprocessing + model) dalam satu file .joblib untuk prediksi lanjutan.",
    tag: ".joblib",
    accent: "border-violet-200 bg-violet-50/60",
    iconColor: "bg-violet-100 text-violet-700",
    action: "Unduh model",
  },
  {
    key: "predictions",
    icon: Table2,
    title: "Prediksi data uji",
    description:
      "CSV berisi nilai aktual, hasil prediksi, dan keyakinan model (atau selisih untuk regresi).",
    tag: "CSV",
    accent: "border-sky-200 bg-sky-50/60",
    iconColor: "bg-sky-100 text-sky-700",
    action: "Unduh CSV",
  },
  {
    key: "processed",
    icon: Database,
    title: "Dataset diproses lengkap",
    description:
      "Raw test + actual + prediction + keyakinan/selisih + semua kolom hasil preprocessing numeric/scaling + one-hot; output mengikuti model terpilih.",
    tag: "CSV",
    accent: "border-violet-200 bg-violet-50/60",
    iconColor: "bg-violet-100 text-violet-700",
    action: "Unduh data",
  },
];

function buildHistoryCsv(history: { createdAt: string; values: Record<string, string>; result: { value: string | number; confidence?: number | null } }[]): string {
  const rows = history.map((record) => [
    new Date(record.createdAt).toISOString(),
    record.result.value,
    record.result.confidence != null ? record.result.confidence : "",
    Object.entries(record.values)
      .map(([feature, value]) => `${feature}=${value}`)
      .join(" | "),
  ]);
  return buildCsv(["waktu", "prediksi", "keyakinan", "input"], rows);
}

function ClusteringExportStep() {
  const dataset = useStudioStore((state) => state.dataset);
  const config = useStudioStore((state) => state.config);
  const report = useStudioStore((state) => state.report);
  const history = useStudioStore((state) => state.history);
  const prediction = useStudioStore((state) => state.prediction);
  const manualValues = useStudioStore((state) => state.manualValues);
  const setStep = useStudioStore((state) => state.setStep);
  const [busy, setBusy] = useState<BusyKey>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<string | null>(null);

  const input = useMemo(() => {
    if (!dataset || !report || report.task !== "clustering") return null;
    return { dataset, config, report, history, prediction, manualValues };
  }, [dataset, report, config, history, prediction, manualValues]);

  if (!input || !report || !dataset) {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <h2 className="mt-4 text-lg font-extrabold text-ink-900">Belum ada hasil clustering</h2>
        <p className="mt-1.5 text-sm text-ink-500">Latih clustering, lalu ekspor hasilnya.</p>
        <Button className="mt-5" onClick={() => setStep(2)}>Atur clustering <ArrowRight className="h-4 w-4" /></Button>
      </div>
    );
  }

  const clusteringInput = input;
  const baseName = projectBaseName(clusteringInput);
  const best = report.models.find((model) => model.key === report.bestKey && !model.error) ?? report.models[0];

  async function run(key: Exclude<BusyKey, null>, action: () => Promise<string>) {
    setBusy(key); setError(null);
    try { const message = await action(); setLastExport(message); toast.success(message); }
    catch (caught) { const message = caught instanceof Error ? caught.message : "Ekspor gagal. Coba lagi."; setError(message); toast.error("Ekspor gagal", { description: message }); }
    finally { setBusy(null); }
  }

  async function makeZip(extraFull = false) {
    const zip = new JSZip();
    const files = buildProjectFiles(clusteringInput);
    files.forEach((file) => zip.file(file.name, file.content));
    try { zip.file("data_diproses.csv", await getMLClient().exportProcessedCsv()); } catch { /* reproducible package remains */ }
    if (extraFull) {
      const pdf = generatePdfReport(clusteringInput);
      zip.file("laporan_model.pdf", pdf.blob);
      zip.file("riwayat_prediksi.csv", buildHistoryCsv(history));
      const [modelResult, predictionsResult, processedResult] = await Promise.allSettled([getMLClient().exportModelBase64(), getMLClient().exportPredictionsCsv(), getMLClient().exportProcessedCsv()]);
      if (modelResult.status === "fulfilled") zip.file("model.joblib", modelResult.value, { base64: true });
      if (predictionsResult.status === "fulfilled") zip.file("clustering_assignments.csv", predictionsResult.value);
      if (processedResult.status === "fulfilled") zip.file("data_diproses.csv", processedResult.value);
    }
    const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
    downloadBlob(blob, `${baseName}${extraFull ? "-lengkap" : "-python"}.zip`);
  }

  async function downloadPdf() {
    const pdf = generatePdfReport(clusteringInput);
    downloadBlob(pdf.blob, pdf.filename.replace(/^automl-/, `${baseName}-`));
    return `Laporan clustering (${pdf.pageCount} halaman) berhasil diunduh`;
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div>
        <span className="eyebrow"><Package className="h-3 w-3" /> Ekspor clustering</span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Bawa pulang clustering.</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-500">Model + assignment + metrics + kode reproducible + PDF + paket lengkap.</p>
      </div>
      {best && <Badge variant="warning"><Trophy className="h-3 w-3" /> {best.name}</Badge>}
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
      {lastExport && <p className="text-xs text-emerald-700">{lastExport}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-ink-200 bg-white p-5"><h2 className="font-extrabold">Kode Python clustering</h2><p className="mt-2 text-xs text-ink-500">train_clustering.py + predict_clustering.py + requirements + dataset + contoh + metrics + model card + manifest.</p><Button className="mt-4" disabled={busy !== null} onClick={() => void run("code", async () => { await makeZip(false); return "Paket kode clustering berhasil diunduh"; })}>Unduh ZIP</Button></article>
        <article className="rounded-2xl border border-ink-200 bg-white p-5"><h2 className="font-extrabold">Laporan PDF</h2><p className="mt-2 text-xs text-ink-500">Clustering landscape + model terbaik + cluster sizes + metric + methodology + warnings.</p><Button className="mt-4" disabled={busy !== null} onClick={() => void run("pdf", downloadPdf)}>Unduh PDF</Button></article>
        <article className="rounded-2xl border border-ink-200 bg-white p-5"><h2 className="font-extrabold">Model terlatih</h2><p className="mt-2 text-xs text-ink-500">Pipeline preprocessing + clustering model dalam model.joblib. Only load trusted.</p><Button className="mt-4" disabled={busy !== null} onClick={() => void run("model", async () => { const encoded = await getMLClient().exportModelBase64(); downloadBase64(encoded, "model.joblib"); return "Model clustering berhasil diunduh"; })}>Unduh model</Button></article>
        <article className="rounded-2xl border border-ink-200 bg-white p-5"><h2 className="font-extrabold">Clustering assignments CSV</h2><p className="mt-2 text-xs text-ink-500">Fitur + cluster assignment untuk semua baris; noise -1 jika didukung.</p><Button className="mt-4" disabled={busy !== null} onClick={() => void run("predictions", async () => { const csv = await getMLClient().exportPredictionsCsv(); downloadText(csv, `${baseName}-clustering-assignments.csv`, "text/csv;charset=utf-8"); return "Clustering assignments berhasil diunduh"; })}>Unduh CSV</Button></article>
        <article className="rounded-2xl border border-ink-200 bg-white p-5"><h2 className="font-extrabold">Dataset diproses lengkap</h2><p className="mt-2 text-xs text-ink-500">Raw + processed + cluster output untuk semua baris; output mengikuti model terpilih.</p><Button className="mt-4" disabled={busy !== null} onClick={() => void run("processed", async () => { const csv = await getMLClient().exportProcessedCsv(); downloadText(csv, `${baseName}-data-diproses-lengkap.csv`, "text/csv;charset=utf-8"); return "Data diproses + clustering output berhasil diunduh"; })}>Unduh data</Button></article>
      </div>
      <Button size="lg" disabled={busy !== null} onClick={() => void run("bundle", async () => { await makeZip(true); return "Paket lengkap clustering berhasil diunduh"; })}><FileArchive className="h-4 w-4" /> Unduh paket lengkap</Button>
      <Button variant="outline" onClick={() => setStep(5)}><ArrowLeft className="h-4 w-4" /> Prediksi</Button>
    </div>
  );
}

export function ExportStep() {
  const dataset = useStudioStore((state) => state.dataset);
  const config = useStudioStore((state) => state.config);
  const report = useStudioStore((state) => state.report);
  const history = useStudioStore((state) => state.history);
  const prediction = useStudioStore((state) => state.prediction);
  const manualValues = useStudioStore((state) => state.manualValues);
  const engineStatus = useStudioStore((state) => state.engineStatus);
  const setStep = useStudioStore((state) => state.setStep);
  const [busy, setBusy] = useState<BusyKey>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<string | null>(null);

  const input: ProjectFilesInput | null = useMemo(() => {
    if (!dataset || !report) return null;
    return {
      dataset,
      config,
      report,
      history,
      manualValues,
    };
  }, [dataset, report, config, history, manualValues]);

  const baseName = input ? projectBaseName(input) : "automl-hasil";
  const outputKey = report?.outputKey ?? report?.bestKey;
  const best = report?.models.find((model) => model.key === outputKey) ?? report?.models[0];
  const successful = report?.models.filter((model) => !model.error).length ?? 0;

  if (report?.task === "clustering") {
    return <ClusteringExportStep />;
  }

  if (!report || !dataset || !input) {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <Download className="h-5 w-5" />
        </span>
        <h2 className="mt-4 text-lg font-extrabold text-ink-900">Belum ada hasil untuk diekspor</h2>
        <p className="mt-1.5 text-sm text-ink-500">
          Latih model terlebih dahulu, lalu kembali ke halaman ini untuk mengunduh kode, laporan,
          dan prediksi.
        </p>
        <Button className="mt-5" onClick={() => setStep(2)}>
          Atur & latih model <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  async function run(key: Exclude<BusyKey, null>, action: () => Promise<string>) {
    setBusy(key);
    setError(null);
    try {
      const message = await action();
      setLastExport(message);
      toast.success(message);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Ekspor gagal. Coba lagi.";
      setError(message);
      toast.error("Ekspor gagal", { description: message });
    } finally {
      setBusy(null);
    }
  }

  function projectInput(): ProjectFilesInput {
    return input as ProjectFilesInput;
  }

  async function downloadCodeZip(files = buildProjectFiles(projectInput())) {
    const zip = new JSZip();
    files.forEach((file) => zip.file(file.name, file.content));
    // Also include actual session output for this dataset + selected output model.
    try {
      const processedCsv = await getMLClient().exportProcessedCsv();
      zip.file("data_diproses.csv", processedCsv);
    } catch {
      /* generated reproducible project remains available if live session export fails */
    }
    const blob = await zip.generateAsync({
      type: "blob",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    });
    downloadBlob(blob, `${baseName}-python.zip`);
    return "Paket kode Python + data diproses berhasil diunduh";
  }

  function downloadPdfFile() {
    if (!dataset || !report) {
      throw new Error("Data sesi belum lengkap untuk membuat laporan PDF.");
    }
    const result = generatePdfReport({
      dataset,
      config,
      report,
      history,
      prediction,
      manualValues,
    });
    downloadBlob(result.blob, result.filename);
    return `Laporan PDF (${result.pageCount} halaman) berhasil diunduh`;
  }

  const fullFileTree = [
    "train_model.py",
    "predict_model.py",
    "requirements.txt",
    "README.md",
    "dataset.csv",
    "contoh_input.json",
    "model_comparison.csv",
    "feature_importance.csv",
    "hasil_analisis.json",
    "model_card.md",
    "model_manifest.json",
    "laporan_model.pdf",
    "prediksi_data_uji.csv",
    "data_diproses.csv",
    "riwayat_prediksi.csv",
    "model.joblib",
  ];

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">
            <Package className="h-3 w-3" />
            Ekspor hasil
          </span>
          <h1 className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-ink-900 sm:text-[34px]">
            Bawa pulang hasilnya.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-500">
            Unduh kode Python yang bisa direproduksi, laporan PDF untuk presentasi, model
            terlatih, dan prediksi data uji. Semua dibuat dari sesi ini.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setStep(5)}>
            <ArrowLeft className="h-4 w-4" /> Prediksi
          </Button>
          <Button variant="outline" onClick={() => setStep(4)}>
            Lihat hasil <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {best && (
          <Badge variant="warning">
            <Trophy className="h-3 w-3" /> {best.name}
          </Badge>
        )}
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" /> {successful} model berhasil
        </Badge>
        <Badge variant="neutral">
          <Database className="h-3 w-3" /> {report.datasetInfo.rows.toLocaleString("id-ID")} baris
        </Badge>
        <Badge variant="info">{report.task === "classification" ? "Klasifikasi" : "Regresi"}</Badge>
        <Badge variant={engineStatus === "ready" ? "success" : "neutral"}>
          <span className={cn("h-1.5 w-1.5 rounded-full", engineStatus === "ready" ? "bg-emerald-500" : "bg-ink-300")} />
          {engineStatus === "ready" ? "Mesin aktif" : "Model tersimpan di sesi"}
        </Badge>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink-950 via-ink-900 to-brand-950 p-6 text-white shadow-lift sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-brand-500/25 blur-[90px]" />
        <div className="pointer-events-none absolute inset-0 bg-grid-faint bg-[size:36px_36px] opacity-[0.07]" />
        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <span className="grid h-13 w-13 shrink-0 place-items-center rounded-2xl bg-white/10 text-emerald-300 ring-1 ring-white/15">
              <BadgeCheck className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-300">
                Siap diekspor
              </p>
              <p className="mt-1 text-xl font-extrabold tracking-tight">{best?.name ?? report.bestKey}</p>
              <p className="mt-0.5 text-[10px] text-white/45">
                {report.task === "classification"
                  ? `F1 ${formatPercent(best?.metrics.f1)} · Accuracy ${formatPercent(best?.metrics.accuracy)}`
                  : `R² ${formatNumber(best?.metrics.r2, 4)} · RMSE ${formatNumber(best?.metrics.rmse, 4)}`}
                {" · "}
                dibuat dalam {formatDuration(report.durationSeconds)}
              </p>
            </div>
          </div>
          <Button
            size="lg"
            onClick={() => void run("bundle", async () => {
              const codeFiles = buildProjectFiles(projectInput());
              const zip = new JSZip();
              codeFiles.forEach((file) => zip.file(file.name, file.content));

              const pdf = generatePdfReport({
                dataset,
                config,
                report: report!,
                history,
                prediction,
                manualValues,
              });
              zip.file("laporan_model.pdf", pdf.blob);
              zip.file("riwayat_prediksi.csv", buildHistoryCsv(history));

              const [modelResult, predictionsResult, processedResult] = await Promise.allSettled([
                getMLClient().exportModelBase64(),
                getMLClient().exportPredictionsCsv(),
                getMLClient().exportProcessedCsv(),
              ]);
              const notes: string[] = [];
              if (modelResult.status === "fulfilled") {
                zip.file("model.joblib", modelResult.value, { base64: true });
              } else {
                notes.push(
                  "Model .joblib tidak dapat diekspor karena mesin ML sudah tidak aktif. Jalankan train_model.py untuk membuat ulang model.",
                );
              }
              if (predictionsResult.status === "fulfilled") {
                zip.file("prediksi_data_uji.csv", predictionsResult.value);
              } else {
                notes.push(
                  "Prediksi data uji tidak dapat diekspor dari sesi ini. Jalankan predict_model.py setelah model dibuat ulang.",
                );
              }
              if (processedResult.status === "fulfilled") {
                zip.file("data_diproses.csv", processedResult.value);
              } else {
                notes.push("Data diproses + processed features tidak dapat diambil dari sesi ini.");
              }
              if (notes.length > 0) {
                zip.file("CATATAN_EKSPOR.txt", notes.join("\n\n"));
              }

              const blob = await zip.generateAsync({
                type: "blob",
                compression: "DEFLATE",
                compressionOptions: { level: 6 },
              });
              downloadBlob(blob, `${baseName}-lengkap.zip`);
              return "Paket lengkap berhasil diunduh";
            })}
            disabled={busy !== null}
            className="shrink-0 bg-white text-ink-900 shadow-xl hover:bg-brand-50"
          >
            {busy === "bundle" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileArchive className="h-4 w-4" />
            )}
            {busy === "bundle" ? "Menyiapkan…" : "Unduh paket lengkap"}
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-700">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-bold">Ekspor belum berhasil.</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {EXPORT_CARDS.map((item) => {
          const Icon = item.icon;
          const isBusy = busy === item.key;
          return (
            <article
              key={item.key}
              className={cn(
                "group relative flex flex-col overflow-hidden rounded-2xl border p-5 transition hover:-translate-y-0.5 hover:shadow-card",
                item.accent,
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <span className={cn("grid h-11 w-11 place-items-center rounded-xl", item.iconColor)}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="rounded-full border border-white/70 bg-white/70 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-ink-500 backdrop-blur">
                  {item.tag}
                </span>
              </div>
              <h2 className="mt-4 text-sm font-extrabold text-ink-900">{item.title}</h2>
              <p className="mt-1 flex-1 text-[11.5px] leading-relaxed text-ink-500">
                {item.description}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 w-fit bg-white/80"
                disabled={busy !== null}
                onClick={() => {
                  if (item.key === "code") {
                    void run("code", () => downloadCodeZip());
                  } else if (item.key === "pdf") {
                    void run("pdf", async () => downloadPdfFile());
                  } else if (item.key === "model") {
                    void run("model", async () => {
                      const encoded = await getMLClient().exportModelBase64();
                      downloadBase64(encoded, "model.joblib");
                      return "Model .joblib berhasil diunduh";
                    });
                  } else if (item.key === "predictions") {
                    void run("predictions", async () => {
                      const csv = await getMLClient().exportPredictionsCsv();
                      downloadText(csv, `${baseName}-prediksi-data-uji.csv`, "text/csv;charset=utf-8");
                      return "Prediksi data uji berhasil diunduh";
                    });
                  } else if (item.key === "processed") {
                    void run("processed", async () => {
                      const csv = await getMLClient().exportProcessedCsv();
                      downloadText(csv, `${baseName}-data-diproses-lengkap.csv`, "text/csv;charset=utf-8");
                      return "Data diproses + prediksi lengkap berhasil diunduh";
                    });
                  }
                }}
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                {isBusy ? "Menyiapkan…" : item.action}
              </Button>
            </article>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <section className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <FolderTree className="h-4 w-4 text-ink-400" />
              <div>
                <h2 className="text-sm font-extrabold text-ink-900">Isi paket lengkap</h2>
                <p className="mt-0.5 text-[9.5px] text-ink-400">{baseName}-lengkap.zip</p>
              </div>
            </div>
            <Badge variant="neutral">{fullFileTree.length} file</Badge>
          </div>
          <div className="bg-[#0b1120] p-4">
            <div className="mb-3 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-400/80" />
              <span className="h-2 w-2 rounded-full bg-amber-400/80" />
              <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
              <span className="ml-2 font-mono text-[9px] text-white/35">{baseName}/</span>
            </div>
            <ul className="space-y-1.5 font-mono text-[10px] text-white/65">
              {fullFileTree.map((file) => (
                <li key={file} className="flex items-center gap-2">
                  {file.endsWith(".py") ? (
                    <FileCode2 className="h-3 w-3 shrink-0 text-emerald-300/80" />
                  ) : file.endsWith(".json") ? (
                    <FileJson className="h-3 w-3 shrink-0 text-amber-300/80" />
                  ) : file.endsWith(".csv") ? (
                    <FileSpreadsheet className="h-3 w-3 shrink-0 text-sky-300/80" />
                  ) : file.endsWith(".pdf") ? (
                    <FileText className="h-3 w-3 shrink-0 text-rose-300/80" />
                  ) : file.endsWith(".joblib") ? (
                    <Database className="h-3 w-3 shrink-0 text-violet-300/80" />
                  ) : (
                    <FileJson className="h-3 w-3 shrink-0 text-white/40" />
                  )}
                  <span>{file}</span>
                  {file === "train_model.py" && (
                    <span className="ml-auto rounded bg-emerald-400/10 px-1.5 py-0.5 text-[8px] font-bold text-emerald-300">
                      UTAMA
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-ink-100 px-5 py-3">
            <p className="flex items-center gap-1.5 text-[9.5px] leading-relaxed text-ink-400">
              <Lock className="h-3 w-3 shrink-0 text-emerald-500" />
              Paket dibuat di browser Anda. Dataset asli tetap tidak pernah dikirim ke server.
            </p>
          </div>
        </section>

        <div className="space-y-4">
          <section className="surface p-5">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-brand-600" />
              <h2 className="text-sm font-extrabold text-ink-900">Cara memakai hasil</h2>
            </div>
            <ol className="mt-3 space-y-3">
              {[
                ["Unduh & ekstrak ZIP", "Buka folder hasil di terminal atau editor Python favorit."],
                ["Instal dependensi", "pip install -r requirements.txt"],
                ["Latih & prediksi", "python train_model.py lalu python predict_model.py"],
                ["Modifikasi input", "Ubah contoh_input.json atau nilai di predict_model.py."],
              ].map(([title, text], index) => (
                <li key={title} className="flex gap-3">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-50 text-[9px] font-extrabold text-brand-700">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[11px] font-bold text-ink-800">{title}</p>
                    <p className="mt-0.5 font-mono text-[9px] text-ink-400">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <p className="flex items-center gap-1.5 text-[10px] font-bold text-amber-800">
              <Info className="h-3 w-3" /> Tentang model .joblib
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-amber-700">
              Model browser dibuat dengan Python 3.14 + scikit-learn 1.8. Jika versi Python Anda
              berbeda, jalankan <span className="font-mono">train_model.py</span> untuk membuat model
              baru yang kompatibel. Angka metrik dapat sedikit berbeda antar versi library.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-800">
              <Check className="h-3 w-3" /> Reproducible by design
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-emerald-700">
              Script memakai dataset, fitur, hyperparameter, dan model terbaik yang sama dengan
              sesi ini. Hasil dapat diverifikasi ulang di komputer mana pun.
            </p>
          </div>

          {lastExport && (
            <div className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50/60 px-3 py-2.5 text-[10px] font-semibold text-brand-800">
              <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
              {lastExport}
            </div>
          )}
        </div>
      </div>

      <section className="surface p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-lg shadow-brand-500/25">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-ink-900">Selesai! Apa selanjutnya?</h2>
              <p className="mt-0.5 max-w-xl text-[11px] leading-relaxed text-ink-500">
                Gunakan laporan PDF untuk presentasi, kode Python untuk lanjut ke produksi, atau
                kembali ke konfigurasi untuk mencoba algoritma dan fitur lain.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setStep(2)}>
              <Wand2 className="h-3.5 w-3.5" /> Ubah konfigurasi
            </Button>
            <Button size="sm" onClick={() => setStep(4)}>
              <ChevronRight className="h-3.5 w-3.5" /> Lihat hasil lagi
            </Button>
          </div>
        </div>
      </section>

      <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-ink-200/70 bg-white/60 px-4 py-3 sm:flex-row">
        <p className="flex items-center gap-1.5 text-[10px] text-ink-400">
          <Info className="h-3 w-3" /> File dibuat lokal, tanpa antrean atau biaya server.
        </p>
        <div className="flex items-center gap-2 text-[10px] text-ink-400">
          <FileArchive className="h-3 w-3" />
          {fullFileTree.length} file dalam paket lengkap
          <span className="h-1 w-1 rounded-full bg-ink-300" />
          {report.datasetInfo.rows.toLocaleString("id-ID")} baris
        </div>
      </div>
    </div>
  );
}
