import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export function ContentPage({
  title,
  description,
  eyebrow = "Panduan",
  children,
}: {
  title: string;
  description: string;
  eyebrow?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <section className="border-b border-ink-200/70 bg-white/50">
          <div className="container-page py-12 sm:py-16">
            <Link
              href="/"
              className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-brand-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Beranda
            </Link>
            <div className="max-w-3xl">
              <span className="eyebrow">
                <BookOpen className="h-3 w-3" /> {eyebrow}
              </span>
              <h1 className="mt-4 text-balance text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
                {title}
              </h1>
              <p className="mt-4 text-pretty leading-relaxed text-ink-500">{description}</p>
            </div>
          </div>
        </section>
        <div className="container-page py-12 sm:py-16">
          <div className="prose-doc mx-auto max-w-4xl space-y-10">{children}</div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function DocSection({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-xl font-extrabold tracking-tight text-ink-900">{title}</h2>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-ink-600">{children}</div>
    </section>
  );
}

export function DocList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function Callout({
  title,
  children,
  tone = "info",
}: {
  title: string;
  children: React.ReactNode;
  tone?: "info" | "warning";
}) {
  return (
    <aside
      className={
        tone === "warning"
          ? "rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950"
          : "rounded-2xl border border-brand-200 bg-brand-50/60 p-5 text-sm leading-relaxed text-ink-700"
      }
    >
      <p className="font-extrabold">{title}</p>
      <div className="mt-2">{children}</div>
    </aside>
  );
}
