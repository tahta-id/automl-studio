import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  Brain,
  Check,
  ChevronDown,
  CircleCheck,
  Code2,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Gauge,
  Layers,
  Lock,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Upload,
  Wand2,
  Zap,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  CLASSIFICATION_ALGORITHMS,
  CLUSTERING_ALGORITHMS,
  REGRESSION_ALGORITHMS,
} from "@/lib/algorithms";
import {
  canonicalUrlWithSlash,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_REPO_URL,
  SITE_URL,
} from "@/lib/site";
import { cn } from "@/lib/utils";

const CLASSIFICATION_COUNT = CLASSIFICATION_ALGORITHMS.length;
const REGRESSION_COUNT = REGRESSION_ALGORITHMS.length;
const CLUSTERING_COUNT = CLUSTERING_ALGORITHMS.length;
const TOTAL_ALGORITHMS = CLASSIFICATION_COUNT + REGRESSION_COUNT;
const GRAND_TOTAL_ALGORITHMS = TOTAL_ALGORITHMS + CLUSTERING_COUNT;

const LEADERBOARD = [
  { name: "Gradient Boosting", score: 96.4, color: "#f59e0b", best: true },
  { name: "Random Forest", score: 95.1, color: "#10b981" },
  { name: "Support Vector Machine", score: 94.3, color: "#ec4899" },
  { name: "Logistic Regression", score: 91.7, color: "#6366f1" },
];

const FEATURES = [
  {
    icon: Upload,
    title: "Upload & deteksi otomatis",
    description:
      "Tarik file CSV atau Excel, dan biarkan sistem membaca tipe kolom, missing value, serta menebak target yang tepat.",
    accent: "bg-brand-50 text-brand-600 ring-brand-100",
    tag: "CSV · XLSX",
  },
  {
    icon: Brain,
    title: `${GRAND_TOTAL_ALGORITHMS} model tersedia`,
    description:
      `${CLASSIFICATION_COUNT} klasifikasi + ${REGRESSION_COUNT} regresi + ${CLUSTERING_COUNT} clustering. Pada satu sesi, bandingkan kandidat sesuai jenis tugas.`,
    accent: "bg-amber-50 text-amber-600 ring-amber-100",
    tag: "AutoML",
  },
  {
    icon: Wand2,
    title: "Preprocessing otomatis",
    description:
      "Imputasi missing value, encoding kategori, scaling, split data, dan cross-validation sudah diurus sistem.",
    accent: "bg-violet-50 text-violet-600 ring-violet-100",
    tag: "scikit-learn",
  },
  {
    icon: SlidersHorizontal,
    title: "Prediksi manual",
    description:
      "Form prediksi dibuat otomatis dari dataset. Untuk klasifikasi lihat kelas + probabilitas; untuk regresi lihat nilai prediksi dan interval perkiraan.",
    accent: "bg-sky-50 text-sky-600 ring-sky-100",
    tag: "Real-time",
  },
  {
    icon: Code2,
    title: "Download kode Python",
    description:
      "Dapatkan train_model.py, predict_model.py, requirements, dataset, contoh input, perbandingan model, dan model card dalam paket ZIP reproducible.",
    accent: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    tag: ".py + .zip",
  },
  {
    icon: FileText,
    title: "Laporan PDF profesional",
    description:
      "Ekspor ringkasan dataset, perbandingan model, confusion matrix, feature importance, dan hasil prediksi.",
    accent: "bg-rose-50 text-rose-600 ring-rose-100",
    tag: "Multi-halaman",
  },
];

const STEPS = [
  {
    icon: Upload,
    title: "Upload data",
    text: "Pilih CSV/Excel atau mulai dari dataset contoh yang sudah tersedia.",
  },
  {
    icon: SlidersHorizontal,
    title: "Atur target",
    text: "Tentukan kolom yang ingin diprediksi dan pilih fitur yang relevan.",
  },
  {
    icon: Zap,
    title: "Latih otomatis",
    text: "Semua kandidat sesuai jenis tugas berjalan dengan cross-validation dan progress real-time.",
  },
  {
    icon: BarChart3,
    title: "Bandingkan hasil",
    text: "Lihat leaderboard, metrik, confusion matrix, dan fitur paling berpengaruh.",
  },
  {
    icon: Download,
    title: "Prediksi & ekspor",
    text: "Isi form manual, unduh kode Python, laporan PDF, prediksi CSV, dan model.",
  },
];

const CLASSIFICATION = CLASSIFICATION_ALGORITHMS.map((algorithm) => algorithm.name);
const REGRESSION = REGRESSION_ALGORITHMS.map((algorithm) => algorithm.name);

