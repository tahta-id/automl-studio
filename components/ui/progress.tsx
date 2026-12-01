import { cn } from "@/lib/utils";

export function Progress({
  value,
  className,
  barClassName,
  indeterminate = false,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  indeterminate?: boolean;
}) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : Math.round(safe)}
      className={cn("relative h-2 w-full overflow-hidden rounded-full bg-ink-200/80", className)}
    >
      <div
        className={cn(
          "relative h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500 transition-[width] duration-500 ease-out",
          barClassName,
          indeterminate && "w-1/2 animate-[shimmer_1.8s_ease-in-out_infinite]",
        )}
        style={indeterminate ? undefined : { width: `${safe}%` }}
      />
    </div>
  );
}
