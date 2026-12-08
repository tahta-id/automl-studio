# AutoML Studio

**No-code machine learning langsung di browser.** Unggah dataset CSV/XLSX, bandingkan
**97 algoritma** klasifikasi, regresi + clustering secara otomatis
(**39 klasifikasi + 46 regresi + 12 clustering**), lakukan prediksi manual atau
cluster assignment, lalu unduh **kode Python siap jalan**, **model `.joblib`**,
**prediksi CSV / clustering assignments**, **dataset + processed data output**, dan **laporan PDF multi-halaman**.
Seluruh pemrosesan berjalan di perangkat Anda — tidak ada backend, tidak ada
unggahan data ke server.

> Bahasa antarmuka: **Bahasa Indonesia**.

---

## Keunggulan

- 🔒 **Privasi utama** — data Anda tidak pernah meninggalkan perangkat. Tidak ada
  server, tidak ada telemetry data, tidak ada antrean cloud.
- 🧠 **AutoML nyata** — mesin scikit-learn (1.8.0) via Pyodide WebAssembly di Web Worker.
  - Klasifikasi (39 model): Logistic Regression; Decision Tree; Random Forest; Gradient Boosting;
    SVM; KNN; Naive Bayes (Gaussian/Bernoulli/Multinomial/Complement); LDA/QDA; Ridge/Logistic CV;
    SGD; Perceptron; Passive Aggressive; LinearSVC; NuSVC; Nearest Centroid; Radius Neighbors;
    Gaussian Process; MLP; Extra Tree/Extra Trees; scikit-learn Gradient Boosting; AdaBoost; Bagging;
    Voting; Stacking; One-vs-Rest/One-vs-One/Output-Code; Calibrated; Self-Training; Label Propagation;
    Label Spreading; Dummy.
  - Clustering (12 model): KMeans; MiniBatchKMeans; BisectingKMeans; DBSCAN; HDBSCAN; OPTICS;
    MeanShift; Agglomerative; Spectral; BIRCH; GaussianMixture; AffinityPropagation.
  - Regresi (46 model): Linear; Ridge + CV; Lasso + CV + LARS + LARS-CV + LARS-IC; ElasticNet + CV;
    LARS + CV; Orthogonal Matching Pursuit + CV; Bayesian Ridge; ARD; Huber; RANSAC; Theil-Sen;
    Passive Aggressive; SGD; Poisson; Gamma; Tweedie; Quantile; Kernel Ridge; SVR; NuSVR; LinearSVR;
    Decision Tree; Random Forest; Extra Tree/Extra Trees; Gradient Boosting; scikit-learn Gradient Boosting;
    AdaBoost; Bagging; Voting; Stacking; Gaussian Process; MLP; KNN; Radius Neighbors; CCA; PLS; Dummy.
- 🧹 **Preprocessing otomatis** — deteksi tipe kolom, imputasi median/modus,
  one-hot encoding kategori, `StandardScaler`, pembersihan missing value, dan
  penanganan kelas langka.
- 📊 **Evaluasi rigor** — pembagian stratified train/test 80/20, cross-validation
  adaptif, skor utama F1-weighted (klasifikasi) / R² (regresi), metrik lengkap,
  confusion matrix, kurva prediksi vs aktual, dan **feature importance**
  (impurity + permutation).
- 🎛️ **Mode Otomatis vs Optimasi** — mode standar cepat, atau *grid search* +
  pemilihan hiperparameter otomatis (mode Optimasi).
- ✍️ **Prediksi manual** — form mengetik variabel secara manual, kelas + probabilitas,
  interval perkiraan (regresi), dan riwayat prediksi.
- 📦 **Ekspor lengkap** —
  - **PDF** multi-halaman (sampul, dataset, preprocessing, leaderboard, analisis
    model, evaluasi, prediksi, metodologi, catatan),
  - **ZIP kode Python** (11 file): `train_model.py`, `predict_model.py`,
    `requirements.txt`, `README.md`, `dataset.csv`, `contoh_input.json`,
    `model_comparison.csv`, `feature_importance.csv`, `hasil_analisis.json`,
    `model_card.md`, `model_manifest.json`,
  - **Paket lengkap** (15 file): 11 file di atas + `laporan_model.pdf`,
    `prediksi_data_uji.csv`, `riwayat_prediksi.csv`, `model.joblib`.
- 📱 **Responsif** — teruji di desktop & mobile, keyboard, reduced-motion.
- 🌗 **Tema Terang / Gelap / Sistem** — tombol tema di header; `Sistem` mengikuti
  `prefers-color-scheme` perangkat, warna teks/kontras menyesuaikan; pilihan disimpan
  lokal (`localStorage`, key `tahta-id-portfolio-theme`; fallback + sinkronisasi `automl-studio-theme`; portofolio memakai key yang sama), anti flash, reload mengingat pilihan.
