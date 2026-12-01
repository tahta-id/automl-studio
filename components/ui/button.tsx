import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export const buttonVariants = ({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
} = {}) =>
  cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20 disabled:pointer-events-none disabled:opacity-50",
    {
      "bg-brand-600 text-white shadow-[0_10px_24px_-10px_rgba(79,70,229,.65)] hover:bg-brand-700 hover:shadow-[0_14px_30px_-12px_rgba(79,70,229,.7)] active:translate-y-px":
        variant === "primary",
      "bg-ink-900 text-white shadow-sm hover:bg-ink-800 active:translate-y-px": variant === "secondary",
      "border border-ink-200 bg-white text-ink-800 shadow-sm hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-700":
        variant === "outline",
      "text-ink-600 hover:bg-ink-100 hover:text-ink-900": variant === "ghost",
      "bg-rose-600 text-white shadow-sm hover:bg-rose-700": variant === "danger",
      "h-9 px-3.5 text-xs": size === "sm",
      "h-11 px-5 text-sm": size === "md",
      "h-12 px-6 text-[15px]": size === "lg",
    },
    className,
  );

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return <button ref={ref} className={buttonVariants({ variant, size, className })} {...props} />;
  },
);
Button.displayName = "Button";

export { Button };
