"use client";

import { useEffect, useState } from "react";
import { Loader2, Lock, Sparkles, TriangleAlert } from "lucide-react";
import { Toaster } from "sonner";
import { LogoMark } from "@/components/logo";
import { ConfigStep } from "@/components/studio/config-step";
import { ExportStep } from "@/components/studio/export-step";
import { PredictStep } from "@/components/studio/predict-step";
import { ResultsStep } from "@/components/studio/results-step";
import { StudioHeader } from "@/components/studio/studio-header";
import { StudioStepper } from "@/components/studio/stepper";
import { TrainingStep } from "@/components/studio/training-step";
import { UploadStep } from "@/components/studio/upload-step";
import { loadSampleFile } from "@/lib/data";
import { SAMPLES } from "@/lib/samples";
import { useStudioStore } from "@/lib/store";

export default function StudioPage() {
  const step = useStudioStore((state) => state.step);
  const setDataset = useStudioStore((state) => state.setDataset);
  const [booting, setBooting] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);

  useEffect(() => {
    const sampleId = new URLSearchParams(window.location.search).get("sample");
    if (!sampleId) return;
    const sample = SAMPLES.find((item) => item.id === sampleId);
    if (!sample) return;
    if (useStudioStore.getState().dataset) return;

    let active = true;
    setBooting(true);
    setBootError(null);
    loadSampleFile(sample.file, sample.name)
      .then((dataset) => {
        if (!active) return;
        setDataset(dataset, sample.id);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setBootError(
          error instanceof Error
            ? error.message
            : "Dataset contoh gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
      })
      .finally(() => {
        if (active) setBooting(false);
      });

    return () => {
      active = false;
    };
  }, [setDataset]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  return (
    <div className="flex min-h-screen flex-col">
      <StudioHeader />

      <div className="sticky top-16 z-30 border-b border-ink-200/60 bg-ink-50/85 backdrop-blur-xl">
        <div className="container-page py-2.5">
          <StudioStepper />
        </div>
      </div>

      <main className="container-page flex-1 py-6 sm:py-8">
        {bootError && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-700">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">Dataset contoh belum bisa dimuat.</p>
              <p className="mt-0.5">{bootError}</p>
            </div>
          </div>
        )}

        {booting ? (
          <div className="grid min-h-[56vh] place-items-center">
            <div className="text-center">
              <div className="relative mx-auto w-fit">
                <LogoMark className="h-14 w-14 rounded-2xl" />
                <span className="absolute -bottom-1.5 -right-1.5 grid h-6 w-6 place-items-center rounded-full border-2 border-ink-50 bg-white">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-600" />
                </span>
              </div>
              <p className="mt-5 text-sm font-extrabold text-ink-900">Menyiapkan dataset contoh…</p>
              <p className="mt-1 text-[11px] text-ink-400">
                Data dibaca dan diproses langsung di perangkat Anda.
              </p>
              <div className="mt-4 flex items-center justify-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-brand-500">
                <Sparkles className="h-3 w-3" />
                AutoML Studio
              </div>
            </div>
          </div>
        ) : (
          <>
            {step === 1 && <UploadStep />}
            {step === 2 && <ConfigStep />}
            {step === 3 && <TrainingStep />}
            {step === 4 && <ResultsStep />}
            {step === 5 && <PredictStep />}
            {step === 6 && <ExportStep />}
          </>
        )}
      </main>

      <div className="border-t border-ink-200/60 bg-white/50">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-4 text-[10px] text-ink-400 sm:flex-row">
          <p className="flex items-center gap-1.5">
            <Lock className="h-3 w-3 text-emerald-500" />
            Data tetap di browser. Sesi dan model hilang saat tab ditutup.
          </p>
          <p>AutoML Studio v1.0 · scikit-learn via Pyodide</p>
        </div>
      </div>

      <Toaster
        position="top-center"
        richColors
        closeButton
        toastOptions={{
          className: "font-sans",
          duration: 4200,
        }}
      />
    </div>
  );
}
