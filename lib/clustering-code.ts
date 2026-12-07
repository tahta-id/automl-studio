import type { ProjectFile } from "./generate-code";
import type { Dataset, DatasetConfig, ManualPrediction, TrainingReport } from "./types";
import { buildCsv, slugify } from "./utils";

export interface ClusteringProjectInput {
  dataset: Dataset;
  config: DatasetConfig;
  report: TrainingReport;
  history?: ManualPrediction[];
  manualValues?: Record<string, string>;
  projectName?: string;
}

function pyString(value: string): string {
  return JSON.stringify(value);
}

function pyLiteral(value: unknown): string {
  if (value === null || value === undefined) return "None";
  if (typeof value === "boolean") return value ? "True" : "False";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "None";
  if (typeof value === "string") return pyString(value);
  if (Array.isArray(value)) return `[${value.map(pyLiteral).join(", ")}]`;
  if (typeof value === "object") return `{${Object.entries(value as Record<string, unknown>).map(([k, v]) => `${pyString(k)}: ${pyLiteral(v)}`).join(", ")}}`;
  return "None";
}

function pyList(values: string[]): string {
  return values.length ? `[\n    ${values.map(pyString).join(",\n    ")},\n]` : "[]";
}

function exampleValues(input: ClusteringProjectInput): Record<string, string | number | null> {
  const values: Record<string, string | number | null> = {};
  const targetIndex = new Map(input.dataset.columns.map((column, index) => [column, index]));
  const firstValidRow = input.dataset.rows.find((row) => row.some((cell) => cell !== null && cell !== "")) ?? input.dataset.rows[0] ?? [];
  for (const feature of input.report.features) {
    const meta = input.dataset.meta.find((column) => column.name === feature);
    let raw: string | number | boolean | null | undefined = input.manualValues?.[feature];
    if (raw === undefined || raw === null || raw === "") {
      const index = targetIndex.get(feature);
      raw = index === undefined ? "" : firstValidRow[index];
    }
    if (raw === null || raw === undefined || raw === "") raw = meta?.kind === "numeric" ? meta.median ?? meta.mean ?? 0 : meta?.topValues?.[0] ?? "";
    if (meta?.kind === "numeric") {
      const numeric = Number(String(raw).replace(",", "."));
      values[feature] = Number.isFinite(numeric) ? numeric : null;
    } else values[feature] = raw == null ? null : String(raw);
  }
  return values;
}

function modelCard(input: ClusteringProjectInput): string {
  const report = input.report;
  const best = report.models.find((model) => model.key === (report.outputKey ?? report.bestKey) && !model.error) ?? report.models[0];
  const m = best?.metrics ?? {};
  return `# Model Card — Clustering

## Tujuan + scope

- Dataset: ${input.dataset.fileName}
- Fitur: ${report.features.join(", ")}
- Model: ${best?.name ?? (report.outputKey ?? report.bestKey)}
- Jenis tugas: clustering **tanpa kolom target**.
- Clustering intrinsic; tidak membuktikan label kelas + domain correctness.
- Clustering tidak bisa mengklaim accuracy/F1/R² karena tidak ada ground truth target.

## Preprocessing

- Numeric imputation median + StandardScaler.
- Kategorikal imputation modus + OneHotEncoder(handle_unknown="ignore", max_categories=30, sparse_output=false).
- Fitur konstan/kosong dibuang di app; generated reproducibility memakai fitur yang tersimpan.

## Evaluasi

- Silhouette: ${m.silhouette ?? "tidak tersedia"} (lebih tinggi lebih baik, [-1,1] biasanya).
- Davies-Bouldin: ${m.daviesBouldin ?? "tidak tersedia"} (lebih rendah lebih baik).
- Calinski-Harabasz: ${m.calinskiHarabasz ?? "tidak tersedia"}.
- Jumlah cluster: ${m.nClusters ?? "tidak tersedia"}; noise: ${m.noisePoints ?? 0}; sizes: ${JSON.stringify(m.clusterSizes ?? {})}.
- Intrinsic metrics bukan pengukuran domain + stability; validasi pada data baru + label eksternal + temporal splits bila tersedia.

## Reproducibility + limitations

- Python 3.10+ + pandas + numpy + scikit-learn + joblib.
- random_state=42 untuk model yang mendukung.
- Model gagal/noise/-1 berarti noise/outlier atau no predictable assignment; per-model error perlu diperiksa.
- Poisson etc tidak relevan; clustering perlu scaling + feature selection + scaling sensitivity check.
- Simpan dataset version + feature version + environment + artifact + monitoring; review privasi + keamanan.
- Untuk model tanpa native predict (DBSCAN/HDBSCAN/OPTICS/AffinityPropagation), generated predict memakai nearest known point jika memungkinkan atau -1; ini bukan native clustering prediction.
`;
}

