"use client";

import { useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Flower2,
  Loader2,
  Lock,
  Receipt,
  Ship,
  Sparkles,
  TriangleAlert,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { parseDatasetFile, DatasetError, loadSampleFile } from "@/lib/data";
import { SAMPLES } from "@/lib/samples";
import { useStudioStore } from "@/lib/store";
import { formatFileSize } from "@/lib/utils";
import type { LoadedSample } from "@/lib/types";

const SAMPLE_ICONS = {
  flower: Flower2,
  ship: Ship,
  receipt: Receipt,
};

export function UploadStep() {
  const dataset = useStudioStore((state) => state.dataset);
  const setDataset = useStudioStore((state) => state.setDataset);
  const setStep = useStudioStore((state) => state.setStep);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number | null>(null);

  async function handleFile(file: File) {
    setError(null);
    setBusy(true);
    setBusyLabel("Membaca file…");
    try {
      const parsed = await parseDatasetFile(file);
      setDataset(parsed);
      setFileSize(file.size);
      toast.success(`${parsed.fileName} berhasil dimuat`, {
        description: `${parsed.rowCount.toLocaleString("id-ID")} baris · ${parsed.columns.length} kolom`,
      });
    } catch (caught) {
      const message =
        caught instanceof DatasetError
          ? caught.message
          : "File tidak dapat dibaca. Pastikan format CSV atau XLSX valid.";
      setError(message);
    } finally {
      setBusy(false);
      setBusyLabel("");
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function handleSample(sample: LoadedSample) {
    setError(null);
    setBusy(true);
    setBusyLabel(`Menyiapkan ${sample.name}…`);
    try {
      const parsed = await loadSampleFile(sample.file, sample.name);
      setDataset(parsed, sample.id);
      setFileSize(null);
      toast.success(`Dataset ${sample.name} siap`, {
        description: `${parsed.rowCount} baris · target ${sample.target}`,
      });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Dataset contoh gagal dimuat.";
      setError(message);
    } finally {
      setBusy(false);
      setBusyLabel("");
    }
  }

  return (
    <div className="animate-fade-up space-y-6">
      {dataset && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 to-white p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-brand-100">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink-900">{dataset.fileName}</p>
              <p className="mt-0.5 text-[11px] text-ink-500">
                {dataset.rowCount.toLocaleString("id-ID")} baris · {dataset.columns.length} kolom
                {fileSize ? ` · ${formatFileSize(fileSize)}` : ""}
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => setStep(2)}>
            Lanjut ke konfigurasi
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <div className="mb-5">
            <span className="eyebrow">
              <Sparkles className="h-3 w-3" />
              Langkah pertama
            </span>
            <h1 className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-ink-900 sm:text-[34px]">
              Mulai dari data Anda.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-500">
              Unggah dataset tabular berisi baris dan kolom. Sistem akan membaca tipe data,
              missing value, dan membantu memilih target yang tepat.
            </p>
          </div>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const file = event.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            className={`relative flex min-h-[280px] flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
              dragging
                ? "border-brand-400 bg-brand-50/80 shadow-glow"
                : "border-ink-300/80 bg-white/60 hover:border-brand-300 hover:bg-brand-50/30"
            }`}
          >
            {busy ? (
              <>
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-100 text-brand-600">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink-900">{busyLabel}</p>
                  <p className="mt-1 text-[11px] text-ink-400">Data diproses di perangkat Anda.</p>
                </div>
              </>
            ) : (
              <>
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-lg shadow-brand-500/25">
                  <UploadCloud className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink-900">
                    Tarik file ke sini, atau{" "}
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="text-brand-600 underline decoration-brand-300 underline-offset-4 hover:text-brand-700"
                    >
                      pilih dari komputer
                    </button>
                  </p>
                  <p className="mt-1.5 text-[11px] text-ink-400">
                    CSV atau Excel (.xlsx) · maksimal 50 MB
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Badge variant="neutral">CSV</Badge>
                  <Badge variant="neutral">XLSX</Badge>
                  <Badge variant="neutral">Data tabular</Badge>
                </div>
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-semibold text-emerald-700">
                  <Lock className="h-3 w-3" />
                  Tidak diunggah ke server — 100% lokal
                </div>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-700">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              ["Deteksi otomatis", "Tipe kolom, target, dan missing value."],
              ["Preprocessing aman", "Imputasi, encoding, dan scaling."],
              ["Siap ekspor", "Kode Python dan laporan PDF."],
            ].map(([title, text]) => (
              <div key={title} className="rounded-xl border border-ink-200/80 bg-white/70 px-3.5 py-3">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <p className="text-[11px] font-bold text-ink-800">{title}</p>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-ink-500">{text}</p>
              </div>
            ))}
          </div>
        </div>

        <aside className="rounded-2xl border border-ink-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-400">
                Coba dulu
              </p>
              <h2 className="mt-1 text-sm font-bold text-ink-900">Dataset contoh</h2>
            </div>
            <span className="rounded-full bg-brand-50 px-2 py-1 text-[9px] font-bold text-brand-600">
              INSTAN
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink-500">
            Belum punya file? Pilih salah satu dataset di bawah untuk mencoba seluruh alur.
          </p>

          <div className="mt-4 space-y-2.5">
            {SAMPLES.map((sample) => {
              const Icon = SAMPLE_ICONS[sample.icon];
              return (
                <button
                  key={sample.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSample(sample)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-ink-200 bg-white p-3 text-left transition hover:border-brand-300 hover:bg-brand-50/40 hover:shadow-sm disabled:opacity-50"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink-50 text-ink-500 transition group-hover:bg-white group-hover:text-brand-600">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-bold text-ink-900">{sample.name}</span>
                    <span className="mt-0.5 block truncate text-[10px] text-ink-400">{sample.rows}</span>
                  </span>
                  <span className="shrink-0 rounded-md bg-ink-50 px-1.5 py-1 text-[9px] font-bold text-ink-500 group-hover:bg-brand-100 group-hover:text-brand-700">
                    {sample.features}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-xl bg-ink-50/80 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold text-ink-700">
              <Lock className="h-3 w-3 text-emerald-600" />
              Privasi by design
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-ink-500">
              Dataset contoh diunduh dari aplikasi ini, lalu diproses di browser. Tidak ada
              data yang dikirim ke pihak ketiga.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
