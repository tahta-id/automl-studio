"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { algorithmByKey } from "@/lib/algorithms";
import { useStudioStore } from "@/lib/store";
import { formatDuration, formatPercent, formatNumber } from "@/lib/utils";
import type { TrainingStage } from "@/lib/types";

const PHASES = [
  { key: "engine", label: "Siapkan mesin", icon: Cpu },
  { key: "prepare", label: "Proses data", icon: Sparkles },
  { key: "train", label: "Latih model", icon: Zap },
  { key: "finalize", label: "Pilih terbaik", icon: Trophy },
];

function phaseIndex(stage: TrainingStage): number {
  switch (stage) {
    case "loading-engine":
    case "loading-packages":
      return 0;
    case "preparing":
      return 1;
    case "training":
      return 2;
    case "finalizing":
      return 3;
    case "done":
      return 4;
    default:
      return -1;
  }
}

function useElapsed(startedAt?: number, running = false) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [running]);
  if (!startedAt) return 0;
  return Math.max(0, (now - startedAt) / 1000);
}

export function TrainingStep() {
  const dataset = useStudioStore((state) => state.dataset);
  const config = useStudioStore((state) => state.config);
  const report = useStudioStore((state) => state.report);
  const status = useStudioStore((state) => state.trainingStatus);
  const error = useStudioStore((state) => state.trainingError);
  const progress = useStudioStore((state) => state.progress);
  const models = useStudioStore((state) => state.models);
  const setStep = useStudioStore((state) => state.setStep);
  const startTraining = useStudioStore((state) => state.startTraining);
  const cancelTraining = useStudioStore((state) => state.cancelTraining);
  const elapsed = useElapsed(progress.startedAt, status === "running");
  const lastStatus = useRef(status);

  useEffect(() => {
    if (status !== lastStatus.current) {
      if (status === "done" && report) {
        toast.success("Pelatihan selesai", {
          description: `${report.models.filter((model) => !model.error).length} model berhasil dilatih.`,
        });
      }
      if (status === "error") {
        toast.error("Pelatihan gagal", { description: error || undefined });
      }
      lastStatus.current = status;
    }
  }, [status, report, error]);

  if (!dataset) {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <p className="text-sm font-bold text-ink-900">Belum ada dataset.</p>
        <Button className="mt-4" onClick={() => setStep(1)}>
          <ArrowLeft className="h-4 w-4" /> Upload dataset
        </Button>
      </div>
    );
  }

  const total = progress.total || config.algorithms.length;
  const running = status === "running";
  let percent = 0;
  if (status === "done") percent = 100;
  else if (progress.stage === "loading-engine" || progress.stage === "loading-packages") percent = 6;
  else if (progress.stage === "preparing") percent = 14;
  else if (progress.stage === "training") {
    percent = total > 0 ? 14 + (progress.completed / total) * 76 : 20;
  } else if (progress.stage === "finalizing") percent = 94;
  else if (status === "cancelled" || status === "error") {
    percent = total > 0 ? 14 + (progress.completed / total) * 76 : 0;
  }

  const phase = phaseIndex(progress.stage);
  const best = report?.models.find((model) => model.key === report.bestKey);
  const resultMap = new Map(models.map((model) => [model.key, model]));
  const successful = models.filter((model) => !model.error).length;

  return (
    <div className="animate-fade-up space-y-5">
      {status === "idle" && (
        <div className="surface mx-auto max-w-2xl p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <Zap className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-ink-900">Siap melatih model</h1>
          <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-ink-500">
            {config.algorithms.length} algoritma akan dibandingkan dengan {config.features.length} fitur
            dan {config.cvFolds}-fold cross-validation. Klik tombol untuk memulai.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button variant="outline" onClick={() => setStep(2)}>
              <ArrowLeft className="h-4 w-4" /> Konfigurasi
            </Button>
            <Button onClick={() => void startTraining()}>
              <Play className="h-4 w-4 fill-current" /> Mulai latih
            </Button>
          </div>
        </div>
      )}

      {(running || status === "cancelled" || status === "error") && (
        <div className="relative overflow-hidden rounded-2xl bg-ink-950 p-6 text-white shadow-lift sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand-600/30 blur-[90px]" />
          <div className="pointer-events-none absolute inset-0 bg-grid-faint bg-[size:36px_36px] opacity-[0.07]" />
          <div className="relative">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-200">
                  {running ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" /> Sedang berjalan
                    </>
                  ) : status === "cancelled" ? (
                    <>
                      <X className="h-3 w-3" /> Dibatalkan
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3 w-3" /> Gagal
                    </>
                  )}
                </span>
                <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {running
                    ? progress.stage === "finalizing"
                      ? "Menentukan model terbaik…"
                      : progress.stage === "training"
                        ? "Melatih kandidat model…"
                        : "Menyiapkan semuanya…"
                    : status === "cancelled"
                      ? "Pelatihan dihentikan."
                      : "Terjadi kendala saat melatih."}
                </h1>
                <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-ink-300">
                  {running
                    ? progress.message || "Mesin machine learning sedang bekerja di browser Anda."
                    : error || "Silakan coba lagi atau ubah konfigurasi fitur dan algoritma."}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-4 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wide text-white/40">Berjalan</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
                    {Math.floor(elapsed / 60).toString().padStart(2, "0")}:
                    {Math.floor(elapsed % 60).toString().padStart(2, "0")}
                  </p>
                </div>
                <span className="h-8 w-px bg-white/10" />
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wide text-white/40">Model</p>
                  <p className="mt-0.5 text-lg font-bold">
                    {progress.completed}
                    <span className="text-sm font-medium text-white/40">/{total}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between text-[10px] font-semibold">
                <span className="text-white/50">{progress.message}</span>
                <span className="font-mono text-white/70">{Math.round(percent)}%</span>
              </div>
              <Progress
                value={percent}
                className="mt-2 h-2.5 bg-white/10"
                barClassName="bg-gradient-to-r from-brand-400 via-violet-400 to-sky-400"
              />
            </div>

            <div className="mt-6 grid gap-2 sm:grid-cols-4">
              {PHASES.map((item, index) => {
                const complete = phase > index;
                const active = phase === index && running;
                return (
                  <div
                    key={item.key}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[10px] font-bold transition ${
                      complete
                        ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                        : active
                          ? "border-brand-400/30 bg-brand-400/10 text-brand-200"
                          : "border-white/10 bg-white/[0.02] text-white/35"
                    }`}
                  >
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-white/10">
                      {complete ? (
                        <Check className="h-3 w-3" strokeWidth={3} />
                      ) : active ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <item.icon className="h-3 w-3" />
                      )}
                    </span>
                    {item.label}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-1.5 text-[10px] text-white/35">
                <Clock className="h-3 w-3" />
                Jangan tutup tab ini selama proses berlangsung.
              </p>
              {running && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={cancelTraining}
                  className="border-white/15 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                  Batalkan
                </Button>
              )}
              {(status === "error" || status === "cancelled") && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setStep(2)}
                    className="border-white/15 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                  >
                    Ubah konfigurasi
                  </Button>
                  <Button size="sm" onClick={() => void startTraining()}>
                    <RotateCcw className="h-3.5 w-3.5" /> Coba lagi
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {status === "done" && report && best && (
        <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-brand-50/60 p-6 shadow-card sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-emerald-200/40 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                <CheckCircle2 className="h-3 w-3" /> Pelatihan selesai
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
                {best.name} jadi model terbaik.
              </h1>
              <p className="mt-1.5 max-w-lg text-[12px] leading-relaxed text-ink-500">
                {successful} dari {report.models.length} model berhasil dilatih dalam{" "}
                {formatDuration(report.durationSeconds)}. Sekarang lihat detail evaluasi, coba
                prediksi manual, atau langsung ekspor hasil.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge variant="success">
                  <Trophy className="h-3 w-3" />
                  {report.task === "classification" ? "F1" : "R²"}:{" "}
                  {report.task === "classification"
                    ? formatPercent(best.metrics.f1)
                    : formatNumber(best.metrics.r2, 4)}
                </Badge>
                <Badge variant="neutral">
                  <BarChart3 className="h-3 w-3" />
                  {report.datasetInfo.testRows} baris uji
                </Badge>
                <Badge variant="neutral">
                  <Timer className="h-3 w-3" />
                  {formatDuration(report.durationSeconds)}
                </Badge>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row md:flex-col">
              <Button size="lg" onClick={() => setStep(4)}>
                <BarChart3 className="h-4 w-4" /> Lihat hasil
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="outline" onClick={() => void startTraining()}>
                <RotateCcw className="h-4 w-4" /> Latih ulang
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-extrabold text-ink-900">Kandidat model</h2>
              <p className="mt-0.5 text-[10px] text-ink-400">
                {status === "done"
                  ? `${successful} model berhasil`
                  : `Berjalan berurutan · ${config.cvFolds}-fold CV`}
              </p>
            </div>
            {running && <Badge variant="warning">{progress.completed}/{total}</Badge>}
          </div>
          <div className="divide-y divide-ink-100">
            {config.algorithms.map((key, index) => {
              const spec = algorithmByKey(key);
              const result = resultMap.get(key);
              const isCurrent = progress.currentModel === key && running;
              const done = Boolean(result) || (status === "done" && progress.completed > index);
              return (
                <div key={key} className="flex items-center gap-3 px-5 py-3">
                  <span className="w-5 shrink-0 text-center font-mono text-[9px] font-bold text-ink-300">
                    {(index + 1).toString().padStart(2, "0")}
                  </span>
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: spec?.color ?? "#94a3b8" }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-bold text-ink-800">
                      {spec?.name ?? key}
                    </p>
                    <p className="text-[9px] text-ink-400">
                      {result?.error
                        ? result.error
                        : isCurrent
                          ? "Sedang dilatih…"
                          : result
                            ? `${result.trainSeconds.toFixed(1)} dtk · ${
                                report?.task === "classification"
                                  ? `F1 ${formatPercent(result.metrics.f1)}`
                                  : `R² ${formatNumber(result.metrics.r2, 3)}`
                              }`
                            : "Menunggu giliran"}
                    </p>
                  </div>
                  <span className="shrink-0">
                    {result?.error ? (
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-rose-50 text-rose-500">
                        <X className="h-3 w-3" />
                      </span>
                    ) : result ? (
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                    ) : isCurrent ? (
                      <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
                    ) : (
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-50">
                        <span className="h-1.5 w-1.5 rounded-full bg-ink-300" />
                      </span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="surface p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-amber-50 text-amber-600">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <h3 className="text-sm font-extrabold text-ink-900">Yang sedang terjadi</h3>
            </div>
            <ul className="mt-3 space-y-2.5 text-[11px] leading-relaxed text-ink-500">
              <li className="flex gap-2">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                Missing value diisi otomatis, kategori di-encode, angka diskalakan.
              </li>
              <li className="flex gap-2">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                Setiap model mengikuti split data dan cross-validation yang sama.
              </li>
              <li className="flex gap-2">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                Model terbaik dilatih ulang pada seluruh data untuk prediksi manual.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <p className="flex items-center gap-1.5 text-[10px] font-bold text-amber-800">
              <Clock className="h-3 w-3" />
              Training pertama lebih lama
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-amber-700">
              Browser perlu mengunduh mesin Python dan scikit-learn. Setelah itu, sesi berikutnya
              jauh lebih cepat. Tidak ada data yang dikirim ke luar perangkat.
            </p>
          </div>

          {status === "done" && best && (
            <div className="surface p-5">
              <h3 className="text-sm font-extrabold text-ink-900">Model terpilih</h3>
              <div className="mt-3 flex items-center gap-3 rounded-xl bg-ink-50 p-3">
                <span
                  className="grid h-9 w-9 place-items-center rounded-lg text-white"
                  style={{ backgroundColor: best.color }}
                >
                  <Trophy className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[12px] font-extrabold text-ink-900">{best.name}</p>
                  <p className="text-[9px] text-ink-400">
                    {best.algorithmFamily} · {best.trainSeconds.toFixed(1)} dtk
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {status === "done" && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-ink-200/70 bg-white/60 px-4 py-3 sm:flex-row">
          <button
            type="button"
            onClick={() => setStep(2)}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-500 hover:text-ink-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Ubah konfigurasi
          </button>
          <Button variant="outline" size="sm" onClick={() => setStep(4)}>
            Lanjut ke hasil <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}
