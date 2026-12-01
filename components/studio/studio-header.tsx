"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Cpu, Loader2, RotateCcw, TriangleAlert, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { useStudioStore } from "@/lib/store";
import { cn } from "@/lib/utils";

function EnginePill() {
  const status = useStudioStore((state) => state.engineStatus);
  const message = useStudioStore((state) => state.engineMessage);

  const config = {
    idle: {
      icon: Cpu,
      label: "Mesin idle",
      className: "border-ink-200 bg-white text-ink-500",
      iconClass: "text-ink-400",
    },
    loading: {
      icon: Loader2,
      label: "Memuat mesin…",
      className: "border-amber-200 bg-amber-50 text-amber-700",
      iconClass: "animate-spin text-amber-500",
    },
    ready: {
      icon: CheckCircle2,
      label: "Mesin siap",
      className: "border-emerald-200 bg-emerald-50 text-emerald-700",
      iconClass: "text-emerald-500",
    },
    error: {
      icon: TriangleAlert,
      label: "Mesin gagal",
      className: "border-rose-200 bg-rose-50 text-rose-700",
      iconClass: "text-rose-500",
    },
  }[status];

  return (
    <span
      title={message || config.label}
      className={cn(
        "hidden items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-bold sm:inline-flex",
        config.className,
      )}
    >
      <config.icon className={cn("h-3 w-3", config.iconClass)} />
      {config.label}
    </span>
  );
}

export function StudioHeader() {
  const hasDataset = useStudioStore((state) => Boolean(state.dataset));
  const resetAll = useStudioStore((state) => state.resetAll);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-ink-200/70 bg-white/80 backdrop-blur-xl">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="grid h-9 w-9 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
              aria-label="Kembali ke beranda"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Logo />
            <span className="hidden rounded-md border border-ink-200 bg-ink-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-500 sm:inline">
              Studio
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle className="scale-[0.9]" />
            <EnginePill />
            {hasDataset && (
              <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(true)}>
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Mulai ulang</span>
              </Button>
            )}
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700 md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Data lokal
            </span>
          </div>
        </div>
      </header>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-ink-950/50 p-5 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-title"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-ink-200 bg-white p-6 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                <RotateCcw className="h-5 w-5" />
              </span>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-ink-100"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h2 id="reset-title" className="mt-4 text-lg font-extrabold text-ink-900">
              Mulai ulang sesi?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-500">
              Dataset, model, hasil prediksi, dan semua ekspor yang belum diunduh akan dihapus
              dari sesi ini. Tindakan ini tidak bisa dibatalkan.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmOpen(false)}>
                Batal
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  resetAll();
                  setConfirmOpen(false);
                }}
              >
                Ya, mulai ulang
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
