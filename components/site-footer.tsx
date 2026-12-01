import Link from "next/link";
import { Code2, Lock, Mail } from "lucide-react";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-ink-200/80 bg-white/60">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-500">
            AutoML Studio membantu siapa pun mengubah data menjadi model machine learning —
            tanpa coding, tanpa server, tanpa ribet.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
            <Lock className="h-3 w-3" />
            100% berjalan di perangkat Anda
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-400">Produk</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            <li><Link href="/studio" className="hover:text-brand-700">Studio</Link></li>
            <li><Link href="/#fitur" className="hover:text-brand-700">Fitur</Link></li>
            <li><Link href="/#algoritma" className="hover:text-brand-700">Algoritma</Link></li>
            <li><Link href="/#faq" className="hover:text-brand-700">FAQ</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-400">Panduan</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            <li><Link href="/#cara-kerja" className="hover:text-brand-700">Cara memulai</Link></li>
            <li><Link href="/#privasi" className="hover:text-brand-700">Privasi data</Link></li>
            <li><Link href="/#faq" className="hover:text-brand-700">Format dataset</Link></li>
            <li><Link href="/#faq" className="hover:text-brand-700">Batasan</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-400">Kontak</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            <li className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" /> halo@automl.studio</li>
            <li className="flex items-center gap-2"><Code2 className="h-3.5 w-3.5" /> Open source</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ink-100">
        <div className="container-page flex flex-col justify-between gap-3 py-5 text-xs text-ink-500 sm:flex-row sm:items-center">
          <p>© 2026 AutoML Studio. Dibangun dengan Next.js, Pyodide, dan scikit-learn.</p>
          <p>Data Anda tidak pernah diunggah ke server.</p>
        </div>
      </div>
    </footer>
  );
}
