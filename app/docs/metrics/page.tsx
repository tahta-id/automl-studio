import Link from "next/link";
import type { Metadata } from "next";
import { Callout, ContentPage, DocSection } from "@/components/content-page";
import { canonicalUrlWithSlash } from "@/lib/site";

export const metadata: Metadata = {
  title: "Metrik machine learning + interpretasi",
  description:
    "F1 weighted, accuracy, precision, recall, ROC-AUC, confusion matrix, R², RMSE, MAE, MAPE, CV, holdout, feature importance.",
  alternates: { canonical: canonicalUrlWithSlash("/docs/metrics") },
};

const METRICS = [
  ["F1-score", "Rata-rata harmonic precision + recall. AutoML Studio memilih F1 weighted untuk klasifikasi; periksa per kelas juga."],
  ["Accuracy", "Porsi prediksi benar. Bisa menyesatkan saat kelas tidak seimbang."],
  ["Precision", "Dari prediksi kelas positif, porsi yang benar. Relevan saat false positive mahal."],
  ["Recall / sensitivity", "Dari kelas positif aktual, porsi yang berhasil ditemukan. Relevan saat false negative mahal."],
  ["ROC-AUC", "Kemampuan memisahkan kelas pada berbagai threshold; tidak menunjukkan kalibrasi probabilitas."],
  ["Confusion matrix", "Prediksi aktual vs prediksi; melihat kelas yang sering tertukar + false positive/false negative."],
  ["R²", "Proporsi varians yang dijelaskan model pada evaluasi ini; bisa negatif; bukan error dalam satuan target."],
  ["RMSE", "Akar rata-rata error kuadrat; sensitif terhadap error besar; satuan sama dengan target."],
  ["MAE", "Rata-rata error absolut; lebih mudah dibaca + kurang sensitif outlier; satuan target."],
  ["MAPE", "Error persentase rata-rata; hati-hati target mendekati/nol atau nilai negatif."],
  ["Prediksi vs aktual", "Membandingkan nilai regresi + selisih; cari pola bias/outlier + range."],
  ["CV score", "Estimasi performa pada fold training; perlu test holdout + validasi eksternal."],
  ["Feature importance", "Impurity + permutation untuk eksplorasi; korelasi/impurity tidak otomatis kausalitas."],
];

export default function MetricsDocsPage() {
  return (
    <ContentPage
      title="Metrik + cara membaca hasil"
      description="Pilih metrik sesuai tujuan + kondisi data; periksa evaluasi independen sebelum memutuskan output baik."
      eyebrow="Metrik"
    >
      <DocSection title="Klasifikasi">
        <ul className="list-disc space-y-2 pl-5">
          <li>Model utama diurutkan berdasarkan <strong>F1-score weighted</strong>. F1 tinggi perlu dicek per kelas, khususnya kelas minoritas.</li>
          <li>Confusion matrix menunjukkan kelas yang bertukar. Accuracy tinggi pada data imbalance tidak otomatis model berguna.</li>
          <li>ROC-AUC + probabilitas perlu kalibrasi terpisah jika probabilitas dipakai untuk keputusan.</li>
          <li>Threshold klasifikasi perlu disesuaikan dengan cost false positive/false negative; metric default tidak selalu metric bisnis.</li>
        </ul>
      </DocSection>

      <DocSection title="Regresi">
        <ul className="list-disc space-y-2 pl-5">
          <li>Model utama diurutkan berdasarkan <strong>R²</strong>. R² harus dibaca bersama RMSE/MAE + satuan + rentang + error per kelompok.</li>
          <li>RMSE menghukum error besar; MAE menunjukkan error tipikal; MAPE perlu hati-hati target nol/negatif.</li>
          <li>Cek baseline sederhana, outlier, bias, prediksi di luar rentang, error pada subgroup + data baru.</li>
        </ul>
      </DocSection>

      <DocSection title="Semua metrik">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead><tr className="border-b border-ink-200"><th className="p-3">Metrik</th><th className="p-3">Cara membaca</th></tr></thead>
            <tbody>
              {METRICS.map(([name, description]) => (
                <tr key={name} className="border-b border-ink-100"><td className="p-3 font-bold text-ink-900">{name}</td><td className="p-3 leading-relaxed text-ink-600">{description}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection title="Validasi bertingkat">
        <ol className="list-decimal space-y-2 pl-5">
          <li>Test holdout pada data yang tidak dipakai memilih model + tuning.</li>
          <li>CV pada data training untuk stabilitas + hyperparameter bila mode optimasi.</li>
          <li>Validasi eksternal pada periode/domain/data baru sebelum production.</li>
          <li>Monitoring setelah deployment + rollback; performa historis tidak menjamin performa masa depan.</li>
        </ol>
        <p><Link href="/docs">Kembali ke panduan</Link> atau <Link href="/#algoritma">ringkasan metrik</Link>.</p>
      </DocSection>

      <Callout title="Jangan berhenti di satu angka">
        Selalu lihat confusion matrix/prediksi vs aktual, feature importance, data quality, subgroup, baseline, leakage, dan
        reproducibility. Penjelasan metrik tidak sama dengan kausalitas atau dampak bisnis.
      </Callout>
    </ContentPage>
  );
}
