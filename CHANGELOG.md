# Changelog

## Unreleased

### Complete data output + selectable output model

- Results tidak hanya model terbaik + kualitas; setiap model sekarang dapat dipilih sebagai **model output**.
- Klik salah satu model di leaderboard; detail + metric + feature importance + confusion matrix + predictions + hyperparameter + processed data mengikuti model terpilih.
- `outputKey` memisahkan **model terbaik otomatis** (`bestKey`) vs **model output pengguna**.
- `selectOutputModel(key)` melatih ulang + memfinalisasi model terpilih + memuat `testPreview`, feature importance, hyperparameter, model artifact + `modelSizeKb`.
- Hasil prediksi **lengkap** pada data uji untuk model terpilih; actual + predicted + confidence/keyakinan + error/selisih; processed test + processed columns.
- Ekspor kode/PDF/model/predictions/processed + paket lengkap memakai **model output terpilih**, bukan selalu model terbaik.
- `export_processed_csv()` untuk supervised + clustering: raw + actual + prediction + confidence/selisih/cluster + **semua kolom hasil preprocessing numeric + scaling + one-hot**.
- `processedColumns`, `processedRows`, `exportProcessedCsv`; output CSV `data_diproses.csv`; output khusus `*-data-diproses-lengkap.csv`.
- Kode Python generated + PDF + clustering generated + supervised generated memakai `outputKey ?? bestKey`.
- `data_diproses.csv`, `clustering_assignments`, `clustering_metrics`, `model`, `PDF`, `history`, dan paket lengkap.

### Clustering task type

- Tambahkan `"clustering"` sebagai `TaskType` terpisah; clustering **tidak memerlukan kolom target**.
- Tambahkan **12 model clustering**: K-Means, MiniBatchKMeans, BisectingKMeans, DBSCAN, HDBSCAN, OPTICS, MeanShift, AgglomerativeClustering, SpectralClustering, BIRCH, GaussianMixture, AffinityPropagation.
- Pilih `nClusters` k=2..50 untuk model k-clustering; model density clustering menemukan cluster/noise sendiri; cluster `-1` berarti noise.
- Preprocessing numeric + kategorikal; imputation; scaling; one-hot; feature konstan/kosong diabaikan.
- Evaluasi intrinsic: Silhouette; Davies-Bouldin; Calinski-Harabasz; nClusters; noisePoints; clusterSizes; inertia bila tersedia. Model terbaik berdasarkan Silhouette, fallback Davies-Bouldin.
- Prediksi clustering untuk data baru; native prediction jika tersedia; nearest known point fallback; noise `-1`; history.
- Results clustering: cluster sizes + metrics + model comparison + warnings + clustering assignment.
- Ekspor clustering: `model.joblib`; clustering assignments CSV; clustering metrics; PDF; reproducible ZIP + paket lengkap.
- Generated `train_clustering.py`; `predict_clustering.py`; requirements; dataset; contoh; clustering assignments; metrics; model card; manifest.
- `/docs/ml-landscape` updated; total **97 model** klasifikasi + regresi + clustering (semua scikit-learn clusterer kompatibel + GaussianMixture + practical clustering; **bukan semua jenis ML**).

### Expanded scikit-learn catalog

- Tambahkan semua estimator **scikit-learn single-output klasifikasi + regresi** yang kompatibel dengan pipeline tabular.
- Katalog berkembang dari 18 menjadi **85**: **39 klasifikasi + 46 regresi**.
- Kelas scikit-learn multi-output/multi-task/multi-label + target/input khusus + meta pipeline tersisa terdokumentasi, bukan dihitung semuanya.
- Klasifikasi tambahan: Naive Bayes variants, diskriminan, linear/SGD/SVM, tree/ensemble, Gaussian Process, MLP, semi-supervised, meta-estimators, calibration, One-vs-One/Rest/OutputCode, AdaBoost/Bagging/Voting/Stacking, dummy + lainnya.
- Regresi tambahan: Ridge/Lasso/LARS/CV + matching pursuit + Bayesian + robust + SGD + generalized linear + quantile + kernel/SVM + tree/ensemble + Gaussian Process + MLP + neighbors + cross-decomposition + dummy + lainnya.
- `defaultAlgorithmKeys` tetap memilih kandidat cepat; **Semua** memilih semua kandidat.
- Halaman `/docs/ml-landscape` mendaftar model + jenis ML yang belum termasuk + batas implementasi.
- Semua 39 model klasifikasi diuji fit + predict + evaluasi pada Iris; semua 46 model regresi diuji pada Tips; `RadiusNeighborsRegressor` disetel default + diuji; hasil performa bukan klaim akurasi universal.
- Koreksi `ExtraTreeClassifier` + `ExtraTreeRegressor` import; `MinMaxScaler` preprocessing khusus Naive Bayes non-negatif.

### Koreksi konten + trust

- Perbaiki daftar 18 model menjadi **8 klasifikasi + 10 regresi** dengan nama dari `lib/algorithms.ts`.
- Koreksi output `.pkl` menjadi **`model.joblib`**; tambahkan `predict_model.py` + paket reproducible + perintah `train_model.py` / `predict_model.py`.
- Perjelas pemrosesan data lokal, runtime + library pertama kali dari CDN, cache, `localStorage` tema, session retention, CDN + privacy.
- Perbaiki klaim hero/output hardcoded sebagai contoh ilustrasi; hapus angka + jumlah halaman + domain hardcoded; turunkan klaim production readiness.
- Tambahkan checklist dataset + production + metrik + onboarding + requirements + troubleshooting + audience + use cases.
- Tambahkan template CSV + sample klasifikasi/regresi + contoh output + screenshot.

### SEO + accessibility + site infrastructure

- Tambahkan canonical + `metadataBase` + `og:url` + share image + Twitter large image + `og:site_name`.
- Tambahkan `sitemap.xml`, `robots.txt`, web manifest, apple icon, `keywords`, schema `SoftwareApplication` + `WebSite`.
- Tambahkan skip-to-content, heading order fix, conditional mobile nav, `aria-controls`, `aria-expanded`, contrast improvements, range focus-visible.
- Tambahkan `/docs`, `/docs/dataset`, `/docs/metrics`, `/docs/python`, `/docs/troubleshooting`, `/privacy`, `/examples`, `/changelog`, `/contributing`.

## 1.0.0

Versi package proyek 1.0.0. Fitur baseline AutoML klasifikasi/regresi + preprocessing + evaluasi + prediksi + ekspor kode/PDF/model/prediksi + sample + tema + responsif. Riwayat rilis sebelumnya tidak tersedia.
