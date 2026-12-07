import type { Dataset, DatasetConfig, ManualPrediction, ModelResult, TrainingReport } from "./types";
import { buildClusteringProjectFiles } from "./clustering-code";
import { PYTHON_MODEL_FACTORY } from "./model-factory-python";
import { buildCsv, formatNumber, formatPercent, slugify } from "./utils";

export interface ProjectFilesInput {
  dataset: Dataset;
  config: DatasetConfig;
  report: TrainingReport;
  manualValues?: Record<string, string>;
  history?: ManualPrediction[];
  projectName?: string;
}

export interface ProjectFile {
  name: string;
  content: string;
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
  if (typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>)
      .map(([key, entry]) => `${pyString(key)}: ${pyLiteral(entry)}`)
      .join(", ")}}`;
  }
  return "None";
}

function pyList(values: string[]): string {
  if (values.length === 0) return "[]";
  return `[\n    ${values.map(pyString).join(",\n    ")},\n]`;
}

function successfulModels(report: TrainingReport): ModelResult[] {
  return report.models.filter((model) => !model.error);
}

function exampleValues(input: ProjectFilesInput): Record<string, string | number | null> {
  const values: Record<string, string | number | null> = {};
  const targetIndex = new Map(input.dataset.columns.map((column, index) => [column, index]));
  const firstValidRow =
    input.dataset.rows.find((row) => row.some((cell) => cell !== null && cell !== "")) ??
    input.dataset.rows[0] ??
    [];

  for (const feature of input.report.features) {
    const meta = input.dataset.meta.find((column) => column.name === feature);
    let raw =
      input.manualValues && input.manualValues[feature] !== undefined
        ? input.manualValues[feature]
        : targetIndex.has(feature)
          ? firstValidRow[targetIndex.get(feature)!]
          : "";
    if (raw === null || raw === undefined || raw === "") {
      if (meta?.kind === "numeric") raw = meta.median ?? meta.mean ?? 0;
      else raw = meta?.topValues?.[0] ?? "";
    }
    if (meta?.kind === "numeric") {
      const numeric = Number(String(raw).replace(",", "."));
      values[feature] = Number.isFinite(numeric) ? numeric : null;
    } else {
      values[feature] = raw === null ? null : String(raw);
    }
  }
  return values;
}

function buildTrainScript(input: ProjectFilesInput): string {
  const { report, config, dataset } = input;
  const models = successfulModels(report);
  const best = models.find((model) => model.key === (report.outputKey ?? report.bestKey)) ?? models[0];
  const params = Object.fromEntries(models.map((model) => [model.key, model.hyperparameters ?? {}]));
  const names = Object.fromEntries(models.map((model) => [model.key, model.name]));
  const task = report.task;
  const isClassification = task === "classification";
  const primaryLabel = isClassification ? "F1-score (weighted)" : "R²";
  const example = exampleValues(input);

  return `"""
AutoML Studio — script pelatihan model.

Dibuat otomatis dari sesi AutoML Studio.
Dataset      : ${dataset.fileName}
Target       : ${report.target}
Tugas        : ${isClassification ? "Klasifikasi" : "Regresi"}
Model terbaik: ${best?.name ?? (report.outputKey ?? report.bestKey)} (${(report.outputKey ?? report.bestKey)})
Fitur        : ${report.features.length}

Cara menjalankan:
    pip install -r requirements.txt
    python train_model.py

Output:
    model.joblib   -> pipeline siap pakai (preprocessing + model)
"""

from __future__ import annotations

import json
import math
import warnings

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.compose import ColumnTransformer
from sklearn.cross_decomposition import CCA, PLSRegression
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis, QuadraticDiscriminantAnalysis
from sklearn.dummy import DummyClassifier, DummyRegressor
from sklearn.ensemble import (
    AdaBoostClassifier,
    AdaBoostRegressor,
    BaggingClassifier,
    BaggingRegressor,
    ExtraTreesClassifier,
    ExtraTreesRegressor,
    GradientBoostingClassifier,
    GradientBoostingRegressor,
    HistGradientBoostingClassifier,
    HistGradientBoostingRegressor,
    RandomForestClassifier,
    RandomForestRegressor,
    StackingClassifier,
    StackingRegressor,
    VotingClassifier,
    VotingRegressor,
)
from sklearn.gaussian_process import GaussianProcessClassifier, GaussianProcessRegressor
from sklearn.impute import SimpleImputer
from sklearn.kernel_ridge import KernelRidge
from sklearn.linear_model import (
    ARDRegression,
    BayesianRidge,
    ElasticNet,
    ElasticNetCV,
    GammaRegressor,
    HuberRegressor,
    Lars,
    LarsCV,
    Lasso,
    LassoCV,
    LassoLars,
    LassoLarsCV,
    LassoLarsIC,
    LinearRegression,
    LogisticRegression,
    LogisticRegressionCV,
    OrthogonalMatchingPursuit,
    OrthogonalMatchingPursuitCV,
    PassiveAggressiveClassifier,
    PassiveAggressiveRegressor,
    Perceptron,
    PoissonRegressor,
    QuantileRegressor,
    RANSACRegressor,
    Ridge,
    RidgeCV,
    RidgeClassifier,
    RidgeClassifierCV,
    SGDClassifier,
    SGDRegressor,
    TheilSenRegressor,
    TweedieRegressor,
)
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    mean_absolute_percentage_error,
    mean_squared_error,
    precision_score,
    r2_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import KFold, StratifiedKFold, cross_validate, train_test_split
