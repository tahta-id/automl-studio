import Link from "next/link";
import { BookOpen, Code2, FileText, FolderGit, Mail, Scale, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { CONTACT_EMAIL, SITE_NAME, SITE_REPO_URL } from "@/lib/site";

const PRODUCT_LINKS = [
  { href: "/studio", label: "Studio" },
  { href: "/#fitur", label: "Fitur" },
  { href: "/#algoritma", label: "Algoritma" },
  { href: "/examples", label: "Contoh output" },
  { href: "/#faq", label: "FAQ" },
];

const GUIDE_LINKS = [
  { href: "/docs", label: "Cara memulai" },
  { href: "/docs/ml-landscape", label: "Semua jenis ML + cakupan" },
  { href: "/docs/dataset", label: "Format dataset + checklist" },
  { href: "/docs/metrics", label: "Metrik + interpretasi" },
  { href: "/docs/python", label: "Kode Python + model" },
  { href: "/docs/troubleshooting", label: "Troubleshooting" },
  { href: "/privacy", label: "Privasi data + CDN" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-ink-200/80 bg-white/60">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-500">
            {SITE_NAME} membantu siapa pun membuat baseline machine learning untuk data tabular —
            tanpa menulis kode, dengan pemrosesan data di perangkat pengguna.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
            <ShieldCheck className="h-3 w-3" />
            Data tidak diunggah; runtime dari CDN
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold">
            <Link href="/changelog" className="inline-flex items-center gap-1 text-ink-600 hover:text-brand-700"><FileText className="h-3 w-3" /> Changelog</Link>
            <Link href="/contributing" className="inline-flex items-center gap-1 text-ink-600 hover:text-brand-700"><Code2 className="h-3 w-3" /> Kontribusi</Link>
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Produk</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            {PRODUCT_LINKS.map((link) => (
              <li key={link.href}><Link href={link.href} className="hover:text-brand-700">{link.label}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Panduan</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            {GUIDE_LINKS.map((link) => (
              <li key={link.href}><Link href={link.href} className="hover:text-brand-700">{link.label}</Link></li>
            ))}
            <li><Link href="/docs" className="inline-flex items-center gap-1 hover:text-brand-700"><BookOpen className="h-3 w-3" /> Semua panduan</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Kontak</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            <li className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" /><a className="hover:text-brand-700" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></li>
            <li className="flex items-center gap-2"><FolderGit className="h-3.5 w-3.5" /><a className="hover:text-brand-700" href={SITE_REPO_URL} rel="noreferrer">Repository GitHub</a></li>
            <li className="flex items-center gap-2"><Scale className="h-3.5 w-3.5" /><Link className="hover:text-brand-700" href="/contributing#license">License status + kontribusi</Link></li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5" /><Link className="hover:text-brand-700" href="/privacy">Privasi + keamanan</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ink-100">
        <div className="container-page flex flex-col justify-between gap-3 py-5 text-xs text-ink-500 sm:flex-row">
          <p>© 2026 {SITE_NAME}. Dibangun dengan Next.js, Pyodide, dan scikit-learn.</p>
          <p>Data tidak diunggah ke server aplikasi. Session + model hilang saat tab ditutup.</p>
        </div>
      </div>
    </footer>
  );
}
