"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/#fitur", label: "Fitur" },
  { href: "/#cara-kerja", label: "Cara Kerja" },
  { href: "/#algoritma", label: "Algoritma" },
  { href: "/docs", label: "Panduan" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only z-[60] rounded-lg bg-white px-4 py-3 text-sm font-bold text-ink-900 shadow-lg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Lewati ke konten
      </a>
      <header className="sticky top-0 z-50 border-b border-white/70 bg-ink-50/80 backdrop-blur-xl">
        <div className="container-page flex h-[68px] items-center justify-between gap-6">
          <Logo />

          <nav className="hidden items-center gap-6 md:flex" aria-label="Navigasi utama">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="link-underline text-[13px] font-semibold"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            <Link
              href="/studio"
              className={buttonVariants({ size: "sm", className: "h-10 rounded-lg px-4" })}
            >
              Buka Studio
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle className="scale-[0.85]" />
            <button
              ref={menuButtonRef}
              type="button"
              aria-label={open ? "Tutup menu" : "Buka menu"}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              onClick={() => setOpen((value) => !value)}
              className="grid h-10 w-10 place-items-center rounded-lg border border-ink-200 bg-white text-ink-700 md:hidden"
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {open && (
          <div
            id="mobile-navigation"
            className={cn(
              "grid border-t border-ink-100 bg-white/95 md:hidden",
            )}
          >
            <div className="container-page flex flex-col gap-1 py-4">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/studio"
                onClick={() => setOpen(false)}
                className={buttonVariants({ className: "mt-2" })}
              >
                Buka Studio
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