from sklearn.multiclass import OneVsOneClassifier, OneVsRestClassifier, OutputCodeClassifier
from sklearn.naive_bayes import BernoulliNB, ComplementNB, GaussianNB, MultinomialNB
from sklearn.neighbors import (
    KNeighborsClassifier,
    KNeighborsRegressor,
    NearestCentroid,
    RadiusNeighborsClassifier,
    RadiusNeighborsRegressor,
)
from sklearn.neural_network import MLPClassifier, MLPRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder, MinMaxScaler, OneHotEncoder, StandardScaler
from sklearn.semi_supervised import LabelPropagation, LabelSpreading, SelfTrainingClassifier
from sklearn.svm import SVC, SVR, LinearSVC, LinearSVR, NuSVC, NuSVR
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor, ExtraTreeClassifier, ExtraTreeRegressor

warnings.filterwarnings("ignore", category=FutureWarning)

DATA_PATH = "dataset.csv"
TARGET = ${pyString(report.target)}
TASK = ${pyString(task)}
FEATURES = ${pyList(report.features)}
NUMERIC_FEATURES = ${pyList(report.preprocessing.numeric)}
CATEGORICAL_FEATURES = ${pyList(report.preprocessing.categorical)}
TEST_SIZE = ${config.testSize}
CV_FOLDS = ${config.cvFolds}
RANDOM_STATE = 42
APP_BEST_MODEL = ${pyString((report.outputKey ?? report.bestKey))}
MODEL_NAMES = ${pyLiteral(names)}
MODEL_PARAMS = ${pyLiteral(params)}
EXAMPLE_INPUT = ${pyLiteral(example)}
TARGET_CLASSES = ${pyLiteral(isClassification ? report.datasetInfo.classes ?? [] : [])}


def clean_label(value) -> str:
    if value is None:
        return ""
    try:
        if pd.isna(value):
            return ""
    except (TypeError, ValueError):
        pass
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value).strip()


def build_preprocessor(key=None) -> ColumnTransformer:
    transformers = []
    nonnegative_nb = key in {"bernoulli_nb", "multinomial_nb", "complement_nb"}
    if NUMERIC_FEATURES:
        transformers.append(
            (
                "num",
                Pipeline(
                    [
                        ("imputer", SimpleImputer(strategy="median")),
                        ("scaler", MinMaxScaler() if nonnegative_nb else StandardScaler()),
                    ]
                ),
                NUMERIC_FEATURES,
            )
        )
    if CATEGORICAL_FEATURES:
        transformers.append(
            (
                "cat",
                Pipeline(
                    [
                        ("imputer", SimpleImputer(strategy="most_frequent")),
                        (
                            "encoder",
                            OneHotEncoder(
                                handle_unknown="ignore",
                                max_categories=30,
                                sparse_output=False,
                            ),
                        ),
                    ]
                ),
                CATEGORICAL_FEATURES,
            )
        )
    return ColumnTransformer(transformers=transformers, remainder="drop")


def _rf_estimators(n_train):
    if n_train > 40000:
        return 80
    if n_train > 15000:
        return 110
    return 160


${PYTHON_MODEL_FACTORY}


def make_model(key: str, class_weight, n_train=None):
    return _make_estimator(
        key,
        TASK,
        120 if n_train is None else n_train,
        class_weight,
        MODEL_PARAMS.get(key, {}),
    )


def make_pipeline(key: str, class_weight=None, n_train=None) -> Pipeline:
    return Pipeline(
        [
            ("preprocessor", build_preprocessor(key)),
            ("model", make_model(key, class_weight, n_train)),
        ]
    )