function trainScript(input: ClusteringProjectInput): string {
  const report = input.report;
  const key = (report.outputKey ?? report.bestKey) || "kmeans";
  const k = Math.max(2, Math.min(50, Math.round(input.config.nClusters ?? 3)));
  const best = report.models.find((model) => model.key === key);
  const name = best?.name ?? key;
  return `"""
AutoML Studio — reproducible clustering training.
Model: ${name} (${key})
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.cluster import (
    AffinityPropagation,
    AgglomerativeClustering,
    Birch,
    BisectingKMeans,
    DBSCAN,
    HDBSCAN,
    KMeans,
    MeanShift,
    MiniBatchKMeans,
    OPTICS,
    SpectralClustering,
)
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.metrics import calinski_harabasz_score, davies_bouldin_score, silhouette_score
from sklearn.mixture import GaussianMixture
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

DATA_PATH = "dataset.csv"
FEATURES = ${pyList(report.features)}
NUMERIC_FEATURES = ${pyList(report.preprocessing.numeric)}
CATEGORICAL_FEATURES = ${pyList(report.preprocessing.categorical)}
CLUSTERING_KEY = ${pyString(key)}
N_CLUSTERS = ${k}
RANDOM_STATE = 42


def build_preprocessor() -> ColumnTransformer:
    transformers = []
    if NUMERIC_FEATURES:
        transformers.append(("num", Pipeline([("imputer", SimpleImputer(strategy="median")), ("scaler", StandardScaler())]), NUMERIC_FEATURES))
    if CATEGORICAL_FEATURES:
        transformers.append(("cat", Pipeline([("imputer", SimpleImputer(strategy="most_frequent")), ("encoder", OneHotEncoder(handle_unknown="ignore", max_categories=30, sparse_output=False))]), CATEGORICAL_FEATURES))
    return ColumnTransformer(transformers=transformers, remainder="drop")


def make_clusterer():
    k = max(2, min(50, N_CLUSTERS))
    if CLUSTERING_KEY == "kmeans": return KMeans(n_clusters=k, random_state=RANDOM_STATE, n_init=10)
    if CLUSTERING_KEY == "mini_batch_kmeans": return MiniBatchKMeans(n_clusters=k, random_state=RANDOM_STATE, n_init=5, batch_size=256)
    if CLUSTERING_KEY == "bisecting_kmeans": return BisectingKMeans(n_clusters=k, random_state=RANDOM_STATE, n_init=5)
    if CLUSTERING_KEY == "dbscan": return DBSCAN(eps=1.0, min_samples=5)
    if CLUSTERING_KEY == "hdbscan": return HDBSCAN(min_cluster_size=5, min_samples=5)
    if CLUSTERING_KEY == "optics": return OPTICS(min_samples=5)
    if CLUSTERING_KEY == "mean_shift": return MeanShift()
    if CLUSTERING_KEY == "agglomerative": return AgglomerativeClustering(n_clusters=k)
    if CLUSTERING_KEY == "spectral": return SpectralClustering(n_clusters=k, random_state=RANDOM_STATE, assign_labels="kmeans", n_init=10)
    if CLUSTERING_KEY == "birch": return Birch(n_clusters=k, threshold=0.5)
    if CLUSTERING_KEY == "gaussian_mixture": return GaussianMixture(n_components=k, random_state=RANDOM_STATE, covariance_type="full")
    if CLUSTERING_KEY == "affinity_propagation": return AffinityPropagation(random_state=RANDOM_STATE)
    raise ValueError(f"Unknown clustering key: {CLUSTERING_KEY}")


def load_dataset():
    frame = pd.read_csv(DATA_PATH)
    missing = [feature for feature in FEATURES if feature not in frame.columns]
    if missing: raise ValueError(f"Missing columns: {missing}")
    X = frame[FEATURES].copy()
    for column in NUMERIC_FEATURES: X[column] = pd.to_numeric(X[column], errors="coerce")
    for column in CATEGORICAL_FEATURES:
        X[column] = X[column].astype(object).map(lambda value: np.nan if pd.isna(value) or str(value).strip() == "" else str(value))
    return frame, X


def metrics(X_transformed, labels, pipeline):
    values = np.asarray(labels, dtype=int).reshape(-1)
    non_noise = values != -1
    unique = sorted(set(int(v) for v in values[non_noise].tolist()))
    result = {"nClusters": len(unique), "noisePoints": int(np.sum(values == -1)), "clusterSizes": {str(int(v)): int(np.sum(values == v)) for v in sorted(set(values.tolist()))}, "silhouette": None, "daviesBouldin": None, "calinskiHarabasz": None}
    if len(unique) >= 2 and int(np.sum(non_noise)) > len(unique):
        Xc = X_transformed[non_noise]; yc = values[non_noise]
        for name, fn in [("silhouette", silhouette_score), ("daviesBouldin", davies_bouldin_score), ("calinskiHarabasz", calinski_harabasz_score)]:
            try: result[name] = round(float(fn(Xc, yc)), 4)
            except Exception: result[name] = None
    return result


def main():
    frame, X = load_dataset()
    pipeline = Pipeline([("preprocessor", build_preprocessor()), ("model", make_clusterer())])
    preprocessor = pipeline.named_steps["preprocessor"]
    X_transformed = preprocessor.fit_transform(X)
    model = pipeline.named_steps["model"]
    if hasattr(model, "fit_predict"): labels = model.fit_predict(X_transformed)
    else:
        model.fit(X_transformed)
        labels = getattr(model, "labels_", model.predict(X_transformed) if hasattr(model, "predict") else np.zeros(len(X), dtype=int))
    labels = np.asarray(labels, dtype=int)
    cluster_metrics = metrics(X_transformed, labels, pipeline)
    print(json.dumps(cluster_metrics, indent=2, ensure_ascii=False))

    output = frame.copy(); output["cluster"] = labels
    output.to_csv("clustering_assignments.csv", index=False)

    # Keep a portable bundle. Model itself must be trusted when loaded.
    joblib.dump({
        "pipeline": pipeline,
        "task": "clustering",
        "clustering_key": CLUSTERING_KEY,
        "features": FEATURES,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "n_clusters": N_CLUSTERS,
        "cluster_sizes": cluster_metrics["clusterSizes"],
        "metrics": cluster_metrics,
    }, "model.joblib")
    Path("clustering_metrics.json").write_text(json.dumps(cluster_metrics, indent=2), encoding="utf-8")
    print("Saved model.joblib + clustering_assignments.csv + clustering_metrics.json")


if __name__ == "__main__":
    main()
`;
}

