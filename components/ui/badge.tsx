import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "brand" | "success" | "warning" | "neutral" | "danger" | "info" | "violet";

const styles: Record<BadgeVariant, string> = {
  brand: "border-brand-200 bg-brand-50 text-brand-700",
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  neutral: "border-ink-200 bg-ink-50 text-ink-600",
  danger: "border-rose-200 bg-rose-50 text-rose-700",
  info: "border-sky-200 bg-sky-50 text-sky-700",
  violet: "border-violet-200 bg-violet-50 text-violet-700",
};

export function Badge({
  variant = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none",
        styles[variant],
        className,
      )}
      {...props}
    />
  );
}