def balanced_weight(y):
    if TASK != "classification":
        return None
    counts = np.bincount(np.asarray(y, dtype=int))
    counts = counts[counts > 0]
    if len(counts) > 0 and counts.max() / max(1, counts.min()) >= 3:
        return "balanced"
    return None


def load_dataset():
    if not __import__("pathlib").Path(DATA_PATH).exists():
        raise FileNotFoundError(f"Dataset {DATA_PATH} tidak ditemukan. Letakkan file CSV di folder yang sama.")
    frame = pd.read_csv(DATA_PATH)
    missing_columns = [column for column in [TARGET, *FEATURES] if column not in frame.columns]
    if missing_columns:
        raise ValueError(f"Kolom berikut tidak ada di dataset: {missing_columns}")

    frame = frame[frame[TARGET].notna()].copy()
    frame = frame[frame[TARGET].astype(str).str.strip() != ""].copy()
    frame = frame.reset_index(drop=True)

    if TASK == "classification":
        labels = frame[TARGET].map(clean_label)
        valid = labels != ""
        frame = frame.loc[valid].copy()
        labels = labels.loc[valid]
        counts = labels.value_counts()
        keep = labels.isin(counts[counts >= 2].index)
        frame = frame.loc[keep].reset_index(drop=True)
        labels = labels.loc[keep].reset_index(drop=True)
        label_encoder = LabelEncoder()
        y = label_encoder.fit_transform(labels.astype(str))
        classes = [str(value) for value in label_encoder.classes_.tolist()]
    else:
        numeric_target = pd.to_numeric(frame[TARGET], errors="coerce")
        valid = numeric_target.notna()
        frame = frame.loc[valid].reset_index(drop=True)
        numeric_target = numeric_target.loc[valid].reset_index(drop=True)
        y = numeric_target.astype(float).to_numpy()
        label_encoder = None
        classes = []

    features = frame[FEATURES].copy()
    for column in NUMERIC_FEATURES:
        features[column] = pd.to_numeric(features[column], errors="coerce")
    for column in CATEGORICAL_FEATURES:
        features[column] = features[column].astype(object).map(
            lambda value: np.nan
            if pd.isna(value) or str(value).strip() == ""
            else str(value)
        )
    return frame, features, np.asarray(y), classes, label_encoder


def classification_metrics(y_true, predictions, probabilities):
    metrics = {
        "accuracy": accuracy_score(y_true, predictions),
        "precision": precision_score(y_true, predictions, average="weighted", zero_division=0),
        "recall": recall_score(y_true, predictions, average="weighted", zero_division=0),
        "f1": f1_score(y_true, predictions, average="weighted", zero_division=0),
    }
    try:
        unique = np.unique(y_true)
        if len(unique) == 2 and probabilities is not None:
            metrics["roc_auc"] = roc_auc_score(y_true, probabilities[:, 1])
        elif len(unique) > 2 and probabilities is not None:
            try:
                metrics["roc_auc"] = roc_auc_score(
                    y_true, probabilities, average="weighted", multi_class="ovr"
                )
            except TypeError:
                metrics["roc_auc"] = roc_auc_score(
                    y_true, probabilities, average="weighted"
                )
    except Exception:
        pass
    return metrics


def regression_metrics(y_true, predictions):
    mse = mean_squared_error(y_true, predictions)
    nonzero = np.asarray(y_true) != 0
    mape = None
    if np.any(nonzero):
        mape = mean_absolute_percentage_error(
            np.asarray(y_true)[nonzero], np.asarray(predictions)[nonzero]
        )
    return {
        "r2": r2_score(y_true, predictions),
        "rmse": math.sqrt(mse),
        "mae": mean_absolute_error(y_true, predictions),
        "mape": mape,
    }


