import Link from "next/link";
import { ContentPage, DocSection } from "@/components/content-page";
import { CLASSIFICATION_ALGORITHMS, REGRESSION_ALGORITHMS } from "@/lib/algorithms";
import { canonicalUrlWithSlash } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Panduan AutoML Studio",
  description:
    "Panduan dataset, metrik, kode Python, privasi, troubleshooting, reproducibility, dan penggunaan AutoML Studio.",
  alternates: { canonical: canonicalUrlWithSlash("/docs") },
};

const CARDS = [
  {
    href: "/docs/dataset",
    title: "Format dataset + checklist",
    description: "CSV/XLSX, target, baris/kolom, limit, missing value, class imbalance, data leakage, privasi.",
  },
  {
    href: "/docs/ml-landscape",
    title: "Semua jenis ML? Cakupan",
    description: `${CLASSIFICATION_ALGORITHMS.length + REGRESSION_ALGORITHMS.length} model scikit-learn + jenis ML yang belum termasuk + roadmap.`,
  },
  {
    href: "/docs/metrics",
    title: "Metrik + interpretasi",
    description: "F1 weighted, accuracy, precision, recall, ROC-AUC, confusion matrix, R², RMSE, MAE, MAPE, CV, holdout.",
  },
  {
    href: "/docs/python",
    title: "Kode Python + model.joblib",
    description: "Paket ZIP, train_model.py, predict_model.py, requirements, contoh input, output CSV/PDF, reproducibility.",
  },
  {
    href: "/docs/troubleshooting",
    title: "Troubleshooting",
    description: "CDN, internet, file, target, memori, browser, generated code, session, FAQ error.",
  },
  {
    href: "/privacy",
    title: "Privasi + CDN + keamanan",
    description: "Data lokal, runtime dari CDN, localStorage, cache, retention, sumber tepercaya, batas privasi.",
  },
  {
    href: "/examples",
    title: "Contoh output",
    description: "Sample Iris/Titanic/Tips, template CSV, output aktual jika dijalankan, link studio.",
  },
];

export default function DocsPage() {
  return (
    <ContentPage
      title="Panduan memakai AutoML Studio"
      description="Mulai dari data yang benar, pahami hasil, ekspor kode + model + laporan, dan periksa batas sebelum memakai output."
      eyebrow="Dokumentasi"
    >
      <DocSection title="Langkah cepat">
        <ol className="list-decimal space-y-2 pl-5">
          <li>Siapkan CSV/XLSX berisi header + target + minimal 18 baris; lihat <Link href="/docs/dataset">checklist dataset</Link>.</li>
          <li>Buka <Link href="/studio">Studio</Link> atau mulai <Link href="/studio?sample=iris">sample Iris</Link>, <Link href="/studio?sample=titanic">Titanic</Link>, atau <Link href="/studio?sample=tips">Tips regresi</Link>.</li>
          <li>Pilih target, jenis tugas klasifikasi/regresi, fitur relevan, CV + test size; jangan memilih kolom bocor.</li>
          <li>Latih kandidat; bandingkan <Link href="/docs/metrics">metrik + confusion matrix/prediksi vs aktual + feature importance</Link>.</li>
          <li>Prediksi manual atau CSV; ekspor <strong>kode Python</strong>, <strong>PDF</strong>, <strong>model.joblib</strong>, prediksi, paket lengkap; lihat <Link href="/docs/python">panduan output</Link>.</li>
        </ol>
      </DocSection>

      <DocSection title="Pilih bagian panduan">
        <div className="grid gap-4 sm:grid-cols-2">
          {CARDS.map((card) => (
            <Link key={card.href} href={card.href} className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-300">
              <h3 className="text-sm font-extrabold text-ink-900">{card.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-ink-500">{card.description}</p>
            </Link>
          ))}
        </div>
      </DocSection>

      <DocSection title="Template + output">
        <p>
          <Link href="/templates/automl-studio-template.csv" download>Unduh template CSV</Link>{" "}
          untuk struktur awal. Untuk output konkret, lihat <Link href="/examples">Contoh</Link>.
          Jika ingin berkontribusi atau melaporkan masalah, lihat <Link href="/contributing">Kontribusi</Link>; pilihan license dicatat di sana.
        </p>
      </DocSection>
    </ContentPage>
  );
}
