import Link from "next/link";
import type { Metadata } from "next";
import { Callout, ContentPage, DocList, DocSection } from "@/components/content-page";
import { canonicalUrlWithSlash } from "@/lib/site";

export const metadata: Metadata = {
  title: "Format dataset + checklist",
  description:
    "Checklist CSV/XLSX AutoML Studio: header, target, minimal 18 baris, 50 MB, 100.000 baris, sheet pertama, missing value, data leakage.",
  alternates: { canonical: canonicalUrlWithSlash("/docs/dataset") },
};

export default function DatasetDocsPage() {
  return (
    <ContentPage
      title="Siapkan dataset tabular yang benar"
      description="Preprocessing otomatis membantu, tetapi kualitas data, target, dan validasi harus disiapkan dengan benar."
      eyebrow="Dataset"
    >
      <DocSection title="Format yang didukung">
        <DocList
          items={[
            ".csv atau .xlsx. .xls lama perlu disimpan ulang sebagai .xlsx atau CSV.",
            "Ukuran maksimal 50 MB. Jika melebihi, pecah dataset, sampling, atau kurangi kolom.",
            "Maksimal 100.000 baris. Source dapat memotong sampai 100.000 dengan peringatan; disarankan mulai di bawah 20.000 untuk kenyamanan browser.",
            "Minimal 18 baris data untuk memulai training; jumlah ini tidak menjamin kualitas model.",
            "Header jelas + nilai per baris; kolom kosong diabaikan; duplicate header diperbaiki dengan suffix.",
            "Satu kolom target. Fitur relevan tidak boleh memuat target atau kolom kosong.",
            "Excel (.xlsx): hanya sheet pertama yang dibaca; gabungkan/siapkan sheet terpisah di luar aplikasi.",
            "CSV disarankan UTF-8; source memiliki fallback Windows-1252; pisahkan koma/titik koma/format angka secara konsisten.",
          ]}
        />
      </DocSection>

      <DocSection title="Target + jenis tugas">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Klasifikasi:</strong> target berisi kelas/kategori, contoh <code>setosa</code>, <code>survived</code>, <code>yes</code>; kelas terlalu jarang perlu digabung/dibuang/ditambah contoh.</li>
          <li><strong>Regresi:</strong> target numerik; kolom teks, ID, atau kategori tidak cocok untuk regresi.</li>
          <li><strong>Kolom numerik:</strong> angka dapat memiliki missing; format angka harus konsisten. Kolom kategorikal berisi teks/kategori.</li>
          <li><strong>Kolom datetime:</strong> terdeteksi untuk preview; pastikan representasi sesuai kebutuhan model; tanggal saja tidak otomatis menjadi time series.</li>
          <li><strong>Kolom kosong:</strong> tidak bisa menjadi target; kolom kosong + kolom target diabaikan untuk fitur.</li>
        </ul>
      </DocSection>

      <DocSection title="Checklist kualitas + mencegah data leakage">
        <DocList
          items={[
            "Periksa missing value, nilai kosong, noise, duplikat, kategori typo, nilai ekstrem, kelas imbalance.",
            "Target benar + definisi kelas/regression target dijelaskan.",
            "Jangan memasukkan kolom id, nomor indeks, nomor baris, atau kolom yang terlalu mirip target.",
            "Jangan memasukkan fitur yang hanya diketahui setelah outcome terjadi; periksa target leakage.",
            "Pastikan preprocessing di pipeline, bukan di-fit menggunakan data uji; AutoML Studio mencoba melakukan pipeline ini.",
            "Periksa train/test split masuk akal; distribusi test baru tetap perlu validasi eksternal.",
            "Fitur sensitif, data pribadi, data medis, keuangan, atau rahasia perlu izin + review privasi + keamanan.",
            "Sample data untuk latihan tidak boleh berisi data pribadi pengguna lain.",
          ]}
        />
      </DocSection>

      <DocSection title="Sample + template">
        <p>
          <Link href="/templates/automl-studio-template.csv" download>Unduh template CSV</Link>. Template hanya struktur awal;
          ganti kolom/fitur + target + nilai dengan data Anda sendiri, lalu periksa minimal 18 baris. Sample Iris, Titanic, Tips tersedia di studio.
        </p>
        <pre><code>{`fitur_numerik,fitur_kategori,target
1.2,A,kelas_1
3.4,B,kelas_2
...`}</code></pre>
      </DocSection>

      <Callout title="Penting" tone="warning">
        Data lokal di browser mengurangi upload, tetapi tidak menghilangkan kebutuhan review privasi. Jangan memasukkan data
        sensitif tanpa izin. Pertama kali melatih, runtime/library diunduh dari CDN; permintaan tersebut tidak memuat dataset.
      </Callout>
    </ContentPage>
  );
}
