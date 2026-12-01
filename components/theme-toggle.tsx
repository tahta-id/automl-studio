"use client";

import { Laptop, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import type { ThemeMode } from "@/lib/theme";

const OPTIONS: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
  { mode: "light", label: "Terang", icon: Sun },
  { mode: "dark", label: "Gelap", icon: Moon },
  { mode: "system", label: "Sistem", icon: Laptop },
];

export function ThemeToggle({ className }: { className?: string }) {
  const { mode, resolvedTheme, mounted, setMode } = useTheme();

  return (
    <div
      role="group"
      aria-label="Tema"
      className={cn(
        "inline-flex items-center rounded-xl border border-ink-200 bg-white/70 p-0.5 text-ink-600 shadow-sm backdrop-blur",
        className,
      )}
    >
      {OPTIONS.map((option) => {
        const active = mounted && mode === option.mode;
        const Icon = option.icon;
        return (
          <button
            key={option.mode}
            type="button"
            aria-pressed={active}
            aria-label={`Tema ${option.label}`}
            title={
              option.mode === "system"
                ? `Mengikuti tema laptop (${resolvedTheme === "dark" ? "gelap" : "terang"})`
                : `Tema ${option.label}`
            }
            onClick={() => setMode(option.mode)}
            className={cn(
              "grid h-8 w-8 place-items-center rounded-lg transition",
              active
                ? "bg-brand-600 text-white shadow-sm"
                : "text-ink-500 hover:bg-ink-100 hover:text-ink-900",
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={2.2} />
          </button>
        );
      })}
    </div>
  );
}
