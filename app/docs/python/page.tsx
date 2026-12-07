import Link from "next/link";
import type { Metadata } from "next";
import { Callout, ContentPage, DocList, DocSection } from "@/components/content-page";
import { canonicalUrlWithSlash } from "@/lib/site";

export const metadata: Metadata = {
  title: "Kode Python + model.joblib + PDF",
  description:
    "Cara menjalankan output AutoML Studio: train_model.py, predict_model.py, requirements, model.joblib, CSV, PDF, reproducibility.",
  alternates: { canonical: canonicalUrlWithSlash("/docs/python") },
};

const FILES = [
  ["train_model.py", "Training reproducible + perbandingan model + final pipeline + model.joblib; seed random state disimpan."],
  ["predict_model.py", "Contoh load model + contoh_input.json + predict satu baris; fungsi predict() dapat diimpor."],
  ["requirements.txt", "Dependency minimum; pin versi untuk reproducibility production; scikit-learn >=1.8 sesuai generated requirement."],
  ["README.md", "Dataset, target, tugas, model terbaik, metrik, perintah, isi paket + reproducibility notes."],
  ["dataset.csv", "Dataset yang dipakai; berisi data asli; jangan share jika sensitif."],
  ["contoh_input.json", "Contoh satu baris input + kolom fitur; nilai kosong dapat diimputasi jika valid."],
  ["model_comparison.csv", "Leaderboard + metrik + hyperparameter + train time per kandidat."],
  ["feature_importance.csv", "Kontribusi fitur untuk eksplorasi; periksa processed feature + kausalitas."],
  ["hasil_analisis.json", "Metadata + metrik + preprocessing + hasil lengkap."],
  ["model_card.md", "Tujuan, data, performa, batas, reproducibility, risiko + rekomendasi pemakaian."],
  ["model_manifest.json", "Snapshot konfigurasi + preprocessing + metric + versi + artifacts."],
  ["model.joblib", "Bundle pipeline + model + task + target + features + numeric/categorical + classes + sklearn version; paket lengkap/standalone."],
  ["prediksi_data_uji.csv", "Prediksi test + aktual + keyakinan/selisih; paket lengkap/standalone."],
  ["data_diproses.csv", "Raw + actual + prediction + keyakinan/selisih + semua kolom preprocessing numeric + scaling + one-hot untuk model output terpilih."],
  ["riwayat_prediksi.csv", "History prediksi manual; paket lengkap."],
  ["laporan_model.pdf", "Laporan multi-halaman; paket lengkap atau ekspor PDF standalone."],
];

export default function PythonDocsPage() {
  return (
    <ContentPage
      title="Pakai kode Python, model, prediksi, dan laporan"
      description="Ekspor output AutoML Studio, jalankan secara reproducible di komputer lokal, dan periksa model card + batas."
      eyebrow="Ekspor"
    >
      <DocSection title="Paket kode Python vs paket lengkap">
        <p>
          <strong>Paket kode Python ZIP</strong> berisi 11 file training + reproducibility. <strong>Paket lengkap</strong> menambahkan
          PDF, prediksi test + history + model; nama <code>CATATAN_EKSPOR.txt</code> dapat muncul jika sebagian export session sudah tidak aktif.
        </p>
        <p>Ekspor <code>model.joblib</code>, <code>prediksi_data_uji.csv</code>, atau <code>laporan_model.pdf</code> standalone tetap tersedia di Studio.</p>
      </DocSection>

      <DocSection title="Cara menjalankan">
        <pre><code>{`# Python 3.10+
python -m venv .venv
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
# macOS/Linux: source .venv/bin/activate

pip install -r requirements.txt
python train_model.py
python predict_model.py

# atau prediksi dari JSON lain:
python predict_model.py contoh_input.json`}</code></pre>
        <p>
          Jika hanya mengunduh <code>model.joblib</code>, kamu perlu <code>predict_model.py</code>, <code>contoh_input.json</code>, dan dependency; <code>train_model.py</code>
          hanya diperlukan jika ingin melatih ulang. <code>model.joblib</code> harus dimuat hanya dari sumber tepercaya.
        </p>
      </DocSection>

      <DocSection title="Isi paket">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead><tr className="border-b border-ink-200"><th className="p-3">File</th><th className="p-3">Fungsi</th></tr></thead>
            <tbody>{FILES.map(([name, description]) => <tr key={name} className="border-b border-ink-100"><td className="p-3 font-mono font-bold text-ink-900">{name}</td><td className="p-3 leading-relaxed text-ink-600">{description}</td></tr>)}</tbody>
          </table>
        </div>
      </DocSection>

      <DocSection title="Reproducibility + versioning">
        <DocList
          items={[
            "Simpan dataset version + data hash + target + features + preprocessing + hyperparameters + random_state.",
            "Pin Python + pandas + numpy + scikit-learn + joblib + OS relevan; generated requirements minimum perlu di-lock.",
            "Jalankan train_model.py + predict_model.py pada environment bersih + test output; test generated code pada data baru.",
            "Version model + kode + data + metric; simpan model card + manifest + test result; rollback + artifact backup.",
            "Perbedaan versi scikit-learn/Python + joblib serialization perlu diperiksa; jangan asumsi .joblib kompatibel semua versi.",
            "Output dari browser scikit-learn 1.8.0/Pyodide perlu ditest ulang jika environment lokal berbeda.",
          ]}
        />
      </DocSection>

      <DocSection title="PDF + prediksi CSV">
        <p>
          PDF memuat ringkasan dataset, leaderboard, grafik, confusion matrix/prediksi vs aktual, feature importance, evaluasi,
          prediksi, metodologi, catatan + batasan sesuai kondisi. Prediksi CSV memuat nilai aktual + prediksi + keyakinan/selisih;
          itu bukan pengganti validasi independen.
        </p>
      </DocSection>

      <Callout title="Production readiness">
        Lihat <code>model_card.md</code>, peringatan generated <code>model_manifest.json</code>, checklist production di website. Perlu external validation,
        monitoring, drift, rollback, security + privacy review. Lihat <Link href="/privacy">privasi + keamanan</Link>.
      </Callout>
    </ContentPage>
  );
}