const FAQS = [
  {
    q: "Apakah data saya aman?",
    a: "Dataset, preprocessing, training, dan prediksi diproses di dalam browser Anda melalui WebAssembly; tidak ada file dataset yang diunggah ke server. Pertama kali melatih model, browser perlu internet untuk mengunduh mesin + library dari CDN, tetapi permintaan tersebut tidak memuat dataset. Setelah tab ditutup, dataset dan model sesi hilang. Preferensi tema disimpan lokal. Jangan memasukkan data sensitif tanpa izin; pemrosesan lokal tidak otomatis menghilangkan kewajiban privasi.",
  },
  {
    q: "Format dan ukuran dataset apa yang didukung?",
    a: "CSV dan Excel (.xlsx), maksimal 50 MB dan 100.000 baris. Minimal 18 baris data untuk memulai training; untuk kenyamanan browser disarankan mulai di bawah 20.000 baris. Dataset harus memiliki header + kolom target; regresi membutuhkan target numerik; Excel membaca sheet pertama. File .xls perlu disimpan ulang sebagai .xlsx. Dataset lebih besar dapat dipotong sampai 100.000 baris dengan peringatan. Lihat checklist dataset.",
  },
  {
    q: "Apakah saya perlu bisa coding atau statistik?",
    a: "Tidak untuk membuat baseline. Sistem membantu mendeteksi jenis kolom, menyiapkan missing value, encoding, scaling, memilih kandidat, evaluasi, dan menjelaskan metrik. Tetap perlu memeriksa kualitas data, target yang tepat, data leakage, class imbalance, dan interpretasi. Penggunaan hasil di production memerlukan validasi independen.",
  },
  {
    q: "Bagaimana cara memakai hasil training di komputer saya?",
    a: "Klasifikasi/regresi: paket ZIP berisi train_model.py + predict_model.py + requirements + dataset + contoh + perbandingan + feature importance + model card + manifest; jalankan pip install -r requirements.txt, python train_model.py, python predict_model.py. Clustering: paket berisi train_clustering.py + predict_clustering.py + clustering_assignments + metrics + model card + manifest; jalankan python train_clustering.py + python predict_clustering.py. Model dapat diunduh sebagai model.joblib. Butuh Python 3.10+ + dependency kompatibel.",
  },
  {
    q: "Kenapa training pertama terasa lama?",
    a: "Ada tiga bagian: browser mengunduh Pyodide + scikit-learn + pandas + NumPy + SciPy + joblib dari CDN (sekitar 15–30 detik pada koneksi normal pada engine, tidak termasuk training), engine dimuat, lalu semua kandidat dilatih + cross-validation. Setelah cache tersedia pelatihan berikutnya lebih cepat. WebAssembly biasanya lebih lambat dari Python native; dataset besar atau device mobile perlu kesabaran.",
  },
  {
    q: "Browser, internet, dan performa apa yang direkomendasikan?",
    a: "Gunakan browser modern dengan WebAssembly + Web Worker module + HTTPS; Chrome/Edge/Firefox/Safari versi terbaru perlu diuji pada versi proyek. Internet diperlukan untuk memuat runtime CDN pertama kali; offline penuh tidak dijamin. RAM dan dataset berpengaruh. CSV/XLSX di atas 20.000 baris sebaiknya dikurangi/sampling; batas keras tetap 50 MB + 100.000 baris.",
  },
  {
    q: `Apakah semua ${GRAND_TOTAL_ALGORITHMS} model masuk dalam "semua jenis machine learning"?`,
    a: `${GRAND_TOTAL_ALGORITHMS} adalah jumlah model tersedia: ${CLASSIFICATION_COUNT} klasifikasi + ${REGRESSION_COUNT} regresi scikit-learn single-output + ${CLUSTERING_COUNT} clustering, bukan semua jenis ML. Multi-output/chain, multi-task, multi-label, anomaly detection, recommendation, ranking, time series, NLP, computer vision, audio, reinforcement learning, online/streaming production training, causal inference, dan deep learning frameworks memerlukan pipeline + data + output berbeda.`,
  },
  {
    q: "Apakah bisa untuk gambar, teks, atau deep learning?",
    a: `Belum. AutoML Studio mendukung klasifikasi + regresi + clustering data tabular. Scikit-learn MLP adalah neural network kecil untuk data tabular, bukan CNN/RNN/Transformer atau deep learning framework. Gambar, teks, audio, time series, multi-output, anomaly detection + jenis clustering khusus (mis. clustering gambar/teks) memerlukan pipeline + infrastruktur berbeda.`,
  },
  {
    q: "Apakah hasil prediksi + clustering bisa diunduh?",
    a: "Bisa. Klasifikasi/regresi memiliki prediksi data uji CSV + nilai aktual + keyakinan/selisih + history. Clustering memiliki clustering_assignments CSV + cluster + metrics + cluster sizes + noise. PDF + kode reproducible + model.joblib + paket lengkap tersedia.",
  },
  {
    q: "Apakah hasilnya siap production?",
    a: "Tidak otomatis. Output membantu baseline reproducible, presentasi, latihan, skripsi, dan eksplorasi. Untuk production, lakukan validasi eksternal, test pada data baru, monitoring drift/error, versioning, rollback, keamanan, review privasi, pinning environment, dan review manusia. Lihat checklist production.",
  },
  {
    q: "Kalau training gagal atau output tidak muncul?",
    a: "Periksa internet/CDN, format + ukuran + header, minimal 18 baris, target + tipe data, kolom kosong, kelas terlalu jarang, memori, browser, dan console. File .xls/.xlsx rusak perlu disimpan ulang; .xls lama menjadi .xlsx. Lihat troubleshooting atau kirim pertanyaan non-sensitif.",
  },
];

