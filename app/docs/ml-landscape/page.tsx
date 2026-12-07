import Link from "next/link";
import type { Metadata } from "next";
import { Callout, ContentPage, DocList, DocSection } from "@/components/content-page";
import { CLASSIFICATION_ALGORITHMS, CLUSTERING_ALGORITHMS, REGRESSION_ALGORITHMS } from "@/lib/algorithms";
import { canonicalUrlWithSlash } from "@/lib/site";

export const metadata: Metadata = {
  title: "Machine Learning Landscape + scope",
  description:
    `Semua ${CLASSIFICATION_ALGORITHMS.length + REGRESSION_ALGORITHMS.length + CLUSTERING_ALGORITHMS.length} model klasifikasi/regresi/clustering + jenis ML yang belum termasuk.`,
  alternates: { canonical: canonicalUrlWithSlash("/docs/ml-landscape") },
};

const OTHER_ML_TYPES = [
  "Additional unsupervised clustering variants: BayesianGaussianMixture, KMedoids, SpectralBiclustering, COP-KMeans, K-Modes, K-Prototypes, Fuzzy C-Means, streaming clustering; core clustering scikit-learn estimators now have a separate clustering task.",
  "Anomaly/outlier detection + novelty detection: IsolationForest, OneClassSVM, LocalOutlierFactor, EllipticEnvelope, SGDOneClassSVM, robust covariance, autoencoder anomaly, streaming anomaly.",
  "Dimensionality reduction + representation learning: PCA, KernelPCA, SparsePCA, IncrementalPCA, TruncatedSVD, FactorAnalysis, FastICA, NMF, t-SNE, UMAP, Isomap, LocallyLinearEmbedding, MDS, spectral embedding, autoencoder, VAE.",
  "Association rules + frequent pattern mining: Apriori, FP-Growth, Eclat, market basket, sequence mining.",
  "Recommendation + ranking + learning-to-rank: collaborative filtering, matrix factorization, ALS, content-based recommendation, ranking metrics + ranking losses.",
  "Time series: forecasting, ARIMA/SARIMA, exponential smoothing, Prophet, state space, VAR, GARCH, LSTM/GRU/Transformer time series, change point + seasonality.",
  "Sequence + structured prediction: HMM, CRF, sequence tagging, sequence-to-sequence, CTC, multi-step output.",
  "Multi-output + multi-task + multi-label: ClassifierChain, RegressorChain, MultiOutputClassifier, MultiOutputRegressor, MultiTaskLasso, MultiTaskElasticNet, PLSCanonical, multi-label ranking.",
  "Graph + network + relational learning: GNN, node/edge classification, link prediction, community detection, knowledge graphs.",
  "NLP + language: tokenization, embeddings, retrieval, transformers, LLMs, summarization, translation, QA, chatbot, NER, topic modeling.",
  "Computer vision + image processing: classification, detection, segmentation, OCR, pose, tracking, generation, CNN, ViT, diffusion, medical imaging.",
  "Audio + speech: speech recognition, speaker ID, sound classification, TTS, music, source separation.",
  "Reinforcement learning + control: policy gradient, Q-learning, DQN, PPO, SAC, bandits, robotics, simulation.",
  "Deep learning frameworks + large-scale training: TensorFlow, PyTorch, JAX, Keras, GPU/distributed, transfer learning, fine-tuning, model serving.",
  "Probabilistic + causal + econometric: Bayesian networks, MCMC, variational inference, causal discovery, A/B testing inference, survival analysis, hazard models.",
  "Federated + privacy-preserving + secure ML: federated learning, secure aggregation, differential privacy, homomorphic encryption.",
];

const OMITTED_SKLEARN_CLASSIFIERS = [
  "CategoricalNB",
  "ClassifierChain",
  "FixedThresholdClassifier",
  "MultiOutputClassifier",
  "TunedThresholdClassifierCV",
];

const OMITTED_SKLEARN_REGRESSORS = [
  "IsotonicRegression",
  "MultiOutputRegressor",
  "MultiTaskElasticNet",
  "MultiTaskElasticNetCV",
  "MultiTaskLasso",
  "MultiTaskLassoCV",
  "PLSCanonical",
  "RegressorChain",
  "TransformedTargetRegressor",
];