- 🌐 **Static export** — hasil build `out/` bisa di-host di mana saja
  (GitHub Pages, Netlify, Vercel, S3, …).

## Tumpukan Teknologi

| Lapisan | Teknologi |
| --- | --- |
| Framework | Next.js 16.4.6 (App Router, `output: "export"`, Turbopack) |
| UI | React 19.3.1, TypeScript 5.9.3, Tailwind CSS 3.4.17 |
| Mesin ML | **Pyodide 314.0.8**, scikit-learn 1.8.0, pandas 3.0.2, NumPy 2.4.6, SciPy, joblib (WebAssembly) |
| Browser worker | Web Worker **module** + antrean request + pembatalan (`MLClient`) |
| State | Zustand 5.1.0 |
| Grafik | Recharts 3.11.3 |
| Ekspor PDF | jsPDF 4.2.1 + jspdf-autotable |
| Ekspor ZIP | JSZip 3.10.2 |
| Data | PapaParse 5.7.1, read-excel-file 9.3.20 |
| Notifikasi | Sonner |
| Ikon | lucide-react |

## Memulai

```bash
npm install
npm run dev        # http://localhost:3000
```

**Python lokal (opsional, untuk menjalankan kode hasil ekspor & tes mesin):**

```bash
python -m venv .venv
.venv\Scripts\python.exe -m pip install scikit-learn pandas numpy joblib openpyxl
```

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | Build produksi static export → `out/`, plus perbaikan nama file RSC (`scripts/fix-export-segments.cjs`) |
| `npm run start` | Server statis sederhana untuk `out/` (port 3100; `PORT`, `MOUNT_PREFIX` opsional) |
| `npm run serve` | Alias `npm run start` |
| `npm run test:core` | Tes mesin ML `public/py/automl_core.py` dengan `.venv` lokal (Iris, Titanic, Tips, mode Optimasi) |

> **Catatan koneksi:** antarmuka dan dataset contoh sepenuhnya lokal, tetapi mesin
> Pyodide + paket scikit-learn/pandas/numpy diunduh **sekali** dari CDN
> (`https://cdn.jsdelivr.net/pyodide/v314.0.8/full/`) saat pertama kali pelatihan.
> Pelatihan berikutnya memakai cache browser. Data Anda tetap tidak dikirim.

### Dataset contoh

- `/studio/?sample=iris` — klasifikasi (150 baris),
- `/studio/?sample=titanic` — klasifikasi dengan missing value & kategori (891 baris),
- `/studio/?sample=tips` — regresi (244 baris).

File di `public/samples/`. Batas unggahan: **50 MB**, **100.000 baris**, `.csv` / `.xlsx`
(sheet pertama).

## Kode Python hasil ekspor

Unduh ZIP, lalu:

```bash
pip install -r requirements.txt
python train_model.py        # latih ulang, simpan model.joblib, cetak leaderboard
python predict_model.py      # prediksi manual dari contoh_input.json (atau argumen sendiri)
```

`python predict_model.py contoh_input.json` juga didukung. Model tersimpan sebagai
`model.joblib` (pipeline preprocessing + estimator). `train_model.py` reproducible
(random_state konsisten).

## Struktur Proyek

```
app/                  Next.js App Router (landing + /studio)
components/           UI (landing, studio, ui primitives)
lib/
  automl_core...      (di public/py) mesin ML Python
  algorithms.ts       katalog 97 algoritma klasifikasi + regresi + clustering
  data.ts             parsing CSV/XLSX, inferensi kolom, rekomendasi konfigurasi
  ml-client.ts        klien worker Pyodide
  store.ts            state Zustand alur kerja
  generate-code.ts    generator kode Python (ZIP)
  generate-pdf.ts     generator laporan PDF
  types.ts / utils.ts
public/
  pyodide-worker.js   Web Worker module Pyodide
  py/automl_core.py   mesin AutoML Python
  samples/*.csv       dataset contoh
scripts/              tes unit & E2E, utilitas build/export
```

## Penjagaan Kualitas

```bash
npm run typecheck
npm run build
npm run test:core
```

Tes tambahan:

- **PDF**: `npx tsc lib/generate-pdf.ts lib/utils.ts lib/types.ts --outDir .tmp-gen/pdf --module commonjs --target ES2022 --moduleResolution node --esModuleInterop --skipLibCheck`
  lalu `node scripts/test_pdf_report.cjs <fixture.json> out.pdf`.