function HeroDashboard() {
  return (
    <div className="relative mx-auto w-full max-w-[570px]">
      <div className="absolute -inset-x-10 -inset-y-8 -z-10 rounded-[40px] bg-gradient-to-br from-brand-300/35 via-violet-300/25 to-sky-200/30 blur-3xl" />
      <div className="absolute right-10 top-16 -z-10 h-40 w-40 rounded-full bg-amber-200/40 blur-3xl" />

      <p className="mb-3 text-center text-[11px] font-semibold text-ink-500">
        Contoh ilustrasi output pada dataset Iris; angka bukan hasil untuk data Anda.
      </p>

      <div className="relative transition-transform duration-500 lg:rotate-[1.3deg] lg:hover:rotate-0" aria-hidden="true">
        <div className="rounded-[28px] border border-white/80 bg-white/70 p-2 shadow-lift backdrop-blur-xl">
          <div className="overflow-hidden rounded-[21px] border border-ink-200/80 bg-white">
            <div className="flex items-center gap-2 border-b border-ink-100 bg-ink-50/70 px-4 py-3">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <div className="ml-2 flex flex-1 items-center gap-1.5 rounded-md border border-ink-200/70 bg-white px-2.5 py-1 text-[9px] font-medium text-ink-500">
                <Lock className="h-2.5 w-2.5 text-emerald-500" />
                {SITE_URL.replace(/^https?:\/\//, "").replace(/\/$/, "")}/studio
              </div>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-800">
                lokal
              </span>
            </div>

            <div className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-ink-500">
                    Perbandingan model
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-ink-900">Dataset Iris · Klasifikasi</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-emerald-500" />
                  Contoh output
                </span>
              </div>

              <div className="mt-3.5 rounded-2xl bg-gradient-to-br from-ink-900 via-ink-900 to-brand-950 p-4 text-white shadow-lg">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 ring-1 ring-white/15">
                      <Trophy className="h-4 w-4 text-amber-300" />
                    </span>
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-brand-200/80">
                        Model terbaik
                      </p>
                      <p className="text-sm font-bold">Gradient Boosting</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-extrabold leading-none tracking-tight">96.4<span className="text-base text-brand-200">%</span></p>
                    <p className="mt-1 text-[9px] font-medium text-brand-200/70">F1-score</p>
                  </div>
                </div>
                <div className="mt-3.5 grid grid-cols-3 gap-2">
                  {[
                    ["Accuracy", "96.7%"],
                    ["ROC-AUC", "0.994"],
                    ["CV Score", "95.8%"],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg bg-white/[0.06] px-2 py-1.5 ring-1 ring-white/10">
                      <p className="text-[8px] font-medium uppercase tracking-wide text-white/45">{label}</p>
                      <p className="text-[11px] font-bold text-white/95">{value}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {LEADERBOARD.map((model) => (
                  <div key={model.name} className="flex items-center gap-2.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: model.color }}
                    />
                    <span className="w-[118px] shrink-0 truncate text-[10px] font-semibold text-ink-700 sm:w-[132px]">
                      {model.name}
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(4, ((model.score - 86) / 14) * 100)}%`,
                          backgroundColor: model.color,
                          opacity: model.best ? 1 : 0.65,
                        }}
                      />
                    </div>
                    <span className="w-9 text-right text-[10px] font-bold tabular-nums text-ink-700">
                      {model.score}%
                    </span>
                    {model.best && (
                      <span className="hidden rounded bg-amber-50 px-1 py-0.5 text-[8px] font-bold text-amber-700 sm:inline">
                        BEST
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-brand-200 bg-brand-50/50 px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-brand-600" />
                  <p className="text-[10px] font-semibold text-brand-900">
                    Laporan dan kode Python siap diunduh
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[9px] font-bold text-brand-700">
                  Ekspor <ArrowRight className="h-2.5 w-2.5" />
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute -right-4 -top-5 hidden animate-float items-center gap-2 rounded-xl border border-white bg-white/95 px-3 py-2 shadow-lift backdrop-blur sm:flex lg:-right-9">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-rose-50 text-rose-600">
            <FileText className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-[10px] font-bold text-ink-900">laporan_model.pdf</p>
            <p className="text-[8px] font-medium text-emerald-600">PDF multi-halaman · contoh</p>
          </div>
        </div>

        <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-xl border border-white bg-white/95 px-3 py-2 shadow-lift backdrop-blur sm:flex lg:-left-10">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
            <Code2 className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-[10px] font-bold text-ink-900">train_model.py</p>
            <p className="text-[8px] font-medium text-ink-500">+ predict_model.py + requirements.txt</p>
          </div>
          <CircleCheck className="ml-1 h-3.5 w-3.5 text-emerald-500" />
        </div>
      </div>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" ? "mx-auto text-center" : "text-left")}>
      <span className="eyebrow">
        <Sparkles className="h-3 w-3" />
        {eyebrow}
      </span>
      <h2 className="mt-4 text-balance text-3xl font-extrabold tracking-tight text-ink-900 sm:text-[40px] sm:leading-[1.12]">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-pretty text-[15px] leading-relaxed text-ink-500">{description}</p>
      )}
    </div>
  );
}

const SOFTWARE_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: SITE_NAME,
      url: canonicalUrlWithSlash("/"),
      inLanguage: "id",
      description: SITE_DESCRIPTION,
    },
    {
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      url: canonicalUrlWithSlash("/"),
      description: SITE_DESCRIPTION,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web browser",
      softwareVersion: "1.0.0",
      inLanguage: "id",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      codeRepository: SITE_REPO_URL,
      screenshot: `${SITE_URL}/screenshots/results-iris.png`,
      image: `${SITE_URL}/og-automl-studio.png`,
      featureList: [
        `${CLASSIFICATION_COUNT} model klasifikasi + ${REGRESSION_COUNT} model regresi + ${CLUSTERING_COUNT} model clustering`,
        "Preprocessing otomatis",
        "Cross-validation + evaluasi + intrinsic clustering metrics",
        "Prediksi manual + prediksi CSV",
        "Ekspor kode Python reproducible",
        "Ekspor model joblib",
        "Laporan PDF",
        "Pemrosesan data di browser",
      ],
    },
  ],
};

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SOFTWARE_SCHEMA) }}
      />
      <SiteHeader />

      <main id="main-content" className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden pb-16 pt-14 sm:pb-24 sm:pt-20">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-grid-faint bg-[size:42px_42px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,black,transparent)]" />
          <div className="container-page grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-8">
            <div className="animate-fade-up">
              <span className="eyebrow">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                </span>
                AutoML untuk semua orang
              </span>

              <h1 className="mt-5 text-balance text-[40px] font-extrabold leading-[1.06] tracking-[-0.035em] text-ink-900 sm:text-[58px] lg:text-[62px]">
                Dari dataset ke model,{" "}
                <span className="text-gradient">tanpa satu baris kode.</span>
              </h1>

              <p className="mt-5 max-w-xl text-pretty text-[15px] leading-[1.75] text-ink-500 sm:text-base">
                Upload CSV atau Excel, bandingkan <strong className="font-semibold text-ink-700">{GRAND_TOTAL_ALGORITHMS} model</strong>{" "}
                klasifikasi/regresi/clustering ({CLASSIFICATION_COUNT} + {REGRESSION_COUNT} + {CLUSTERING_COUNT}; kandidat per sesi tergantung tugas), lalu prediksi,
                unduh model <strong className="font-semibold text-ink-700">.joblib</strong>, kode Python reproducible,
                prediksi CSV, dan laporan PDF. Pemrosesan data tetap di browser; mesin/library
                pertama kali diunduh dari CDN, dataset tidak diunggah.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link href="/studio" className={buttonVariants({ size: "lg", className: "group" })}>
                  Mulai Sekarang
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/studio?sample=iris"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  <Play className="h-4 w-4 fill-brand-600 text-brand-600" />
                  Coba dataset Iris
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold text-ink-500">
                {["Tanpa coding", "Tanpa registrasi", "Gratis"].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                    {item}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3 w-3 text-emerald-600" />
                  Data tetap di perangkat
                </span>
              </div>
            </div>

            <div className="animate-fade-up [animation-delay:120ms]">
              <HeroDashboard />
            </div>
          </div>
        </section>

        {/* Trust strip */}
        <section className="border-y border-ink-200/70 bg-white/50">
          <div className="container-page grid grid-cols-2 divide-x divide-ink-200/70 sm:grid-cols-4">
            {[
              { icon: Boxes, value: String(GRAND_TOTAL_ALGORITHMS), label: "algoritma siap pakai" },
              { icon: Gauge, value: "5", label: "langkah mudah" },
              { icon: ShieldCheck, value: "100%", label: "diproses lokal" },
              { icon: Download, value: "4", label: "format ekspor" },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-center gap-3 px-4 py-6">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                  <item.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-lg font-extrabold leading-none tracking-tight text-ink-900">{item.value}</p>
                  <p className="mt-1 text-[10px] font-medium text-ink-500">{item.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Audience + onboarding */}
        <section className="scroll-mt-24 py-20 sm:py-28">
          <div className="container-page grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div>
              <SectionHeading
                align="left"
                eyebrow="Untuk siapa?"
                title={<>Mulai tanpa coding, <span className="text-gradient">tetap periksa hasilnya.</span></>}
                description="AutoML Studio cocok untuk baseline, pembelajaran, eksplorasi data, dan reproducible analysis; bukan pengganti validasi production."
              />
              <div className="mt-7 flex flex-wrap gap-2">
                <Link href="/templates/automl-studio-template.csv" className={buttonVariants({ variant: "outline", size: "sm" })} download>
                  Unduh template CSV
                </Link>
                <Link href="/examples" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  Lihat contoh output
                </Link>
                <Link href="/docs" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  Buka panduan
                </Link>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Mahasiswa & dosen", "Belajar klasifikasi/regresi, preprocessing, metrik, PDF, dan pipeline scikit-learn."],
                ["Analis data", "Buat baseline cepat, bandingkan kandidat, ekspor CSV/PDF/model + kode reproducible."],
                ["Peneliti", "Eksplorasi data tabular, lihat feature importance + model card, siapkan eksperimen lanjutan."],
                ["Pemilik usaha", "Eksplorasi CSV sederhana dengan privasi lokal; validasi keputusan bisnis secara terpisah."],
                ["Developer", "Dapatkan kode Python, requirements, contoh input, model.joblib, dan panduan pemakaian."],
                ["Pengajar", "Siapkan demo sample Iris/Titanic/Tips + template dataset + checklist interpretasi."],
              ].map(([title, description]) => (
                <article key={title} className="rounded-2xl border border-ink-200/80 bg-white p-5 shadow-card">
                  <h3 className="text-sm font-extrabold text-ink-900">{title}</h3>
                  <p className="mt-2 text-[12px] leading-relaxed text-ink-500">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="fitur" className="scroll-mt-24 py-20 sm:py-28">
          <div className="container-page">
            <SectionHeading
              eyebrow="Kenapa AutoML Studio"
              title={<>Semua yang Anda butuhkan, <span className="text-gradient">tanpa ribet.</span></>}
              description="Dari pemeriksaan data hingga ekspor hasil akhir, setiap langkah yang biasanya memakan ratusan baris kode kini cukup beberapa klik."
            />

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature, index) => (
                <article
                  key={feature.title}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl border border-ink-200/80 bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift",
                    index === 0 && "sm:col-span-2 lg:col-span-1",
                  )}
                >
                  <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br from-brand-50 to-transparent opacity-0 transition group-hover:opacity-100" />
                  <div className="flex items-start justify-between">
                    <span className={cn("grid h-11 w-11 place-items-center rounded-xl ring-1", feature.accent)}>
                      <feature.icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-ink-50 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-ink-500">
                      {feature.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[15px] font-extrabold text-ink-900">{feature.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-ink-500">{feature.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="cara-kerja" className="relative scroll-mt-24 overflow-hidden bg-ink-950 py-20 text-white sm:py-28">
          <div className="pointer-events-none absolute inset-0 bg-grid-faint bg-[size:48px_48px] opacity-[0.07]" />
          <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-[720px] -translate-x-1/2 rounded-full bg-brand-600/20 blur-[120px]" />
          <div className="container-page relative">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">
                <Zap className="h-3 w-3" />
                Lima langkah
              </span>
              <h2 className="mt-4 text-balance text-3xl font-extrabold tracking-tight sm:text-[40px] sm:leading-[1.12]">
                Dari upload sampai ekspor, <span className="text-brand-300">dalam satu alur.</span>
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-ink-300">
                Anda tidak perlu menyiapkan environment, menghitung metrik manual, atau menulis
                pipeline scikit-learn. Fokus saja pada data dan pertanyaan yang ingin dijawab.
              </p>
            </div>

            <div className="mt-14 grid gap-4 md:grid-cols-5">
              {STEPS.map((step, index) => (
                <div key={step.title} className="relative">
                  {index < STEPS.length - 1 && (
                    <div className="absolute left-[calc(50%+28px)] top-7 hidden h-px w-[calc(100%-24px)] bg-gradient-to-r from-white/25 to-white/5 md:block" />
                  )}
                  <div className="relative flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur transition hover:border-brand-400/40 hover:bg-white/[0.06]">
                    <div className="flex items-center justify-between">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500/90 to-violet-600/90 text-white shadow-lg shadow-brand-950/40">
                        <step.icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-[10px] font-bold text-white/25">
                        0{index + 1}
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-bold text-white">{step.title}</h3>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-ink-500">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 sm:flex-row">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/20">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">Privasi bukan fitur tambahan.</p>
                  <p className="text-[11px] text-ink-500">Tidak ada API untuk memproses data; tidak ada upload; tidak ada biaya server. Runtime + library pertama kali diunduh dari CDN.</p>
                </div>
              </div>
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-300 transition hover:text-white"
              >
                Coba sekarang <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Checklists + metrics */}
        <section className="scroll-mt-24 border-y border-ink-200/70 bg-white/50 py-20 sm:py-28">
          <div className="container-page grid gap-10 lg:grid-cols-3">
            <div>
              <span className="eyebrow"><Check className="h-3 w-3" /> Checklist</span>
              <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-ink-900">Siapkan data benar-benar siap</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-500">
                Preprocessing otomatis membantu, tetapi kualitas data + target tetap keputusan manusia.
              </p>
              <Link href="/docs/dataset" className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-700">
                Panduan dataset <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <article className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
              <h3 className="text-sm font-extrabold text-ink-900">Format & target</h3>
              <ul className="mt-4 space-y-2.5 text-[12px] leading-relaxed text-ink-600">
                {[
                  "CSV/XLSX, header jelas, satu kolom target, sheet pertama untuk Excel.",
                  "Minimal 18 baris; disarankan di bawah 20.000; maksimal 50 MB + 100.000 baris.",
                  "Klasifikasi: target kelas valid; regresi: target numerik.",
                  "Pilih fitur relevan; jangan memasukkan kolom bocor/ID/fitur yang membocorkan target.",
                  "Periksa missing value, kategori kotor, kelas terlalu jarang, duplikat, dan class imbalance.",
                  "CSV UTF-8 disarankan; .xls dan sheet lain perlu diubah; data sensitif jangan dimasukkan tanpa izin.",
                ].map((item) => (
                  <li key={item} className="flex gap-2"><Check className="mt-0.5 h-3 w-3 shrink-0 text-brand-600" /><span>{item}</span></li>
                ))}
              </ul>
            </article>
            <article className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
              <h3 className="text-sm font-extrabold text-ink-900">Cara membaca hasil</h3>
              <div className="mt-4 space-y-3 text-[12px] leading-relaxed text-ink-600">
                <p><strong>Klasifikasi:</strong> F1-score utama <strong>F1 weighted</strong>, accuracy, precision, recall, ROC-AUC bila tersedia, confusion matrix. F1 lebih berguna saat kelas tidak seimbang.</p>
                <p><strong>Regresi:</strong> R² utama, RMSE, MAE, MAPE bila target tidak memuat nol, prediksi vs aktual. RMSE lebih sensitif ke error besar; MAE lebih mudah dibaca.</p>
                <p><strong>Validasi:</strong> test holdout + CV pada data training; CV score bukan pengganti test eksternal. Model terbaik mengikuti metrik utama pada evaluasi ini, bukan kebenaran universal.</p>
                <p><strong>Feature importance:</strong> bantu eksplorasi, bukan kausalitas; source mencatat impurity + permutation pada repo.</p>
                <Link href="/docs/metrics" className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700">Semua metrik <ArrowRight className="h-3 w-3" /></Link>
              </div>
            </article>
          </div>
        </section>

        {/* Algorithms */}
        <section id="algoritma" className="scroll-mt-24 py-20 sm:py-28">
          <div className="container-page">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div>
                <SectionHeading
                  align="left"
                  eyebrow="Mesin AutoML"
                  title={<>Satu dataset, <span className="text-gradient">banyak kandidat model.</span></>}
                  description="Setiap algoritma dilatih dan dievaluasi dengan data uji yang sama. Sistem memilih pemenang berdasarkan metrik utama, sehingga keputusan tidak bergantung pada tebakan."
                />
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Trophy className="h-4 w-4 text-amber-500" />
                      <p className="text-xs font-bold text-ink-900">Klasifikasi</p>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-ink-500">
                      F1-score, accuracy, precision, recall, ROC-AUC, dan confusion matrix.
                    </p>
                  </div>
                  <div className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-sky-500" />
                      <p className="text-xs font-bold text-ink-900">Regresi</p>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-ink-500">
                      R², RMSE, MAE, MAPE, serta grafik prediksi vs nilai aktual.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-brand-100 bg-gradient-to-b from-brand-50/80 to-white p-5 shadow-card">
                  <div className="flex items-center justify-between">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-brand-100">
                      <Layers className="h-4 w-4" />
                    </span>
                    <Badge variant="brand">{CLASSIFICATION_COUNT} model</Badge>
                  </div>
                  <h3 className="mt-4 text-sm font-extrabold text-ink-900">Klasifikasi</h3>
                  <ul className="mt-3 space-y-1.5">
                    {CLASSIFICATION.map((name) => (
                      <li key={name} className="flex items-center gap-2 text-[11px] font-medium text-ink-600">
                        <Check className="h-3 w-3 text-brand-500" strokeWidth={2.5} />
                        {name}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-sky-100 bg-gradient-to-b from-sky-50/80 to-white p-5 shadow-card sm:translate-y-6">
                  <div className="flex items-center justify-between">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-sky-600 shadow-sm ring-1 ring-sky-100">
                      <BarChart3 className="h-4 w-4" />
                    </span>
                    <Badge variant="info">{REGRESSION_COUNT} model</Badge>
                  </div>
                  <h3 className="mt-4 text-sm font-extrabold text-ink-900">Regresi</h3>
                  <ul className="mt-3 space-y-1.5">
                    {REGRESSION.map((name) => (
                      <li key={name} className="flex items-center gap-2 text-[11px] font-medium text-ink-600">
                        <Check className="h-3 w-3 text-sky-500" strokeWidth={2.5} />
                        {name}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Outputs */}
        <section id="hasil" className="scroll-mt-24 overflow-hidden border-y border-ink-200/70 bg-white/50 py-20 sm:py-28">
          <div className="container-page grid gap-12 lg:grid-cols-2 lg:items-center">
            <div className="min-w-0">
              <SectionHeading
                align="left"
                eyebrow="Hasil akhir"
                title={<>Bukan cuma akurasi. <br className="hidden sm:block" /><span className="text-gradient">Siap dipakai.</span></>}
                description="Setiap sesi menghasilkan aset yang bisa langsung Anda gunakan untuk tugas, presentasi, skripsi, atau lanjut ke produksi."
              />
              <ul className="mt-7 space-y-3.5">
                {[
                  ["Kode Python reproducible", "train_model.py + predict_model.py, requirements, dataset, contoh input, perbandingan, model card + manifest."],
                  ["Laporan PDF multi-halaman", "Ringkasan dataset, leaderboard, grafik, confusion matrix, dan feature importance."],
                  ["Model .joblib & prediksi CSV", "Simpan pipeline + model terlatih dan unduh hasil prediksi pada data uji, lengkap dengan aktual + keyakinan/selisih."],
                  ["Form prediksi interaktif", "Isi nilai variabel; klasifikasi menampilkan kelas + probabilitas, regresi menampilkan nilai + interval."],
                ].map(([title, description]) => (
                  <li key={title} className="flex gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    <div>
                      <p className="text-[13px] font-bold text-ink-900">{title}</p>
                      <p className="mt-0.5 text-[12px] leading-relaxed text-ink-500">{description}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap gap-2">
                {[
                  { icon: FileSpreadsheet, label: "CSV" },
                  { icon: Code2, label: "Python" },
                  { icon: FileText, label: "PDF" },
                  { icon: Database, label: "Joblib" },
                ].map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-ink-600 shadow-sm"
                  >
                    <item.icon className="h-3 w-3 text-brand-500" />
                    {item.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative min-w-0">
              <div className="absolute -inset-6 -z-10 rounded-[32px] bg-gradient-to-br from-brand-100/70 via-white to-sky-100/70 blur-2xl" />
              <div className="overflow-hidden rounded-2xl border border-ink-200 bg-[#0b1120] p-1 shadow-lift">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-rose-400/80" />
                    <span className="h-2 w-2 rounded-full bg-amber-400/80" />
                    <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
                  </div>
                  <span className="font-mono text-[9px] text-white/60">predict_model.py</span>
                  <span className="rounded bg-emerald-400/10 px-1.5 py-0.5 text-[8px] font-bold text-emerald-300">CUPLIKAN</span>
                </div>
                <p className="px-5 pt-4 text-[10px] leading-relaxed text-white/50">
                  Cuplikan singkat, bukan skrip lengkap. Paket ZIP memuat versi siap jalan + requirements + contoh input.
                </p>
                <pre className="overflow-x-auto p-5 font-mono text-[10.5px] leading-[1.9] text-white/75 sm:text-[11px]">{`import joblib
import pandas as pd

bundle = joblib.load("model.joblib")
pipeline = bundle["pipeline"]
features = bundle["features"]

# Buat satu baris dengan nilai yang sesuai.
row = pd.DataFrame([{...}], columns=features)
print(pipeline.predict(row)[0])`}</pre>
              </div>

              <div className="mt-4 rounded-2xl border border-ink-200 bg-white p-4 shadow-card">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-500 ring-1 ring-rose-100">
                    <FileText className="h-5 w-5" />
                  </span>
                  <div className="flex-1">
                    <p className="text-xs font-extrabold text-ink-900">Laporan Analisis Model</p>
                    <p className="text-[10px] text-ink-500">Contoh ilustrasi · Dataset Iris · Gradient Boosting · PDF multi-halaman</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-800">
                    Contoh ilustrasi
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {["96.4% F1", "0.994 AUC", "Top 5 fitur"].map((item) => (
                    <div key={item} className="rounded-lg bg-ink-50 px-2 py-1.5 text-center text-[9px] font-bold text-ink-600">
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Production readiness */}
        <section className="scroll-mt-24 border-y border-ink-200/70 bg-ink-50/60 py-20">
          <div className="container-page">
            <SectionHeading
              eyebrow="Batas penting"
              title="Output reproducible ≠ otomatis siap production"
              description="Gunakan AutoML Studio untuk baseline + insight + reproducibility. Sebelum penggunaan penting, lakukan validasi independen."
            />
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Evaluasi independen", "Test pada data baru + periode/domain lain; periksa leakage; baseline; calibration; threshold; fairness; worst-case."],
                ["Monitoring & rollback", "Drift; error; anomaly; performance; alert; version model + data + code; backup + rollback; incident plan."],
                ["Reproducibility", "Pin Python + dependency; simpan random state; environment; dataset version; feature pipeline; generated artifacts; test generated code."],
                ["Keamanan & privasi", "Review data sensitif; akses; model sharing; joblib hanya dari sumber tepercaya; secret; retention; security review."],
                ["Kualitas target & data", "Class imbalance; noise; missingness; target leakage; label quality; distribution shift; subgroup error; business cost."],
                ["Review manusia", "Keputusan berdampak perlu review; metric tidak sama dengan dampak; dokumentasi; owner; support; monitoring."],
              ].map(([title, description]) => (
                <article key={title} className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
                  <h3 className="text-sm font-extrabold text-ink-900">{title}</h3>
                  <p className="mt-2 text-[12px] leading-relaxed text-ink-500">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Privacy */}
        <section id="privasi" className="scroll-mt-24 py-16">
          <div className="container-page">
            <div className="relative overflow-hidden rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50 via-white to-brand-50/50 px-6 py-9 sm:px-10">
              <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-emerald-200/40 blur-3xl" />
              <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="flex gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
                    <Lock className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-extrabold tracking-tight text-ink-900">
                      Data Anda tidak pernah meninggalkan perangkat ini.
                    </h3>
                    <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-ink-500">
                      Model machine learning + pemrosesan dataset berjalan di browser melalui
                      WebAssembly. Tidak ada server aplikasi, antrean cloud, atau penyimpanan data;
                      dataset + model sesi hilang saat tab ditutup. Penggunaan pertama perlu internet
                      untuk mengunduh runtime + library dari CDN; permintaan CDN tidak memuat dataset.
                      <Link href="/privacy" className="ml-1 font-semibold text-brand-700 hover:text-brand-900">Privasi lengkap</Link>
                    </p>
                  </div>
                </div>
                <Link
                  href="/studio"
                  className={buttonVariants({ variant: "secondary", className: "shrink-0" })}
                >
                  Mulai dengan aman
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 pb-20 sm:pb-28">
          <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionHeading
                align="left"
                eyebrow="Pertanyaan umum"
                title={<>Masih ragu? <span className="text-gradient">Kami jawab.</span></>}
                description="Hal-hal yang paling sering ditanyakan sebelum mulai menggunakan AutoML Studio."
              />
              <div className="mt-6 rounded-xl border border-ink-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-bold text-ink-900">Punya pertanyaan lain?</p>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
                  Buka studio dan coba langsung dengan dataset contoh. Tidak perlu daftar.
                </p>
                <Link href="/studio?sample=iris" className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-brand-700">
                  Coba dataset Iris <ArrowRight className="h-3 w-3" />
                </Link>
                <div className="mt-4 space-y-2 border-t border-ink-100 pt-3">
                  {[
                    ["/docs/dataset", "Checklist dataset"],
                    ["/docs/metrics", "Metrik + interpretasi"],
                    ["/docs/python", "Kode Python + model"],
                    ["/docs/troubleshooting", "Troubleshooting"],
                    ["/privacy", "Privasi + CDN"],
                  ].map(([href, label]) => (
                    <Link key={href} href={href} className="block text-[11px] font-semibold text-ink-600 hover:text-brand-700">{label}</Link>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {FAQS.map((faq) => (
                <details
                  key={faq.q}
                  className="group rounded-xl border border-ink-200 bg-white px-5 py-4 shadow-sm transition open:border-brand-200 open:shadow-card"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13px] font-bold text-ink-900">
                    {faq.q}
                    <ChevronDown className="h-4 w-4 shrink-0 text-ink-500 transition-transform duration-300 group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-[12.5px] leading-relaxed text-ink-500">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="pb-20 sm:pb-24">
          <div className="container-page">
            <div className="relative overflow-hidden rounded-[28px] bg-ink-950 px-6 py-14 text-center text-white sm:px-12 sm:py-16">
              <div className="pointer-events-none absolute inset-0 bg-grid-faint bg-[size:40px_40px] opacity-[0.08]" />
              <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-[600px] -translate-x-1/2 rounded-full bg-brand-600/30 blur-[100px]" />
              <div className="relative mx-auto max-w-2xl">
                <span className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-200">
                  <Sparkles className="h-3 w-3" />
                  Gratis · tanpa registrasi
                </span>
                <h2 className="mt-5 text-balance text-3xl font-extrabold tracking-tight sm:text-[44px] sm:leading-[1.08]">
                  Siap mengubah data menjadi <span className="text-brand-300">model?</span>
                </h2>
                <p className="mx-auto mt-4 max-w-lg text-[14px] leading-relaxed text-ink-300">
                  Mulai dari dataset contoh atau file Anda sendiri. Dalam beberapa menit,
                  Anda sudah punya model, laporan, dan kode Python.
                </p>
                <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                  <Link
                    href="/studio"
                    className={buttonVariants({ size: "lg", className: "bg-white text-ink-900 shadow-xl hover:bg-brand-50" })}
                  >
                    Buka AutoML Studio
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/studio?sample=titanic"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 text-[15px] font-semibold text-white transition hover:bg-white/10"
                  >
                    <Database className="h-4 w-4" />
                    Coba Titanic
                  </Link>
                </div>
                <p className="mt-4 text-[10px] font-medium text-ink-500">
                  CSV / XLSX · Maks 50 MB · 100% diproses di browser
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