def main():
    frame, X, y, classes, label_encoder = load_dataset()
    if len(frame) < 18:
        raise ValueError("Dataset terlalu kecil (minimal 18 baris valid).")

    stratify = None
    if TASK == "classification" and int(np.bincount(y).min()) >= 2:
        if len(frame) * TEST_SIZE >= len(np.unique(y)):
            stratify = y
    try:
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE, stratify=stratify
        )
    except ValueError:
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE
        )

    cv_folds = max(2, min(CV_FOLDS, len(X_train) // 2))
    if TASK == "classification":
        cv_folds = min(cv_folds, int(np.bincount(y_train).min()))
        splitter = StratifiedKFold(n_splits=cv_folds, shuffle=True, random_state=RANDOM_STATE)
        primary = "f1_weighted"
    else:
        splitter = KFold(n_splits=cv_folds, shuffle=True, random_state=RANDOM_STATE)
        primary = "r2"

    class_weight = balanced_weight(y_train)
    leaderboard = []

    print("=" * 72)
    print("AutoML Studio — pelatihan model")
    print("=" * 72)
    print(f"Dataset : {len(frame)} baris · {len(FEATURES)} fitur")
    print(f"Target  : {TARGET} ({TASK})")
    print(f"Split   : {len(X_train)} latih / {len(X_test)} uji · {cv_folds}-fold CV")
    print()

    for key in MODEL_PARAMS:
        name = MODEL_NAMES.get(key, key)
        print(f"Melatih {name}...")
        pipeline = make_pipeline(key, class_weight, len(X_train))
        cv_score = None
        cv_std = None
        try:
            scores = cross_validate(
                pipeline,
                X_train,
                y_train,
                cv=splitter,
                scoring=primary,
                n_jobs=-1,
                error_score=np.nan,
            )
            valid_scores = scores["test_score"][~np.isnan(scores["test_score"])]
            if len(valid_scores):
                cv_score = float(np.mean(valid_scores))
                cv_std = float(np.std(valid_scores))
        except Exception as error:
            print(f"  CV dilewati: {error}")
        pipeline.fit(X_train, y_train)
        predictions = pipeline.predict(X_test)
        probabilities = None
        if TASK == "classification":
            try:
                probabilities = pipeline.predict_proba(X_test)
            except Exception:
                probabilities = None
            metrics = classification_metrics(y_test, predictions, probabilities)
            print(
                f"  F1 {metrics['f1']:.4f} · Acc {metrics['accuracy']:.4f}"
                + (f" · ROC-AUC {metrics['roc_auc']:.4f}" if "roc_auc" in metrics else "")
            )
            print("  Confusion matrix:")
            print(confusion_matrix(y_test, predictions))
            score = metrics["f1"]
        else:
            metrics = regression_metrics(y_test, predictions)
            print(
                f"  R² {metrics['r2']:.4f} · RMSE {metrics['rmse']:.4f} · MAE {metrics['mae']:.4f}"
            )
            score = metrics["r2"]
        if cv_score is not None:
            print(f"  CV {primary}: {cv_score:.4f} ± {cv_std:.4f}")
        leaderboard.append(
            {
                "model": name,
                "key": key,
                "score": score,
                "cv_score": cv_score,
                "metrics": metrics,
            }
        )
        print()

    leaderboard.sort(key=lambda item: item["score"], reverse=True)
    print("-" * 72)
    print("LEADERBOARD")
    print("-" * 72)
    for index, item in enumerate(leaderboard, start=1):
        best_marker = " <-- model terbaik aplikasi" if item["key"] == APP_BEST_MODEL else ""
        print(
            f"{index}. {item['model']:<30} {primary}={item['score']:.4f}"
            + (f" · CV={item['cv_score']:.4f}" if item["cv_score"] is not None else "")
            + best_marker
        )
    print()

    final_pipeline = make_pipeline(APP_BEST_MODEL, balanced_weight(y), len(frame))
    final_pipeline.fit(X, y)
    y_pred_all = final_pipeline.predict(X)
    if TASK == "classification":
        final_metrics = classification_metrics(
            y,
            y_pred_all,
            # model dilatih pada seluruh data; ini metrik in-sample untuk cek akhir
            None,
        )
    else:
        final_metrics = regression_metrics(y, y_pred_all)

    bundle = {
        "pipeline": final_pipeline,
        "task": TASK,
        "target": TARGET,
        "features": FEATURES,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "classes": classes,
        "best_model": APP_BEST_MODEL,
        "best_model_name": MODEL_NAMES.get(APP_BEST_MODEL, APP_BEST_MODEL),
        "sklearn_version": __import__("sklearn").__version__,
    }
    joblib.dump(bundle, "model.joblib")

    print("-" * 72)
    print(f"Model final : {MODEL_NAMES.get(APP_BEST_MODEL, APP_BEST_MODEL)}")
    print(f"Disimpan    : model.joblib")
    print(f"Metrik in-sample: {json.dumps({k: round(v, 4) for k, v in final_metrics.items() if isinstance(v, (int, float))}, indent=2)}")
    print()
    print("Selesai. Jalankan: python predict_model.py")


if __name__ == "__main__":
    main()
`;
}

function buildPredictScript(input: ProjectFilesInput): string {
  return `"""
AutoML Studio — contoh memakai model yang sudah dilatih.

Jalankan setelah train_model.py:
    python predict_model.py

Script ini memuat model.joblib dan contoh_input.json, lalu mencetak prediksi.
Anda juga bisa mengimpor fungsi predict() dari file ini ke program lain.
"""

from __future__ import annotations

import json

import joblib
import numpy as np
import pandas as pd

BUNDLE = joblib.load("model.joblib")
TASK = BUNDLE["task"]
TARGET = BUNDLE["target"]
FEATURES = BUNDLE["features"]
NUMERIC_FEATURES = set(BUNDLE["numeric_features"])
CLASSES = BUNDLE["classes"]
PIPELINE = BUNDLE["pipeline"]


def clean_value(value):
    if value is None:
        return np.nan
    try:
        if pd.isna(value):
            return np.nan
    except (TypeError, ValueError):
        pass
    text = str(value).strip()
    return np.nan if text == "" else text


def predict(values: dict):
    """Prediksi satu baris data. Nilai yang kosong akan diimputasi otomatis."""
    row = {}
    for feature in FEATURES:
        value = values.get(feature)
        if feature in NUMERIC_FEATURES:
            row[feature] = pd.to_numeric(pd.Series([value]), errors="coerce").iloc[0]
        else:
            row[feature] = clean_value(value)
    frame = pd.DataFrame([row], columns=FEATURES)
    prediction = PIPELINE.predict(frame)[0]

    if TASK == "classification":
        label = CLASSES[int(prediction)]
        probabilities = []
        try:
            proba = PIPELINE.predict_proba(frame)[0]
            order = np.argsort(proba)[::-1]
            probabilities = [
                {"label": CLASSES[int(index)], "probability": round(float(proba[index]), 6)}
                for index in order
            ]
        except Exception:
            pass
        return {"prediction": label, "probabilities": probabilities}

    return {"prediction": round(float(prediction), 6)}


if __name__ == "__main__":
    with open("contoh_input.json", "r", encoding="utf-8") as file:
        example = json.load(file)
    result = predict(example)
    print("Target:", TARGET)
    print("Input :", json.dumps(example, ensure_ascii=False, indent=2))
    print("Hasil :", json.dumps(result, ensure_ascii=False, indent=2))
`;
}

function buildRequirements(): string {
  return `# AutoML Studio — dependency untuk script hasil ekspor
pandas>=2.2
numpy>=2.0
scikit-learn>=1.8
joblib>=1.4
`;
}

function buildReadme(input: ProjectFilesInput): string {
  const { report, dataset, config } = input;
  const models = successfulModels(report);
  const best = models.find((model) => model.key === (report.outputKey ?? report.bestKey)) ?? models[0];
  const primary = report.task === "classification" ? "F1-score" : "R²";
  const primaryValue =
    report.task === "classification" ? formatPercent(best?.metrics.f1) : formatNumber(best?.metrics.r2, 4);
  const filename = `${slugify(dataset.fileName.replace(/\.[^.]+$/, "")) || "dataset"}.csv`;

  return `# AutoML Studio — Hasil Pelatihan

Paket ini dibuat otomatis oleh **AutoML Studio** dan berisi kode Python yang mereproduksi
model terbaik dari sesi pelatihan Anda.

## Ringkasan

| | |
|---|---|
| Dataset | \`${dataset.fileName}\` (${filename} dalam paket ini) |
| Jumlah baris | ${report.datasetInfo.rows.toLocaleString("id-ID")} |
| Target | \`${report.target}\` |
| Tugas | ${report.task === "classification" ? "Klasifikasi" : "Regresi"} |
| Fitur | ${report.features.length} (${report.preprocessing.numeric.length} numerik, ${report.preprocessing.categorical.length} kategorikal) |
| Model terbaik | **${best?.name ?? (report.outputKey ?? report.bestKey)}** |
| ${primary} (data uji) | **${primaryValue}** |
| Cross-validation | ${report.datasetInfo.testRows} baris uji · ${config.cvFolds}-fold |
| Dibuat | ${new Date().toLocaleString("id-ID")} |

## Isi paket

\`\`\`
train_model.py          Script pelatihan lengkap (membandingkan semua model)
predict_model.py        Contoh memakai model untuk prediksi
requirements.txt        Dependensi Python
dataset.csv             Dataset asli yang digunakan
contoh_input.json       Contoh satu baris input untuk prediksi
model_comparison.csv    Tabel perbandingan model
feature_importance.csv  Kontribusi fitur model terbaik
hasil_analisis.json     Metadata dan metrik lengkap
model_card.md           Model card: kualitas, batasan, reproducibility
model_manifest.json     Snapshot konfigurasi + preprocessing + metrik
README.md               Panduan paket
\`\`\`

## Cara menjalankan

1. Pastikan Python 3.10+ sudah terpasang.
2. Buka terminal di folder ini, lalu:
   \`\`\`bash
   pip install -r requirements.txt
   python train_model.py
   python predict_model.py
   \`\`\`
3. Model tersimpan sebagai \`model.joblib\`.

> Catatan: \`model.joblib\` diunduh terpisah dari sesi browser menggunakan Python 3.14 (Pyodide).
> Gunakan Python versi yang sama untuk memuatnya. Jika berbeda, jalankan
> \`python train_model.py\` untuk membuat ulang model di versi Python Anda.

## Cara memakai untuk data baru

Buka \`predict_model.py\`, ubah variabel \`values\` atau isi \`contoh_input.json\`, kemudian
jalankan:

\`\`\`python
from predict_model import predict

hasil = predict({
${report.features
  .slice(0, 8)
  .map((feature) => `    ${JSON.stringify(feature)}: "isi_nilai",`)
  .join("\n")}
})
print(hasil)
\`\`\`

Nilai kosong akan diimputasi otomatis dengan median (numerik) atau modus (kategorikal).

## Metrik model terbaik

${
  report.task === "classification"
    ? `- Accuracy: ${formatPercent(best?.metrics.accuracy)}
- Precision (weighted): ${formatPercent(best?.metrics.precision)}
- Recall (weighted): ${formatPercent(best?.metrics.recall)}
- F1-score (weighted): ${formatPercent(best?.metrics.f1)}
- ROC-AUC: ${best?.metrics.rocAuc != null ? formatNumber(best.metrics.rocAuc, 4) : "—"}
- CV score: ${formatMetricSafe(best?.metrics.cvScore, report.task)}`
    : `- R²: ${formatNumber(best?.metrics.r2, 4)}
- RMSE: ${formatNumber(best?.metrics.rmse, 4)}
- MAE: ${formatNumber(best?.metrics.mae, 4)}
- MAPE: ${formatPercent(best?.metrics.mape)}
- CV score: ${formatMetricSafe(best?.metrics.cvScore, report.task)}`
}

## Catatan

- Script memakai scikit-learn 1.8+ dan pandas 2.2+. Versi library yang berbeda dapat
  menghasilkan angka yang sedikit berbeda.
- Parameter model serta preprocessing disusun agar semirip mungkin dengan aplikasi.
- Untuk dataset yang sangat besar, latih di mesin dengan RAM memadai.
`;
}

function formatMetricSafe(value: number | null | undefined, task: TrainingReport["task"]): string {
  if (value === null || value === undefined) return "—";
  return task === "classification" ? formatPercent(value) : formatNumber(value, 4);
}

function buildComparisonCsv(report: TrainingReport): string {
  const header = [
    "model",
    "key",
    "status",
    report.task === "classification" ? "f1" : "r2",
    "cv_score",
    "cv_std",
    "accuracy_or_rmse",
    "roc_auc_or_mae",
    report.task === "classification" ? "pr_auc" : "mape",
    "brier_score",
    "train_score",
    "baseline_score",
    "overfit_gap",
    "stability",
    "train_seconds",
  ];
  const rows = report.models.map((model) => [
    model.name,
    model.key,
    model.error ? `gagal: ${model.error}` : "berhasil",
    report.task === "classification" ? (model.metrics.f1 ?? "") : (model.metrics.r2 ?? ""),
    model.metrics.cvScore ?? "",
    model.metrics.cvStd ?? "",
    report.task === "classification" ? (model.metrics.accuracy ?? "") : (model.metrics.rmse ?? ""),
    report.task === "classification" ? (model.metrics.rocAuc ?? "") : (model.metrics.mae ?? ""),
    report.task === "classification" ? (model.metrics.prAuc ?? "") : (model.metrics.mape ?? ""),
    model.metrics.brierScore ?? "",
    model.metrics.trainScore ?? "",
    model.metrics.baselineScore ?? "",
    model.metrics.overfitGap ?? "",
    model.metrics.stability ?? "",
    model.trainSeconds,
  ]);
  return buildCsv(header, rows);
}

function buildImportanceCsv(report: TrainingReport): string {
  const best = report.models.find((model) => model.key === (report.outputKey ?? report.bestKey));
  const rows = (best?.featureImportance ?? []).map((item) => [item.name, item.value]);
  return buildCsv(["feature", "relative_importance"], rows);
}

function buildAnalysisJson(input: ProjectFilesInput): string {
  const { report, config, dataset } = input;
  return JSON.stringify(
    {
      app: "AutoML Studio",
      generatedAt: new Date().toISOString(),
      dataset: {
        fileName: dataset.fileName,
        rows: report.datasetInfo.rows,
        features: report.features,
        target: report.target,
        task: report.task,
      },
      config,
      bestModel: (report.outputKey ?? report.bestKey),
      models: report.models.map((model) => ({
        key: model.key,
        name: model.name,
        metrics: model.metrics,
        error: model.error ?? null,
        hyperparameters: model.hyperparameters ?? {},
      })),
      preprocessing: report.preprocessing,
      warnings: report.warnings,
    },
    null,
    2,
  );
}

function buildModelCard(input: ProjectFilesInput): string {
  const { report, config, dataset } = input;
  const models = successfulModels(report);
  const best = models.find((model) => model.key === (report.outputKey ?? report.bestKey)) ?? models[0];
  const metric = report.task === "classification" ? "F1-score weighted" : "R²";
  return `# Model Card — AutoML Studio

## Ringkasan
- **Nama sesi:** ${projectBaseName(input)}
- **Dataset:** ${dataset.fileName} (${report.datasetInfo.rows} baris · ${dataset.columns.length} kolom)
- **Task:** ${report.task}
- **Target:** \`${report.target}\`
- **Fitur:** ${report.features.map((feature) => `\`${feature}\``).join(", ")}
- **Model terbaik:** ${best?.name ?? (report.outputKey ?? report.bestKey)} (\`${(report.outputKey ?? report.bestKey)}\`)
- **Metrik pemilihan:** ${metric}; model terbaik dipilih dari pembagian data uji yang sama.
- **Random state:** 42
- **Versi app:** AutoML Studio 1.0.0
- **scikit-learn:** kode dihasilkan untuk scikit-learn >=1.8; model \`.joblib\` diunduh dari browser scikit-learn 1.8

## Kinerja model terbaik
- ${metric} data uji: **${report.task === "classification" ? formatPercent(best?.metrics.f1) : formatNumber(best?.metrics.r2, 4)}**
- Cross-val: **${formatMetricSafe(best?.metrics.cvScore ?? null, report.task)} ± ${formatNumber(best?.metrics.cvStd, 4)}**
- Train score: ${formatMetricSafe(best?.metrics.trainScore ?? null, report.task)}
- Baseline sederhana: ${formatMetricSafe(best?.metrics.baselineScore ?? null, report.task)}
- Overfit gap: ${formatMetricSafe(best?.metrics.overfitGap ?? null, report.task)}
${report.task === "classification" ? `- Accuracy: ${formatPercent(best?.metrics.accuracy)}\n- PR-AUC: ${formatNumber(best?.metrics.prAuc, 4)}\n- Brier score: ${formatNumber(best?.metrics.brierScore, 4)}\n- ROC-AUC: ${formatNumber(best?.metrics.rocAuc, 4)}\n- Class imbalance: ${best?.metrics.classImbalance != null ? `${formatNumber(best?.metrics.classImbalance, 1)}:1` : "—"}` : `- RMSE: ${formatNumber(best?.metrics.rmse, 4)}\n- MAE: ${formatNumber(best?.metrics.mae, 4)}\n- MAPE: ${formatPercent(best?.metrics.mape)}`}
${best?.metrics.overfitWarning ? `\n> Peringatan: ${best.metrics.overfitWarning}\n` : ""}
## Konfigurasi
- test_size: ${config.testSize}
- cv_folds: ${config.cvFolds}
- optimize: ${config.optimize}
- algorithms: ${config.algorithms.join(", ")}
- model terbaik key: ${(report.outputKey ?? report.bestKey)}

## Preprocessing
- numeric: ${report.preprocessing.numeric.join(", ") || "—"}
- categorical: ${report.preprocessing.categorical.join(", ") || "—"}
- numeric imputation: median
- categorical imputation: most frequent
- scaling: StandardScaler (numeric); scaled=${report.preprocessing.scaled}
- encoding: OneHotEncoder handle_unknown=ignore max_categories=30
- missing filled: ${report.preprocessing.missingFilled}
- encoded features: ${report.preprocessing.encodedFeatures}
- dropped: ${report.preprocessing.dropped.join(", ") || "—"}

## Data quality & warnings
${[...report.warnings, ...report.preprocessing.notes].map((warning) => `- ${warning}`).join("\n") || "- Tidak ada peringatan."}

## Reproducibility
- \`python train_model.py\`
- \`python predict_model.py\`
- \`model.joblib\` berisi pipeline preprocessing + estimator + \`TARGET_CLASSES\` + versi scikit-learn.
- Dataset mentah dipakai di \`dataset.csv\`; output tetap dibuat di komputer pengguna.
- Cek \`model_manifest.json\` untuk snapshot konfigurasi.

## Batasan
- Hasil pada data uji/CV **tidak menjamin performa pada data baru**.
- **Bisa terjadi overfitting**; lihat train score vs uji vs CV dan gap.
- **Bisa terjadi bias/imbalance**; lihat distribusi kelas, recall per kelas, PR-AUC, calibration; \`class_weight=balanced\` otomatis jika imbalance.
- **Target leakage** berbahaya; buang kolom yang membocorkan target.
- Missing/kategori baru ditangani imputasi/unknown, tetapi distribusi data sangat beda bisa menurunkan kualitas.
- F1/R² bukan kebenaran semantik; **hasil bukan keputusan final**.
- **No server/database**; data/model berhenti di perangkat saat tab ditutup.
- Untuk domain kritis, evaluasi manusia + validasi eksternal + privasi + compliance.
`;
}