export default function MlLandscapePage() {
  const classification = CLASSIFICATION_ALGORITHMS.map((algorithm) => algorithm.name);
  const regression = REGRESSION_ALGORITHMS.map((algorithm) => algorithm.name);
  const clustering = CLUSTERING_ALGORITHMS.map((algorithm) => algorithm.name);

  return (
    <ContentPage
      title="Semua jenis machine learning? Cakupan sebenarnya"
      description="Jawaban jujur: katalog lengkap untuk scikit-learn single-output klasifikasi + regresi + clustering yang kompatibel, bukan setiap algoritma + jenis ML di dunia."
      eyebrow="Scope"
    >
      <DocSection title="Yang bisa dipakai sekarang">
        <p>
          AutoML Studio memiliki <strong>{classification.length} model klasifikasi</strong> +{" "}
          <strong>{regression.length} model regresi</strong> + <strong>{clustering.length} model clustering</strong> = <strong>{classification.length + regression.length + clustering.length} model</strong>.
          Semua model tersedia di Studio; user dapat memilih satu, subset, atau <strong>Semua</strong>. Default hanya kandidat cepat.
        </p>
        <p>
          Klasifikasi + regresi memiliki satu kolom target; clustering tidak memiliki target + evaluasi intrinsic + cluster assignment + cluster size + noise.
          Semua memerlukan fitur tabular numeric + kategorikal; klasifikasi/regresi memakai pembagian data uji sama + feature importance + prediksi + ekspor;
          clustering memakai seluruh fitur terpilih + silhouette/Davies-Bouldin/Calinski-Harabasz bila valid. Beberapa model dapat gagal pada data tertentu
          (target tidak sesuai, kelas terlalu jarang, no neighbors, non-convergence, infeasible nu, positive-only target, kurang cluster, memori); per-model error ditampilkan tanpa menghentikan kandidat lain.
        </p>
      </DocSection>

      <DocSection title="Klasifikasi">
        <DocList items={classification} />
      </DocSection>

      <DocSection title="Regresi">
        <DocList items={regression} />
      </DocSection>

      <DocSection title="Clustering">
        <DocList items={clustering} />
        <p>
          Pilih jenis tugas <strong>Clustering</strong>; tidak perlu kolom target. Atur jumlah cluster k untuk KMeans, MiniBatchKMeans,
          Agglomerative, Spectral, BIRCH, GMM. DBSCAN, HDBSCAN, OPTICS, MeanShift, AffinityPropagation menemukan cluster/noise sendiri.
          Output cluster -1 berarti noise pada model density clustering. Ekspor kode Python clustering + assignments + metrics + PDF + model.joblib.
        </p>
      </DocSection>

      <DocSection title="Scikit-learn classifier/regressor yang belum termasuk">
        <p>
          Berdasarkan katalog scikit-learn runtime yang dipakai proyek + pemeriksaan kode, kelas scikit-learn berikut belum dipetakan karena
          multi-output/multi-task/multi-label, input 1D, target khusus, meta pipeline, atau perlu pipeline terpisah.
        </p>
        <h3>Classifier</h3>
        <DocList items={OMITTED_SKLEARN_CLASSIFIERS} />
        <h3>Regressor</h3>
        <DocList items={OMITTED_SKLEARN_REGRESSORS} />
        <p>
          <code>CategoricalNB</code>, <code>FixedThresholdClassifier</code>, <code>TunedThresholdClassifierCV</code>, <code>TransformedTargetRegressor</code>, <code>IsotonicRegression</code>, dan
          model multi-output bisa ditambahkan bila pipeline + output app mendukung; <code>CategoricalNB</code> perlu encoder kategori numerik khusus,
          <code>IsotonicRegression</code> perlu reduksi input 1D, multi-output perlu evaluasi + prediksi per kolom target.
        </p>
      </DocSection>

      <DocSection title="Jenis machine learning di luar katalog">
        <DocList items={OTHER_ML_TYPES} />
      </DocSection>

      <Callout title="Bisa menambahkan semua jenis machine learning?" tone="warning">
        Tidak secara harfiah dalam satu katalog. Saya perlu memilih perluasan per jenis + data + output + evaluasi + deployment. Untuk
        multi-output + clustering + anomaly + time series + NLP + vision + deep learning + reinforcement, perlu adapter + preprocessing +
        metrik + generated code + report + model export + test khusus. Saya tidak akan menambahkan nama algoritma palsu hanya agar jumlahnya
        terlihat lebih besar. Lihat <Link href="/docs">panduan inti</Link>.
      </Callout>
    </ContentPage>
  );
}