- **Kode Python hasil ekspor**: `node scripts/build_generated_project.cjs <fixture.json> <dir>`
  lalu jalankan `train_model.py` + `predict_model.py`.
- **E2E browser** (butuh Chrome + `npm i -D playwright-core` di `.tmp-playwright`, dan
  `npm run build` + `node scripts/serve_static.cjs`):
  - `BASE_URL=http://localhost:3100 node scripts/e2e_studio.cjs` (alur Iris penuh + ekspor),
  - `BASE_URL=http://localhost:3100 node scripts/e2e_flows.cjs` (unggah CSV/XLSX + regresi Tips; `.venv\Scripts\python.exe scripts/make_upload_fixtures.py`),
  - `node scripts/e2e_mobile.cjs` (audit responsif 390×844 + desktop),
  - `node scripts/check_nav.cjs` (navigasi client-side + prefetch).

## Deploy (hosting statis)

`npm run build` menghasilkan `out/`. Sajikan sebagai situs statis. Penting:

- Aktifkan **HTTPS**. Worker bersifat modul (`type: "module"`).
- Pastikan `public/py/automl_core.py` & `public/pyodide-worker.js` bisa diakses.
- Bangun di host target. Skrip `scripts/fix-export-segments.cjs` sudah menangani
  [bug static export Next.js di Windows](https://github.com/vercel/next.js/issues/92339)
  (nama file RSC bersarang vs datar).
- Di host yang tidak mengatur MIME `.js`/`.mjs`/`.wasm`, tambahkan header benar.
- **Base path**: bila situs tidak di `/`, build dengan `NEXT_PUBLIC_BASE_PATH=/REPO`; app
  memakai `basePath` + `withBasePath` untuk worker, `automl_core.py`, `samples`, `_next`,
  dan `next/link`. Kosong (`""`) untuk situs di root domain.
- `public/.nojekyll` ditambahkan supaya folder `_next/` tidak diabaikan Jekyll (GitHub Pages).

## Deploy ke GitHub Pages (siap push)

Sudah ada workflow `.github/workflows/deploy-pages.yml`. Tidak ada backend; **file input
sepenuhnya lokal** di browser (dataset tidak diunggah ke GitHub). Mesin Pyodide tetap
mengunduh paket scikit-learn dari CDN sekali saat pelatihan.

**Langkah manual:**

```powershell
npm ci
npm run typecheck
# Build untuk project page https://USERNAME.github.io/REPO :
$env:NEXT_PUBLIC_BASE_PATH="/REPO"; npm run build   # kosongkan untuk USERNAME.github.io root
# Lalu publish folder out/ (lihat di bawah).
```

**Cara termudah (otomatis):**

1. `git init`, commit, push ke repo GitHub.
2. Settings → Pages → **Source: GitHub Actions**.
3. Branch `main`. Workflow mendeteksi sendiri:
   - **Repo `USERNAME.github.io`** (root site) → `NEXT_PUBLIC_BASE_PATH=""`, publish `out/`.
   - **Repo project `REPO`** → `NEXT_PUBLIC_BASE_PATH="/REPO"`, publish `out/`.
4. Situs tersedia di `https://USERNAME.github.io/REPO/` (atau `https://USERNAME.github.io/`),
   studio di `.../studio/`, contoh `.../studio/?sample=iris`.

**Manual via `gh-pages` branch (opsional):**

```powershell
npm run build   # dengan NEXT_PUBLIC_BASE_PATH bila project page
# pastikan out/.nojekyll ikut
git subtree push --prefix out origin gh-pages   # atau publish out/ sebagai gh-pages
```

Catatan keamanan: HTTPS disediakan GitHub Pages; tidak ada secret yang dicommit; `.env*`
tidak dipush; **tidak ada server menerima data**; Pyodide + paket hanya diunduh dari CDN.
Worker bersifat modul, jadi `.js` harus disajikan `text/javascript`, dan `automl_core.py`
sebagai teks.

## Privasi, Kontribusi & Lisensi

Data diproses lokal di browser; mesin Pyodide + paket dimuat dari CDN. Tidak ada
backend aplikasi atau penyimpanan server data. Sampel dataset untuk demo.
Lihat halaman `/privacy`, `/docs`, `/examples`, `/changelog`, `/contributing`, `CONTRIBUTING.md`,
`SECURITY.md`, `CHANGELOG.md`, dan `CODE_OF_CONDUCT.md`.

**License status:** pemeriksaan repo saat ini belum menemukan `LICENSE`. Pemilik harus memilih
license + copyright sebelum klaim open source, redistribusi, kontribusi eksternal, atau reuse
disetujui. `package.json` `"private": true` bukan license. Jangan asumsikan MIT/Apache-2.0 tanpa
keputusan pemilik.