function buildManifest(input: ProjectFilesInput): string {
  const { report, config, dataset } = input;
  const models = successfulModels(report);
  const best = models.find((model) => model.key === (report.outputKey ?? report.bestKey)) ?? models[0];
  return JSON.stringify(
    {
      schemaVersion: 1,
      app: "AutoML Studio",
      appVersion: "1.0.0",
      generatedAt: new Date().toISOString(),
      dataset: {
        fileName: dataset.fileName,
        source: dataset.source,
        rows: report.datasetInfo.rows,
        columns: dataset.columns.length,
        target: report.target,
        features: report.features,
        task: report.task,
        classes: report.datasetInfo.classes ?? [],
        classDistribution: report.datasetInfo.classDistribution ?? [],
      },
      config,
      preprocessing: report.preprocessing,
      randomState: 42,
      scikitLearn: { required: ">=1.8", browserBuild: "1.8.0", pythonBrowser: "3.14.2" },
      bestModel: {
        key: (report.outputKey ?? report.bestKey),
        name: best?.name ?? (report.outputKey ?? report.bestKey),
        family: best?.algorithmFamily ?? null,
        hyperparameters: best?.hyperparameters ?? {},
        metrics: best?.metrics ?? {},
        featureImportance: best?.featureImportance ?? [],
      },
      selection: {
        primaryMetric: report.task === "classification" ? "f1" : "r2",
        sameSplit: true,
        cvFolds: config.cvFolds,
        testSize: config.testSize,
        optimize: config.optimize,
      },
      models: models.map((model) => ({
        key: model.key,
        name: model.name,
        metrics: model.metrics,
        hyperparameters: model.hyperparameters ?? {},
        trainSeconds: model.trainSeconds,
      })),
      warnings: [...report.warnings, ...report.preprocessing.notes],
      artifacts: [
        "model.joblib",
        "train_model.py",
        "predict_model.py",
        "model_card.md",
        "hasil_analisis.json",
        "model_comparison.csv",
        "prediksi_data_uji.csv",
        "riwayat_prediksi.csv",
        "laporan_model.pdf",
      ],
    },
    null,
    2,
  );
}

