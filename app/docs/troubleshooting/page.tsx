import Link from "next/link";
import type { Metadata } from "next";
import { ContentPage, DocSection } from "@/components/content-page";
import { CONTACT_EMAIL, canonicalUrlWithSlash, SITE_REPO_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Troubleshooting AutoML Studio",
  description:
    "Solusi error upload, training, CDN, CSV/XLSX, target, memori, browser, generated Python, session, PDF, dan ekspor.",
  alternates: { canonical: canonicalUrlWithSlash("/docs/troubleshooting") },
};

const ISSUES = [
  {
    title: "Gagal memuat mesin Python dari CDN",
    checks: [
      "Periksa internet; CDN cdn.jsdelivr.net tidak terblokir; HTTPS aktif.",
      "Coba reload + retry; periksa VPN/firewall/content blocker + cache browser.",
      "Pertama kali download runtime perlu waktu; jangan asumsi offline penuh.",
      "Periksa console error jaringan + status CDN; browser modern + Web Worker module.",
    ],
  },
  {
    title: "File tidak dapat dibaca / format tidak didukung",
    checks: [
      "Gunakan `.csv` atau `.xlsx`; `.xls`, gambar, PDF, JSON lain tidak didukung.",
      "Pastikan file tidak kosong, tidak corrupt, header + minimal satu baris data, target kolom ada.",
      "Simpan `.xls` sebagai `.xlsx`; siapkan sheet pertama; perbaiki delimiter + encoding; coba UTF-8 CSV.",
      "Maksimal 50 MB; pecah file; hapus kolom tidak perlu; Excel formulas + sheets lain perlu diekspor menjadi nilai + sheet pertama.",
    ],
  },
  {
    title: "Dataset terlalu kecil / terlalu besar",
    checks: [
      "Minimal 18 baris data; tambah contoh valid.",
      "Maksimal 100.000 baris; app dapat memotong; pecah/sampling.",
      "Disarankan di bawah 20.000 baris untuk kenyamanan; 50 MB file size tetap batas keras.",
      "Jika model gagal karena kelas terlalu jarang, tambah contoh + kurangi kelas + periksa split.",
    ],
  },
  {
    title: "Target atau fitur bermasalah",
    checks: [
      "Pilih satu kolom target; jangan masukkan target sebagai fitur.",
      "Regresi membutuhkan target numerik; klasifikasi target kelas valid.",
      "Hapus kolom kosong + kolom `id` + fitur bocor.",
      "Kelas minoritas + missing + kategori kotor perlu perbaikan; target leakage membuat skor bagus tetapi model tidak berguna.",
    ],
  },
  {
    title: "Training terlalu lambat / kehabisan memori",
    checks: [
      "Loading runtime pertama kali + CV + banyak model + dataset besar + SVM/KNN/grid search perlu waktu.",
      "Kurangi kandidat + CV folds + fitur + baris; sampling; mode cepat; tutup tab lain + kurangi RAM.",
      "WebAssembly lebih lambat dari Python native; mobile + jaringan + browser perlu diuji.",
      "Gagal memori perlu reload + kurangi data; jangan turunkan batas aplikasi.",
    ],
  },
  {
    title: "Hasil tidak muncul / prediksi gagal",
    checks: [
      "Tunggu progress selesai + status engine; periksa error per model karena satu kandidat bisa gagal sementara kandidat lain lanjut.",
      "Pastikan model terbaik tersedia + engine masih aktif + session belum reset + input sesuai kolom + tipe data.",
      "Kolom numerik tidak valid akan diimputasi hanya jika valid pipeline; kategori kosong dapat diimputasi.",
      "Session + model hilang saat tab ditutup; model in-memory perlu diunduh + training ulang jika engine idle/mati.",
    ],
  },
  {
    title: "Kode Python generated gagal",
    checks: [
      "Python 3.10+; install requirements; versi pandas/numpy/scikit-learn/joblib kompatibel.",
      "Jalankan dari folder hasil ekspor agar `model.joblib`, `contoh_input.json`, `dataset.csv` ditemukan.",
      "Urutan `pip install -r requirements.txt`, `python train_model.py`, `python predict_model.py`.",
      "Jika hanya model diunduh, sediakan `predict_model.py`, `contoh_input.json`, dependency; atau train ulang.",
      "Check scikit-learn version + joblib serialization + trusted source + generated error terakhir.",
    ],
  },
  {
    title: "PDF / ZIP / CSV ekspor gagal",
    checks: [
      "Pastikan training selesai + report + dataset session masih ada + engine tidak reset.",
      "Disk + browser download permission + popup blocker + storage memory.",
      "`CATATAN_EKSPOR.txt` pada paket lengkap berarti model/prediksi tidak dapat diambil; ikuti instruksi di dalamnya.",
      "Export PDF tidak memerlukan server; data tetap di browser; file output dapat disimpan + dibuka di PDF reader.",
    ],
  },
];

export default function TroubleshootingPage() {
  return (
    <ContentPage
      title="Troubleshooting"
      description="Periksa error dari upload sampai ekspor. Jangan membagikan dataset, password, API key, atau informasi sensitif pada laporan issue."
      eyebrow="Bantuan"
    >
      <DocSection title="Checklist awal">
        <ol className="list-decimal space-y-2 pl-5">
          <li>Baca pesan error di halaman + console browser.</li>
          <li>Periksa internet, format, ukuran, header, target, jumlah baris + kolom.</li>
          <li>Coba dataset contoh Iris/Titanic/Tips untuk memisahkan data problem vs app problem.</li>
          <li>Reload hanya setelah download/export penting tidak sedang berjalan; session akan hilang.</li>
        </ol>
      </DocSection>

      {ISSUES.map((issue) => (
        <DocSection key={issue.title} title={issue.title}>
          <ul className="list-disc space-y-2 pl-5">
            {issue.checks.map((check) => <li key={check}>{check}</li>)}
          </ul>
        </DocSection>
      ))}

      <DocSection title="Butuh bantuan?">
        <p>
          Lihat <Link href="/#faq">FAQ</Link>, <Link href="/docs">panduan</Link>, atau repository GitHub{" "}
          <a href={SITE_REPO_URL} rel="noreferrer">{SITE_REPO_URL}</a>. Kirim email ke{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> atau issue repository, tetapi sertakan versi browser, OS,
          langkah reproduksi, pesan error + contoh data sintetis—jangan kirim dataset sensitif.
        </p>
      </DocSection>
    </ContentPage>
  );
}