function predictScript(): string {
  return `"""
Predict cluster for one row using model.joblib.
Run train_clustering.py first; then python predict_clustering.py [contoh_input.json]
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

BUNDLE = joblib.load("model.joblib")
FEATURES = BUNDLE["features"]
NUMERIC_FEATURES = set(BUNDLE["numeric_features"])
PIPELINE = BUNDLE["pipeline"]
CLUSTER_SIZES = BUNDLE.get("cluster_sizes", {})


def clean_value(value):
    if value is None: return np.nan
    try:
        if pd.isna(value): return np.nan
    except (TypeError, ValueError): pass
    text = str(value).strip()
    return np.nan if text == "" else text


def predict(values: dict):
    row = {}
    for feature in FEATURES:
        value = values.get(feature)
        if feature in NUMERIC_FEATURES:
            row[feature] = pd.to_numeric(pd.Series([value]), errors="coerce").iloc[0]
        else: row[feature] = clean_value(value)
    frame = pd.DataFrame([row], columns=FEATURES)
    model = PIPELINE.named_steps["model"]
    preprocessor = PIPELINE.named_steps["preprocessor"]
    X_transformed = preprocessor.transform(frame)
    cluster = -1
    if hasattr(model, "predict"):
        raw = model.predict(X_transformed)[0]
        try: cluster = int(raw)
        except (TypeError, ValueError): cluster = 0
    else:
        labels = getattr(model, "labels_", None)
        if labels is not None:
            if hasattr(model, "core_sample_indices_") and hasattr(model, "components_"):
                core_indices = np.asarray(model.core_sample_indices_, dtype=int)
                if len(core_indices) and len(labels):
                    components = np.asarray(model.components_, dtype=float)
                    point = np.asarray(X_transformed[0], dtype=float)
                    distances = np.linalg.norm(components - point, axis=1)
                    nearest = int(np.argmin(distances))
                    cluster = int(labels[int(core_indices[nearest])])
            elif hasattr(model, "cluster_centers_indices_") and hasattr(model, "cluster_centers_"):
                centers_indices = np.asarray(model.cluster_centers_indices_, dtype=int)
                if len(centers_indices):
                    centers = np.asarray(model.cluster_centers_, dtype=float)
                    point = np.asarray(X_transformed[0], dtype=float)
                    distances = np.linalg.norm(centers - point, axis=1)
                    nearest = int(np.argmin(distances))
                    cluster = int(labels[int(centers_indices[nearest])])
    return {"cluster": cluster, "value": "Noise / tidak ada cluster" if cluster == -1 else f"Cluster {cluster}", "clusterSize": CLUSTER_SIZES.get(str(cluster))}


if __name__ == "__main__":
    path = Path(sys.argv[1] if len(sys.argv) > 1 else "contoh_input.json")
    example = json.loads(path.read_text(encoding="utf-8"))
    print(json.dumps(predict(example), ensure_ascii=False, indent=2))
`;
}

