import Link from "next/link";
import type { Metadata } from "next";
import { Callout, ContentPage, DocList, DocSection } from "@/components/content-page";
import { CONTACT_EMAIL, canonicalUrlWithSlash } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privasi data, CDN, localStorage, dan keamanan",
  description:
    "AutoML Studio memproses dataset di browser; penjelasan data lokal, runtime CDN, cache, session, theme, retention, dan batas privasi.",
  alternates: { canonical: canonicalUrlWithSlash("/privacy") },
};

export default function PrivacyPage() {
  return (
    <ContentPage
      title="Privasi data + pemrosesan lokal"
      description="Ringkasan jujur tentang apa yang tetap di perangkat, apa yang diunduh, apa yang disimpan, dan apa yang perlu kamu periksa."
      eyebrow="Privasi"
    >
      <DocSection title="Klaim inti">
        <p>
          Dataset yang kamu pilih, preprocessing, training machine learning, prediksi manual, prediksi test, evaluasi, dan ekspor
          berjalan di browser. <strong>Tidak ada server aplikasi yang menerima upload dataset.</strong> Tidak ada antrean cloud
          atau penyimpanan dataset server. Data pengguna tidak disimpan setelah tab ditutup; dataset + model sesi di memori hilang.
        </p>
        <p>
          Website homepage + sampel + engine diunduh dari host situs. Sample dataset diproses lokal. Preferensi tema disimpan di
          browser, tetapi data target/fitur + hasil session tidak ditulis ke localStorage.
        </p>
      </DocSection>

      <DocSection title="Apa yang perlu internet + CDN?">
        <p>
          Pemrosesan lokal tidak berarti tanpa internet sama sekali. Pada pelatihan pertama, browser perlu mengambil runtime
          Pyodide + packages dari <strong>CDN cdn.jsdelivr.net</strong>. Paket yang perlu diunduh mencakup Pyodide, scikit-learn,
          pandas, NumPy, SciPy, dan joblib. <code>automl_core.py</code> diunduh dari situs AutoML Studio.
        </p>
        <DocList
          items={[
            "Permintaan CDN adalah permintaan download runtime/library; tidak menyertakan dataset Anda.",
            "Dataset, target, model, prediksi, dan output tidak ditambahkan ke URL, body, header aplikasi, query, atau analytics.",
            "Setelah cache browser tersedia, penggunaan berikutnya lebih cepat; offline penuh tidak dijamin.",
            "CDN + hosting provider menerima metadata jaringan normal untuk request, seperti IP/request headers sesuai ketentuan provider; klaim ini perlu diperiksa pada provider.",
            "Jika organisasi melarang CDN, gunakan deployment sendiri dengan runtime + library yang di-host sendiri + review keamanan.",
          ]}
        />
      </DocSection>

      <DocSection title="Penyimpanan lokal + cache + retention">
        <DocList
          items={[
            "localStorage: key `automl-studio-theme` + `tahta-id-portfolio-theme`, nilai `light`, `dark`, atau `system`; hanya preferensi tema; key kedua dipakai bersama portofolio.",
            "Browser cache dapat menyimpan runtime/library + website assets; penghapusan cache browser dapat membersihkan; cache provider terpisah.",
            "Dataset, model, prediksi, report session tidak disimpan di server; hilang saat tab ditutup/reload/reset/engine idle sesuai session.",
            "File yang kamu unduh + file export tetap di lokasi download kamu; siapa pun dengan akses ke file tersebut dapat membacanya.",
            "Data sensitif perlu review izin + kebijakan organisasi + hapus dataset upload dari perangkat + hapus export jika tidak perlu.",
          ]}
        />
      </DocSection>

      <DocSection title="Telemetry + analytics">
        <p>
          Source aplikasi tidak menampilkan analytics/telemetry pihak ketiga pada pemeriksaan repo. Tetap verifikasi deployment
          production + browser extension + hosting logs. Jangan menambahkan analytics tanpa update halaman ini + consent sesuai
          ketentuan. Pesan error dari library tidak perlu memuat data; jangan membagikan screenshot/log yang memuat data sensitif.
        </p>
      </DocSection>

      <DocSection title="Keamanan output + model">
        <DocList
          items={[
            "Joblib serialization dapat memuat objek Python berbahaya; hanya `joblib.load()` artifact dari sumber tepercaya + aman.",
            "Model + dataset hasil ekspor perlu dikelola seperti artifact sensitif jika berisi informasi; sharing model perlu review privasi.",
            "Generated code + PDF + CSV perlu dihapus jika berisi data sensitif + tidak diperlukan.",
            "Pemrosesan lokal mengurangi exposure ke server aplikasi, tetapi tidak menghilangkan kewajiban izin, keamanan perangkat + review data.",
            "Jangan memasukkan password, API key, secret, data pribadi/medis/finansial, atau data perusahaan tanpa izin.",
          ]}
        />
      </DocSection>

      <DocSection title="Untuk pengguna organisasi">
        <p>
          Periksa policy privasi + keamanan + CDN + retention + akses perangkat + incident response. Untuk data regulated,
          gunakan deployment sendiri/offline + approval + sanitization + review. Lihat <Link href="/docs">panduan</Link>.
        </p>
      </DocSection>

      <DocSection title="Kontak privasi">
        <p>
          Pertanyaan non-sensitif dapat dikirim ke <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Jangan mengirim
          dataset sensitif pada email. Alamat + ketentuan formal perlu diverifikasi oleh pemilik produk sebelum production.
        </p>
      </DocSection>

      <Callout title="Ringkasan paling pendek">
        Data tidak diunggah ke server aplikasi; pemrosesan di browser; runtime + library pertama kali diunduh dari CDN; tema
        disimpan lokal; session + model hilang; output yang sudah diunduh tetap ada; perlu review privasi + keamanan sendiri.
      </Callout>
    </ContentPage>
  );
}
