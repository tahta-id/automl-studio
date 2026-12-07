import Link from "next/link";
import type { Metadata } from "next";
import { ContentPage, DocSection } from "@/components/content-page";
import { canonicalUrlWithSlash } from "@/lib/site";

export const metadata: Metadata = {
  title: "Changelog AutoML Studio",
  description: "Riwayat perubahan website, konten, aksesibilitas, SEO, docs, privacy, trust, onboarding.",
  alternates: { canonical: canonicalUrlWithSlash("/changelog") },
};

export default function ChangelogPage() {
  return (
    <ContentPage title="Changelog" description="Catatan perubahan pada branch ini dan versi proyek." eyebrow="Rilis">
      <DocSection title="Unreleased">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Complete data output + choose output model</strong>; <code>bestKey</code> otomatis vs <code>outputKey</code> user; klik model; metric + feature importance + prediction + processed data; export + PDF + generated code + clustering memakai model terpilih.</li>
          <li>Dataset diproses lengkap + output CSV <code>data_diproses.csv</code>; raw + actual + prediction + confidence/selisih/cluster + processed numeric + scaling + one-hot; <code>export_processed_csv</code>.</li>
          <li><strong>Clustering task type</strong> + <strong>12 model clustering</strong>; tanpa target; k; preprocessing; intrinsic metrics; cluster sizes + noise + assignment + prediksi + ekspor kode/PDF/model/CSV + paket lengkap.</li>
          <li>Katalog scikit-learn single-output klasifikasi + regresi diperluas dari 18 ke <strong>85 model: 39 + 46</strong>, + clustering = <strong>97 total</strong>; <code>Semua</code> tersedia; default tetap kandidat cepat.</li>
          <li>Halaman <Link href="/docs/ml-landscape">Machine Learning Landscape</Link> memuat daftar model + kategori yang belum termasuk + scope.</li>
          <li>Koreksi daftar 18 model: 8 klasifikasi + 10 regresi + nama actual.</li>
          <li>Koreksi output <code>.pkl</code> → <code>model.joblib</code>, <code>predict_model.py</code>, generated packages + FAQ commands.</li>
          <li>Samakan privasi: pemrosesan lokal + runtime/library CDN + cache + localStorage tema + session retention.</li>
          <li>Tambah checklist dataset + production + metric + troubleshooting + panduan Python + reproducibility.</li>
          <li>Tambah audience + contoh output + template + sample klasifikasi/regresi + proof screenshot.</li>
          <li>Perbaiki klaim hardcoded ilustrasi + turunkan production overclaim + samakan domain kanonik.</li>
          <li>Tambah SEO <code>canonical</code>, <code>metadataBase</code>, OG/Twitter image + sitemap + robots + manifest + apple icon + JSON-LD.</li>
          <li>Aksesibilitas: heading order + closed mobile menu + skip link + contrast + range focus + reduced motion checks.</li>
          <li>Footer/header: docs + examples + privacy + changelog + contributing + repository + contact + license status.</li>
        </ul>
      </DocSection>

      <DocSection title="1.0.0">
        <p>
          Versi <code>package.json</code> proyek 1.0.0. Fitur baseline AutoML klasifikasi/regresi + preprocessing + evaluasi + prediksi +
          ekspor kode/PDF/model/prediksi + sample + tema + responsif. Riwayat rilis sebelumnya tidak tersedia di repo.
        </p>
      </DocSection>

      <DocSection title="Kebijakan changelog">
        <p>
          Catat perubahan user-facing + keamanan + privasi + output format + reproducibility. Lihat <Link href="/contributing">kontribusi</Link>.
        </p>
      </DocSection>
    </ContentPage>
  );
}