export function buildClusteringProjectFiles(input: ClusteringProjectInput): ProjectFile[] {
  const report = input.report;
  const datasetCsv = buildCsv(input.dataset.columns, input.dataset.rows.map((row) => row.map((cell) => cell)));
  const best = report.models.find((model) => model.key === (report.outputKey ?? report.bestKey) && !model.error) ?? report.models[0];
  const clusterPreview = (report.testPreview ?? []).map((point) => [point.predicted]);
  return [
    { name: "train_clustering.py", content: trainScript(input) },
    { name: "predict_clustering.py", content: predictScript() },
    { name: "requirements.txt", content: "pandas>=2.2\nnumpy>=2.0\nscikit-learn>=1.8\njoblib>=1.4\n" },
    { name: "README.md", content: `# AutoML Studio — Clustering\n\n\`\`\`bash\npip install -r requirements.txt\npython train_clustering.py\npython predict_clustering.py contoh_input.json\n\`\`\`\n\nNo target column. Model output \`model.joblib\`, \`clustering_assignments.csv\`, \`clustering_metrics.json\`. Only load trusted joblib.\n\nBest model: ${best?.name ?? (report.outputKey ?? report.bestKey)}.\n\nOutputs are intrinsic evaluation, not ground truth; validate clusters + stability + domain.\n` },
    { name: "dataset.csv", content: datasetCsv },
    { name: "contoh_input.json", content: JSON.stringify(exampleValues(input), null, 2) },
    { name: "clustering_assignments.csv", content: clusterPreview.length ? buildCsv(["cluster"], clusterPreview) : "cluster\n" },
    { name: "clustering_metrics.json", content: JSON.stringify(best?.metrics ?? {}, null, 2) },
    { name: "model_card.md", content: modelCard(input) },
    { name: "model_manifest.json", content: JSON.stringify({ task: "clustering", target: null, bestKey: (report.outputKey ?? report.bestKey), features: report.features, numeric: report.preprocessing.numeric, categorical: report.preprocessing.categorical, nClusters: input.config.nClusters ?? 3, metrics: best?.metrics ?? {}, randomState: 42, scikitLearnRequired: ">=1.8", generatedAt: new Date().toISOString() }, null, 2) },
  ];
}

export function clusteringProjectBaseName(input: ClusteringProjectInput): string {
  const datasetName = input.dataset.fileName.replace(/\.[^.]+$/, "");
  return `automl-${slugify(datasetName) || "clustering"}-clustering`;
}
