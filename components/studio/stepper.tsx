"use client";

import { useEffect, useRef } from "react";
import { BarChart3, Check, Download, SlidersHorizontal, Target, Upload, Zap } from "lucide-react";
import { useStudioStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const STEPS = [
  { number: 1, label: "Upload", icon: Upload },
  { number: 2, label: "Konfigurasi", icon: SlidersHorizontal },
  { number: 3, label: "Latih", icon: Zap },
  { number: 4, label: "Hasil", icon: BarChart3 },
  { number: 5, label: "Prediksi", icon: Target },
  { number: 6, label: "Ekspor", icon: Download },
];

export function StudioStepper() {
  const step = useStudioStore((state) => state.step);
  const dataset = useStudioStore((state) => state.dataset);
  const report = useStudioStore((state) => state.report);
  const trainingStatus = useStudioStore((state) => state.trainingStatus);
  const setStep = useStudioStore((state) => state.setStep);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [step]);

  const canVisit = (target: number) => {
    if (trainingStatus === "running" && target !== 3) return false;
    if (target === 1) return true;
    if (target === 2 || target === 3) return Boolean(dataset);
    return Boolean(report);
  };

  return (
    <nav aria-label="Langkah studio" className="no-scrollbar -mx-1 overflow-x-auto pb-1">
      <ol className="flex min-w-max items-center gap-1.5 px-1">
        {STEPS.map((item, index) => {
          const active = step === item.number;
          const complete =
            (item.number < step && (item.number <= 3 ? Boolean(dataset) : Boolean(report))) ||
            (item.number === 3 && report);
          const enabled = canVisit(item.number);
          const Icon = item.icon;
          return (
            <li key={item.number} className="flex items-center">
              <button
                ref={active ? activeRef : undefined}
                type="button"
                onClick={() => enabled && setStep(item.number)}
                disabled={!enabled}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "group flex items-center gap-2 rounded-xl px-2.5 py-2 text-left transition sm:px-3",
                  active && "bg-white shadow-card ring-1 ring-brand-100",
                  enabled && !active && "hover:bg-white/70",
                  !enabled && "cursor-not-allowed opacity-45",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-7 shrink-0 place-items-center rounded-lg border text-[10px] font-extrabold transition",
                    active &&
                      "border-brand-600 bg-brand-600 text-white shadow-[0_6px_14px_-6px_rgba(79,70,229,.7)]",
                    !active && complete && "border-emerald-200 bg-emerald-50 text-emerald-600",
                    !active && !complete && "border-ink-200 bg-white text-ink-400",
                  )}
                >
                  {complete && !active ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <Icon className="h-3.5 w-3.5" />}
                </span>
                <span className="flex flex-col leading-tight">
                  <span
                    className={cn(
                      "text-[9px] font-bold uppercase tracking-wide",
                      active ? "text-brand-500" : "text-ink-400",
                    )}
                  >
                    Langkah {item.number}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] font-bold sm:text-xs",
                      active ? "text-ink-900" : "text-ink-600",
                    )}
                  >
                    {item.label}
                  </span>
                </span>
              </button>
              {index < STEPS.length - 1 && (
                <span
                  className={cn(
                    "mx-0.5 h-px w-3 sm:w-5",
                    item.number < step ? "bg-brand-300" : "bg-ink-200",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
