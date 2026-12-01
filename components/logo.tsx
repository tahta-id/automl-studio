import Link from "next/link";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-500 via-brand-600 to-violet-700 text-white shadow-[0_8px_20px_-8px_rgba(79,70,229,.75)]",
        className,
      )}
    >
      <span className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/20 to-white/0" />
      <Sparkles className="relative h-[18px] w-[18px]" strokeWidth={2.2} />
    </span>
  );
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-extrabold tracking-tight text-ink-900">
            AutoML<span className="text-brand-600"> Studio</span>
          </span>
          <span className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.2em] text-ink-400">
            no-code ml
          </span>
        </span>
      )}
    </Link>
  );
}
