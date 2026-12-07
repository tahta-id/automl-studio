import Link from "next/link";
import type { Metadata } from "next";
import { ContentPage, DocSection } from "@/components/content-page";
import { canonicalUrlWithSlash, sitePath } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contoh output AutoML Studio",
  description:
    "Contoh dataset, screenshot, kode Python, PDF, CSV, model joblib, reproducible workflow klasifikasi dan regresi.",
  alternates: { canonical: canonicalUrlWithSlash("/examples") },
};

const SAMPLES = [
  {
    title: "Klasifikasi Iris",
    description: "150 baris + 4 fitur + target species; 3 kelas; cocok demo klasifikasi.",
    link: "/studio?sample=iris",
    sample: "/samples/iris.csv",
  },
  {
    title: "Klasifikasi Titanic",
    description: "891 baris + kategori + missing value + numerik; target survived; demo preprocessing.",
    link: "/studio?sample=titanic",
    sample: "/samples/titanic.csv",
  },
  {
    title: "Regresi Restaurant Tips",
    description: "244 baris + kategori + numerik; target tip numerik; demo metrik regresi.",
    link: "/studio?sample=tips",
    sample: "/samples/tips.csv",
  },
];

export default function ExamplesPage() {
  return (
    <ContentPage
      title="Contoh output + contoh dataset"
      description="Mulai dari sample klasifikasi/regresi, lihat workflow nyata, dan reproduksi output kode/PDF/model/prediksi di komputer lokal."
      eyebrow="Contoh"
    >
      <DocSection title="Dataset contoh">
        <div className="grid gap-4 sm:grid-cols-3">
          {SAMPLES.map((sample) => (
            <article key={sample.title} className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
              <h3 className="text-sm font-extrabold text-ink-900">{sample.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-ink-500">{sample.description}</p>
              <div className="mt-4 flex flex-wrap gap-3 text-xs font-bold">
                <Link href={sample.link} className="text-brand-700">Buka sample</Link>
                <Link href={sample.sample} className="text-ink-600" download>Unduh CSV</Link>
              </div>
            </article>
          ))}
        </div>
        <p>
          <Link href="/templates/automl-studio-template.csv" download>Template CSV kosong</Link> untuk dataset sendiri.
        </p>
      </DocSection>

      <DocSection title="Screenshot workflow">
        <figure className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-lift">
          <img
            src={sitePath("/screenshots/results-iris.png")}
            alt="Screenshot hasil AutoML Studio pada dataset Iris: leaderboard, model terbaik, metrik, feature importance, dan evaluasi."
            className="w-full"
          />
          <figcaption className="border-t border-ink-100 p-4 text-xs leading-relaxed text-ink-500">
            Screenshot dari menjalankan dataset contoh Iris pada versi ini. Angka bergantung pada kandidat + konfigurasi + versi.
          </figcaption>
        </figure>
      </DocSection>

      <DocSection title="Output yang bisa kamu periksa">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Leaderboard + metrik:</strong> perbandingan model + test/CV + hyperparameter + waktu.</li>
          <li><strong>Evaluasi:</strong> klasifikasi confusion matrix + per-class + probabilitas; regresi prediksi vs aktual + selisih.</li>
          <li><strong>Feature importance:</strong> kontribusi + processed feature; bukan kausalitas.</li>
          <li><strong>Prediksi manual + CSV:</strong> contoh kelas/probabilitas atau nilai + interval/selisih.</li>
        </ul>
      </DocSection>

      <DocSection title="Artefak output nyata">
        <p>Pada halaman ekspor, paket lengkap berisi artefak berikut jika session + engine masih aktif:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li><Link href="/examples/laporan_model.pdf" download>Contoh Laporan PDF</Link> — dihasilkan dari sample + konfigurasi ini.</li>
          <li><Link href="/examples/python.zip" download>Contoh paket kode Python ZIP</Link> — <code>train_model.py</code>, <code>predict_model.py</code>, requirements, dataset, contoh input, model card.</li>
          <li><Link href="/examples/prediksi_data_uji.csv" download>Contoh prediksi data uji CSV</Link> — nilai aktual + prediksi + keyakinan/selisih.</li>
          <li><Link href="/examples/model.joblib" download>Contoh model.joblib</Link> — pipeline + model + metadata; hanya load dari sumber tepercaya.</li>
        </ul>
      </DocSection>

      <DocSection title="Reproducibility">
        <p>
          Download paket kode Python dari sample, jalankan perintah di <Link href="/docs/python">Panduan Python</Link>, periksa
          versi + output. Contoh output tidak menjamin performa pada dataset baru + perlu validasi independen.
        </p>
      </DocSection>
    </ContentPage>
  );
}