export function buildProjectFiles(input: ProjectFilesInput): ProjectFile[] {
  const { dataset, report } = input;
  if (report.task === "clustering") {
    return buildClusteringProjectFiles(input);
  }
  const files: ProjectFile[] = [
    { name: "train_model.py", content: buildTrainScript(input) },
    { name: "predict_model.py", content: buildPredictScript(input) },
    { name: "requirements.txt", content: buildRequirements() },
    { name: "README.md", content: buildReadme(input) },
    {
      name: "dataset.csv",
      content: buildCsv(
        dataset.columns,
        dataset.rows.map((row) => row.map((cell) => cell)),
      ),
    },
    {
      name: "contoh_input.json",
      content: JSON.stringify(exampleValues(input), null, 2),
    },
    { name: "model_comparison.csv", content: buildComparisonCsv(report) },
    { name: "feature_importance.csv", content: buildImportanceCsv(report) },
    { name: "hasil_analisis.json", content: buildAnalysisJson(input) },
    { name: "model_card.md", content: buildModelCard(input) },
    { name: "model_manifest.json", content: buildManifest(input) },
  ];
  return files;
}

export function projectBaseName(input: ProjectFilesInput): string {
  const datasetName = input.dataset.fileName.replace(/\.[^.]+$/, "");
  const suffix = input.report.task === "clustering" ? "-clustering" : "";
  return `automl-${slugify(datasetName) || "hasil"}${suffix}`;
}
