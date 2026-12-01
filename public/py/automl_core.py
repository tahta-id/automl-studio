"""
AutoML Studio — core machine learning engine.

File ini dijalankan di dalam browser melalui Pyodide (CPython -> WebAssembly).
Semua data tetap berada di komputer pengguna. Fungsi utama:

    prepare(dataset_json, config_json) -> ringkasan dataset & state pelatihan
    train_model(model_key)             -> latih satu algoritma + evaluasi
    finalize_best(model_key)           -> latih ulang model terbaik pada seluruh data
    predict(values_json)               -> prediksi dari form manual
    export_predictions_csv()           -> CSV prediksi data uji
    export_model_base64()              -> model .joblib (base64)
    reset_state()                      -> bersihkan state
"""

import base64
import io
import json
import math
import time

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import (
    ExtraTreesClassifier,
    ExtraTreesRegressor,
    HistGradientBoostingClassifier,
    HistGradientBoostingRegressor,
    RandomForestClassifier,
    RandomForestRegressor,
)
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.linear_model import ElasticNet, Lasso, LinearRegression, LogisticRegression, Ridge
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    mean_absolute_percentage_error,
    mean_squared_error,
    precision_score,
    precision_recall_fscore_support,
    r2_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import (
    GridSearchCV,
    KFold,
    StratifiedKFold,
    cross_validate,
    train_test_split,
)
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder, OneHotEncoder, StandardScaler
from sklearn.svm import SVC, SVR
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor

STATE = {}
RANDOM_STATE = 42

MODEL_NAMES = {
    "logistic_regression": "Logistic Regression",
    "decision_tree": "Decision Tree",
    "random_forest": "Random Forest",
    "hist_gradient_boosting": "Gradient Boosting",
    "svm": "Support Vector Machine",
    "knn": "K-Nearest Neighbors",
    "naive_bayes": "Naive Bayes",
    "extra_trees": "Extra Trees",
    "linear_regression": "Linear Regression",
    "ridge": "Ridge Regression",
    "lasso": "Lasso Regression",
    "elastic_net": "ElasticNet Regression",
    "decision_tree_regressor": "Decision Tree Regressor",
    "random_forest_regressor": "Random Forest Regressor",
    "extra_trees_regressor": "Extra Trees Regressor",
    "hist_gradient_boosting_regressor": "Gradient Boosting Regressor",
    "svr": "Support Vector Regressor",
    "knn_regressor": "K-Nearest Neighbors Regressor",
}

HYPERPARAM_KEYS = {
    "C",
    "max_depth",
    "min_samples_leaf",
    "n_estimators",
    "learning_rate",
    "max_iter",
    "n_neighbors",
    "alpha",
    "gamma",
    "kernel",
    "solver",
    "max_leaf_nodes",
    "l1_ratio",
    "selection",
}


def _json_ready(obj):
    if isinstance(obj, dict):
        return {str(key): _json_ready(value) for key, value in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_json_ready(value) for value in obj]
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating, float)):
        number = float(obj)
        return None if not math.isfinite(number) else number
    if isinstance(obj, (np.bool_,)):
        return bool(obj)
    if isinstance(obj, np.ndarray):
        return _json_ready(obj.tolist())
    return obj


def _dump(obj):
    return json.dumps(_json_ready(obj), ensure_ascii=False)


def _round(value, digits=4):
    if value is None:
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(number):
        return None
    return round(number, digits)


def _label(value):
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


def _clean_frame_values(value):
    if value is None:
        return np.nan
    try:
        if pd.isna(value):
            return np.nan
    except (TypeError, ValueError):
        pass
    text = str(value).strip()
    return np.nan if text == "" else text


def _build_preprocessor(numeric_features, categorical_features):
    transformers = []
    if numeric_features:
        transformers.append(
            (
                "num",
                Pipeline(
                    [
                        ("imputer", SimpleImputer(strategy="median")),
                        ("scaler", StandardScaler()),
                    ]
                ),
                numeric_features,
            )
        )
    if categorical_features:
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
                categorical_features,
            )
        )
    return ColumnTransformer(transformers=transformers, remainder="drop")


def _rf_estimators(n_train):
    if n_train > 40000:
        return 80
    if n_train > 15000:
        return 110
    return 160


def _make_estimator(key, task, n_train, balance, params=None):
    params = dict(params or {})
    if key == "logistic_regression":
        base = {
            "max_iter": 1500,
            "class_weight": "balanced" if balance else None,
        }
        base.update(params)
        return LogisticRegression(random_state=RANDOM_STATE, **base)
    if key == "decision_tree":
        return DecisionTreeClassifier(
            random_state=RANDOM_STATE,
            class_weight="balanced" if balance else None,
            **params,
        )
    if key == "random_forest":
        base = {
            "n_estimators": _rf_estimators(n_train),
            "max_depth": None,
            "min_samples_leaf": 1,
            "class_weight": "balanced" if balance else None,
        }
        base.update(params)
        return RandomForestClassifier(random_state=RANDOM_STATE, n_jobs=1, **base)
    if key == "hist_gradient_boosting":
        base = {
            "max_iter": 180 if n_train <= 20000 else 120,
            "learning_rate": 0.1,
            "max_leaf_nodes": 31,
            "min_samples_leaf": 20 if n_train >= 200 else 5,
        }
        base.update(params)
        return HistGradientBoostingClassifier(random_state=RANDOM_STATE, **base)
    if key == "svm":
        base = {
            "C": 1.0,
            "kernel": "rbf",
            "gamma": "scale",
            "probability": True,
            "class_weight": "balanced" if balance else None,
        }
        base.update(params)
        return SVC(random_state=RANDOM_STATE, **base)
    if key == "knn":
        base = {"n_neighbors": min(5, max(1, n_train - 1))}
        base.update(params)
        return KNeighborsClassifier(**base)
    if key == "naive_bayes":
        return GaussianNB(**params)
    if key == "extra_trees":
        base = {
            "n_estimators": _rf_estimators(n_train),
            "max_depth": None,
            "min_samples_leaf": 1,
            "class_weight": "balanced" if balance else None,
        }
        base.update(params)
        return ExtraTreesClassifier(random_state=RANDOM_STATE, n_jobs=1, **base)
    if key == "linear_regression":
        return LinearRegression(**params)
    if key == "ridge":
        base = {"alpha": 1.0}
        base.update(params)
        return Ridge(**base)
    if key == "lasso":
        base = {"alpha": 0.001, "max_iter": 10000, "selection": "cyclic"}
        base.update(params)
        return Lasso(random_state=RANDOM_STATE, **base)
    if key == "elastic_net":
        base = {"alpha": 0.001, "l1_ratio": 0.5, "max_iter": 10000, "selection": "cyclic"}
        base.update(params)
        return ElasticNet(random_state=RANDOM_STATE, **base)
    if key == "decision_tree_regressor":
        return DecisionTreeRegressor(random_state=RANDOM_STATE, **params)
    if key == "random_forest_regressor":
        base = {
            "n_estimators": _rf_estimators(n_train),
            "max_depth": None,
            "min_samples_leaf": 1,
        }
        base.update(params)
        return RandomForestRegressor(random_state=RANDOM_STATE, n_jobs=1, **base)
    if key == "extra_trees_regressor":
        base = {
            "n_estimators": _rf_estimators(n_train),
            "max_depth": None,
            "min_samples_leaf": 1,
        }
        base.update(params)
        return ExtraTreesRegressor(random_state=RANDOM_STATE, n_jobs=1, **base)
    if key == "hist_gradient_boosting_regressor":
        base = {
            "max_iter": 180 if n_train <= 20000 else 120,
            "learning_rate": 0.1,
            "max_leaf_nodes": 31,
            "min_samples_leaf": 20 if n_train >= 200 else 5,
        }
        base.update(params)
        return HistGradientBoostingRegressor(random_state=RANDOM_STATE, **base)
    if key == "svr":
        base = {"C": 1.0, "kernel": "rbf", "gamma": "scale"}
        base.update(params)
        return SVR(**base)
    if key == "knn_regressor":
        base = {"n_neighbors": min(5, max(1, n_train - 1))}
        base.update(params)
        return KNeighborsRegressor(**base)
    raise ValueError(f"Algoritma tidak dikenal: {key}")


def _model_pipeline(key, task, n_train, balance, numeric_features, categorical_features, params=None):
    return Pipeline(
        [
            ("preprocessor", _build_preprocessor(numeric_features, categorical_features)),
            ("model", _make_estimator(key, task, n_train, balance, params)),
        ]
    )


def _grid_for(key, n_train):
    grids = {
        "logistic_regression": {"model__C": [0.1, 1.0, 10.0]},
        "decision_tree": {
            "model__max_depth": [None, 6, 12],
            "model__min_samples_leaf": [1, 4],
        },
        "random_forest": {
            "model__max_depth": [None, 14],
            "model__min_samples_leaf": [1, 4],
        },
        "hist_gradient_boosting": {
            "model__learning_rate": [0.06, 0.14],
            "model__max_iter": [150, 300],
        },
        "svm": {"model__C": [0.5, 2.0, 10.0]},
        "knn": {"model__n_neighbors": [3, 5, 9]},
        "extra_trees": {
            "model__max_depth": [None, 14],
            "model__min_samples_leaf": [1, 4],
        },
        "decision_tree_regressor": {
            "model__max_depth": [None, 6, 12],
            "model__min_samples_leaf": [1, 4],
        },
        "random_forest_regressor": {
            "model__max_depth": [None, 14],
            "model__min_samples_leaf": [1, 4],
        },
        "hist_gradient_boosting_regressor": {
            "model__learning_rate": [0.06, 0.14],
            "model__max_iter": [150, 300],
        },
        "svr": {"model__C": [0.5, 2.0, 10.0]},
        "knn_regressor": {"model__n_neighbors": [3, 5, 9]},
        "lasso": {"model__alpha": [0.0001, 0.001, 0.01, 0.1]},
        "elastic_net": {"model__alpha": [0.0001, 0.001, 0.01], "model__l1_ratio": [0.2, 0.5, 0.8]},
        "extra_trees_regressor": {
            "model__max_depth": [None, 14],
            "model__min_samples_leaf": [1, 4],
        },
    }
    grid = grids.get(key)
    if not grid:
        return {}
    if "model__n_neighbors" in grid:
        grid = dict(grid)
        grid["model__n_neighbors"] = [
            value for value in grid["model__n_neighbors"] if value < n_train
        ]
        if not grid["model__n_neighbors"]:
            grid["model__n_neighbors"] = [1]
    return grid


def _clean_feature_names(names, numeric_features, categorical_features):
    original = []
    for name in names:
        if name.startswith("num__"):
            original.append(name[5:])
            continue
        if name.startswith("cat__"):
            rest = name[5:]
            matched = None
            for column in sorted(categorical_features, key=len, reverse=True):
                if rest == column or rest.startswith(column + "_"):
                    matched = column
                    break
            original.append(matched if matched is not None else rest)
            continue
        original.append(name)
    return original


def _feature_importance(pipeline, X_test, y_test, task):
    try:
        model = pipeline.named_steps["model"]
        preprocessor = pipeline.named_steps["preprocessor"]
        values = None
        names = None
        if hasattr(model, "feature_importances_"):
            values = np.asarray(model.feature_importances_, dtype=float)
            names = list(preprocessor.get_feature_names_out())
            names = _clean_feature_names(
                names,
                STATE.get("numeric_features", []),
                STATE.get("categorical_features", []),
            )
        elif hasattr(model, "coef_"):
            coef = np.asarray(model.coef_, dtype=float)
            values = np.abs(coef).mean(axis=0) if coef.ndim > 1 else np.abs(coef)
            names = list(preprocessor.get_feature_names_out())
            names = _clean_feature_names(
                names,
                STATE.get("numeric_features", []),
                STATE.get("categorical_features", []),
            )
        else:
            sample_size = min(len(X_test), 600)
            result = permutation_importance(
                pipeline,
                X_test,
                y_test,
                n_repeats=4,
                random_state=RANDOM_STATE,
                max_samples=sample_size,
                n_jobs=1,
            )
            values = np.clip(np.asarray(result.importances_mean, dtype=float), 0, None)
            names = list(STATE.get("features", []))

        if values is None or names is None or len(values) != len(names):
            return []
        grouped = {}
        for feature, value in zip(names, values):
            value = float(value)
            if not math.isfinite(value):
                continue
            grouped[feature] = grouped.get(feature, 0.0) + abs(value)
        if not grouped:
            return []
        total = sum(grouped.values())
        if total <= 0:
            return []
        items = [
            {"name": name, "value": round(value / total, 5)}
            for name, value in grouped.items()
        ]
        items.sort(key=lambda item: item["value"], reverse=True)
        return items[:12]
    except Exception as error:
        print(f"FEATURE_IMPORTANCE_ERROR: {error}")
        return []


def _classification_metrics(y_test, predictions, probabilities, labels, class_names=None):
    metrics = {
        "accuracy": _round(accuracy_score(y_test, predictions)),
        "precision": _round(precision_score(y_test, predictions, average="weighted", zero_division=0)),
        "recall": _round(recall_score(y_test, predictions, average="weighted", zero_division=0)),
        "f1": _round(f1_score(y_test, predictions, average="weighted", zero_division=0)),
        "rocAuc": None,
        "prAuc": None,
        "brierScore": None,
        "calibration": [],
        "classMetrics": _class_metrics(y_test, predictions, labels, class_names),
    }
    if probabilities is not None:
        try:
            unique_classes = np.unique(y_test)
            if len(unique_classes) == 2:
                metrics["rocAuc"] = _round(roc_auc_score(y_test, probabilities[:, 1]))
            elif len(unique_classes) > 2:
                try:
                    metrics["rocAuc"] = _round(
                        roc_auc_score(
                            y_test,
                            probabilities,
                            average="weighted",
                            multi_class="ovr",
                        )
                    )
                except TypeError:
                    metrics["rocAuc"] = _round(
                        roc_auc_score(y_test, probabilities, average="weighted")
                    )
        except Exception:
            metrics["rocAuc"] = None
        try:
            unique_classes = np.unique(y_test)
            if len(unique_classes) == 2:
                positive_scores = np.asarray(probabilities[:, 1], dtype=float)
                metrics["prAuc"] = _round(average_precision_score(y_test, positive_scores))
                metrics["brierScore"] = _round(brier_score_loss(y_test, positive_scores))
                metrics["calibration"] = _calibration_bins(y_test, positive_scores)
        except Exception:
            metrics["prAuc"] = None
            metrics["brierScore"] = None
            metrics["calibration"] = []
    conf = confusion_matrix(y_test, predictions, labels=labels)
    return metrics, {
        "labels": [_label(label) for label in labels],
        "matrix": conf.tolist(),
    }


def _calibration_bins(y_true, probabilities, bins=10):
    y_true = np.asarray(y_true)
    probabilities = np.asarray(probabilities, dtype=float)
    out = []
    edges = np.linspace(0.0, 1.0, bins + 1)
    for index in range(bins):
        low, high = edges[index], edges[index + 1]
        mask = (probabilities >= low) & (probabilities < high if index < bins - 1 else probabilities <= high)
        count = int(mask.sum())
        if count == 0:
            continue
        out.append(
            {
                "bin": f"{low:.1f}-{high:.1f}",
                "count": count,
                "avgConfidence": _round(float(probabilities[mask].mean())),
                "accuracy": _round(float(y_true[mask].mean())),
            }
        )
    return out


def _class_metrics(y_test, predictions, labels, class_names=None):
    precision, recall, f1, support = precision_recall_fscore_support(
        y_test,
        predictions,
        labels=labels,
        zero_division=0,
    )
    names = list(class_names) if class_names is not None else labels
    return [
        {
            "label": _label(names[index]) if index < len(names) else _label(labels[index]),
            "precision": _round(precision[index]),
            "recall": _round(recall[index]),
            "f1": _round(f1[index]),
            "support": int(support[index]),
        }
        for index in range(len(labels))
    ]


def _regression_metrics(y_test, predictions):
    mse = mean_squared_error(y_test, predictions)
    nonzero = np.asarray(y_test) != 0
    mape = None
    if np.any(nonzero):
        try:
            mape = _round(mean_absolute_percentage_error(np.asarray(y_test)[nonzero], np.asarray(predictions)[nonzero]))
        except Exception:
            mape = None
    return {
        "r2": _round(r2_score(y_test, predictions)),
        "rmse": _round(math.sqrt(mse)),
        "mae": _round(mean_absolute_error(y_test, predictions)),
        "mape": mape,
    }


def _sample_points(y_test, predictions, probabilities, classes, task, max_points=280):
    n = len(y_test)
    if n == 0:
        return []
    if n <= max_points:
        indices = list(range(n))
    else:
        indices = sorted(set(int(round(value)) for value in np.linspace(0, n - 1, max_points)))
    points = []
    for index in indices:
        if task == "classification":
            predicted_index = int(predictions[index])
            actual_index = int(y_test[index])
            label = _label(classes[predicted_index])
            probability = None
            if probabilities is not None:
                probability = _round(float(probabilities[index][predicted_index]), 4)
            points.append(
                {
                    "actual": _label(classes[actual_index]),
                    "predicted": label,
                    "probability": probability,
                }
            )
        else:
            points.append(
                {
                    "actual": _round(float(y_test[index])),
                    "predicted": _round(float(predictions[index])),
                }
            )
    return points


def _test_preview(y_test, predictions, probabilities, classes, task, max_points=8):
    return _sample_points(y_test, predictions, probabilities, classes, task, max_points=max_points)


def _friendly_error(error):
    text = str(error)
    if "at least 2 classes" in text or "needs samples of at least 2 classes" in text:
        return "Target hanya memiliki satu kelas valid. Tambahkan data atau pilih target lain."
    if "minimum" in text and "samples" in text:
        return "Data terlalu sedikit untuk algoritma ini. Tambahkan baris atau pilih model lain."
    if "could not convert string to float" in text:
        return "Terdapat nilai non-angka pada target regresi. Periksa tipe kolom target."
    return text[:400]


def prepare(dataset_json, config_json):
    started = time.time()
    dataset = json.loads(dataset_json) if isinstance(dataset_json, str) else dict(dataset_json)
    config = json.loads(config_json) if isinstance(config_json, str) else dict(config_json)

    columns = list(dataset.get("columns") or [])
    rows = list(dataset.get("rows") or [])
    meta = list(dataset.get("meta") or [])
    meta_map = {item.get("name"): item for item in meta}
    target = config.get("target")
    task = config.get("task", "classification")
    requested_features = [feature for feature in config.get("features", []) if feature in columns and feature != target]
    test_size = float(config.get("testSize", 0.2))
    test_size = min(0.4, max(0.1, test_size))
    warnings = []
    notes = []

    if not target or target not in columns:
        raise ValueError("Kolom target tidak ditemukan.")
    if len(requested_features) == 0:
        raise ValueError("Pilih minimal satu fitur untuk melatih model.")
    if len(rows) < 18:
        raise ValueError("Dataset terlalu kecil. Diperlukan minimal 18 baris data untuk melatih model.")

    df = pd.DataFrame(rows, columns=columns)
    if len(df) < 18:
        raise ValueError("Dataset terlalu kecil setelah dibaca.")

    if task == "classification":
        labels = df[target].map(_label)
        valid = labels != ""
        removed_target = int((~valid).sum())
        df = df.loc[valid].copy()
        labels = labels.loc[valid]
        if removed_target > 0:
            warnings.append(f"{removed_target} baris tanpa nilai target dihapus.")
        counts = labels.value_counts()
        too_small = counts[counts < 2].index.tolist()
        if too_small:
            keep = labels.isin(counts[counts >= 2].index)
            df = df.loc[keep].copy()
            labels = labels.loc[keep]
            warnings.append(
                f"Kelas dengan kurang dari 2 contoh dihapus: {', '.join(str(item) for item in too_small[:6])}."
            )
        if labels.nunique() < 2:
            raise ValueError("Target klasifikasi harus memiliki minimal dua kelas.")
        if labels.nunique() > 50:
            raise ValueError(
                "Target memiliki lebih dari 50 kelas. Gunakan regresi atau gabungkan kelas terlebih dahulu."
            )
        label_encoder = LabelEncoder()
        y = label_encoder.fit_transform(labels.astype(str))
        classes = [_label(item) for item in label_encoder.classes_.tolist()]
        class_counts = np.bincount(y)
        balance = bool(len(class_counts) > 0 and class_counts.max() / max(1, class_counts.min()) >= 3)
        if balance:
            notes.append("Distribusi kelas tidak seimbang; bobot kelas otomatis disesuaikan.")
        target_numeric = False
    else:
        y_numeric = pd.to_numeric(df[target], errors="coerce")
        valid = y_numeric.notna()
        removed_target = int((~valid).sum())
        df = df.loc[valid].copy()
        y_numeric = y_numeric.loc[valid]
        if removed_target > 0:
            warnings.append(f"{removed_target} baris dengan target non-angka dihapus.")
        y = y_numeric.astype(float).to_numpy()
        classes = []
        balance = False
        label_encoder = None
        target_numeric = True
        if len(y) < 12:
            raise ValueError("Dataset regresi terlalu kecil setelah pembersihan target.")
        if len(y) < 30:
            notes.append("Dataset regresi kecil; hasil evaluasi bisa kurang stabil.")

    df = df.reset_index(drop=True)
    y = np.asarray(y)

    numeric_features = []
    categorical_features = []
    dropped = []
    for feature in requested_features:
        if df[feature].isna().all():
            dropped.append(feature)
            continue
        if df[feature].nunique(dropna=True) <= 1:
            dropped.append(feature)
            continue
        kind = meta_map.get(feature, {}).get("kind")
        if kind == "numeric":
            converted = pd.to_numeric(df[feature], errors="coerce")
            if converted.notna().sum() < 2:
                dropped.append(feature)
                continue
            df[feature] = converted
            numeric_features.append(feature)
        else:
            df[feature] = df[feature].map(_clean_frame_values)
            categorical_features.append(feature)

    if dropped:
        warnings.append(f"Fitur konstan/kosong tidak dipakai: {', '.join(dropped)}.")
    features = numeric_features + categorical_features
    if not features:
        raise ValueError("Semua fitur tidak valid setelah pemeriksaan tipe data.")

    high_cardinality = [
        feature
        for feature in categorical_features
        if df[feature].nunique(dropna=True) > 50
    ]
    if high_cardinality:
        notes.append(
            "Kategori pada "
            + ", ".join(high_cardinality[:4])
            + " dibatasi menjadi 30 kategori paling sering + kategori lain."
        )

    X = df[features].copy()
    missing_filled = int(X.isna().sum().sum())
    if missing_filled > 0:
        notes.append(f"{missing_filled} nilai kosong diisi otomatis (median / modus).")

    if len(df) < 18:
        raise ValueError("Data valid terlalu sedikit setelah pembersihan. Periksa missing value dan target.")

    stratify = None
    if task == "classification":
        min_count = int(np.bincount(y).min())
        if min_count >= 2 and len(df) * test_size >= len(np.unique(y)):
            stratify = y
    try:
        X_train, X_test, y_train, y_test = train_test_split(
            X,
            y,
            test_size=test_size,
            random_state=RANDOM_STATE,
            stratify=stratify,
        )
    except ValueError:
        X_train, X_test, y_train, y_test = train_test_split(
            X,
            y,
            test_size=test_size,
            random_state=RANDOM_STATE,
        )
        warnings.append("Split stratifikasi tidak dapat dilakukan; data dibagi secara acak.")

    if len(X_train) < 10:
        raise ValueError("Data latih terlalu sedikit. Kurangi ukuran data uji atau tambah baris.")

    requested_cv = int(config.get("cvFolds", 5))
    max_folds = min(requested_cv, 10, max(2, len(X_train) // 2))
    if task == "classification":
        max_folds = min(max_folds, int(np.bincount(y_train).min()))
    cv_folds = max(2, max_folds)
    if cv_folds < 2:
        cv_folds = 0
        warnings.append("Data terlalu kecil untuk cross-validation; evaluasi hanya memakai data uji.")

    # Hitung jumlah fitur setelah encoding (tanpa mengubah data latih).
    try:
        preview_transformer = _build_preprocessor(numeric_features, categorical_features)
        encoded = preview_transformer.fit_transform(X_train)
        encoded_features = int(encoded.shape[1])
    except Exception:
        encoded_features = 0

    if task == "classification":
        distribution = (
            pd.Series([classes[int(value)] for value in y])
            .value_counts()
            .reset_index()
        )
        distribution.columns = ["label", "count"]
        class_distribution = [
            {"label": str(row["label"]), "count": int(row["count"])}
            for _, row in distribution.iterrows()
        ]
        dataset_classes = classes
    else:
        class_distribution = []
        dataset_classes = []

    STATE.clear()
    STATE.update(
        {
            "task": task,
            "target": target,
            "features": features,
            "numeric_features": numeric_features,
            "categorical_features": categorical_features,
            "classes": classes,
            "label_encoder": label_encoder,
            "balance": balance,
            "X_train": X_train,
            "X_test": X_test,
            "y_train": y_train,
            "y_test": y_test,
            "X_all": X,
            "y_all": y,
            "cv_folds": cv_folds,
            "optimize": bool(config.get("optimize", False)),
            "trained": {},
            "final_pipeline": None,
            "prepare_seconds": time.time() - started,
            "test_indices": list(range(len(df))),
        }
    )

    return _dump(
        {
            "ok": True,
            "task": task,
            "target": target,
            "features": features,
            "datasetInfo": {
                "rows": int(len(df)),
                "trainRows": int(len(X_train)),
                "testRows": int(len(X_test)),
                "featureCount": int(len(features)),
                "classes": dataset_classes,
                "classDistribution": class_distribution,
            },
            "preprocessing": {
                "numeric": numeric_features,
                "categorical": categorical_features,
                "dropped": dropped,
                "missingFilled": missing_filled,
                "encodedFeatures": encoded_features,
                "scaled": True,
                "notes": notes,
            },
            "cvFolds": cv_folds,
            "warnings": warnings,
        }
    )


def train_model(model_key):
    if not STATE:
        raise ValueError("Belum ada dataset yang disiapkan.")
    started = time.time()
    task = STATE["task"]
    numeric_features = STATE["numeric_features"]
    categorical_features = STATE["categorical_features"]
    X_train = STATE["X_train"]
    X_test = STATE["X_test"]
    y_train = STATE["y_train"]
    y_test = STATE["y_test"]
    n_train = len(X_train)

    if task == "classification" and model_key in ("linear_regression", "ridge", "svr", "knn_regressor", "decision_tree_regressor", "random_forest_regressor", "hist_gradient_boosting_regressor"):
        return _dump({"ok": False, "key": model_key, "error": "Algoritma tidak sesuai untuk klasifikasi."})
    if task == "regression" and model_key in ("logistic_regression", "decision_tree", "random_forest", "hist_gradient_boosting", "svm", "knn", "naive_bayes"):
        return _dump({"ok": False, "key": model_key, "error": "Algoritma tidak sesuai untuk regresi."})

    if model_key == "svm" and n_train > 6000:
        return _dump(
            {
                "ok": False,
                "key": model_key,
                "skipped": True,
                "error": "Dilewati otomatis: SVM terlalu berat untuk lebih dari 6.000 baris di browser.",
            }
        )
    if model_key == "svr" and n_train > 6000:
        return _dump(
            {
                "ok": False,
                "key": model_key,
                "skipped": True,
                "error": "Dilewati otomatis: SVR terlalu berat untuk lebih dari 6.000 baris di browser.",
            }
        )

    try:
        pipe = _model_pipeline(
            model_key,
            task,
            n_train,
            STATE["balance"],
            numeric_features,
            categorical_features,
        )
        cv_folds = STATE["cv_folds"]
        primary = "f1_weighted" if task == "classification" else "r2"
        cv_score = None
        cv_std = None
        opt_note = None
        grid = _grid_for(model_key, n_train) if STATE["optimize"] and cv_folds >= 2 else {}
        if STATE["optimize"] and n_train > 8000:
            opt_note = "Optimasi hyperparameter dilewati karena dataset besar; memakai parameter terbaik bawaan."
            grid = {}

        if grid:
            scoring = primary
            search = GridSearchCV(
                pipe,
                grid,
                scoring=scoring,
                cv=StratifiedKFold(n_splits=cv_folds, shuffle=True, random_state=RANDOM_STATE)
                if task == "classification"
                else KFold(n_splits=cv_folds, shuffle=True, random_state=RANDOM_STATE),
                n_jobs=1,
                refit=True,
                error_score="raise",
            )
            search.fit(X_train, y_train)
            pipe = search.best_estimator_
            cv_score = _round(search.best_score_)
            try:
                cv_std = _round(float(search.cv_results_["std_test_score"][search.best_index_]))
            except Exception:
                cv_std = None
        else:
            if cv_folds >= 2:
                cv = (
                    StratifiedKFold(n_splits=cv_folds, shuffle=True, random_state=RANDOM_STATE)
                    if task == "classification"
                    else KFold(n_splits=cv_folds, shuffle=True, random_state=RANDOM_STATE)
                )
                scores = cross_validate(
                    pipe,
                    X_train,
                    y_train,
                    cv=cv,
                    scoring=primary,
                    n_jobs=1,
                    error_score=np.nan,
                )
                valid_scores = scores["test_score"][~np.isnan(scores["test_score"])]
                if len(valid_scores) > 0:
                    cv_score = _round(float(np.mean(valid_scores)))
                    cv_std = _round(float(np.std(valid_scores)))
            pipe.fit(X_train, y_train)

        params = {
            key: value
            for key, value in pipe.named_steps["model"].get_params().items()
            if key in HYPERPARAM_KEYS
        }
        predictions = pipe.predict(X_test)
        probabilities = None
        if task == "classification":
            try:
                probabilities = pipe.predict_proba(X_test)
            except Exception:
                probabilities = None
            labels = list(range(len(STATE["classes"])))
            metrics, confusion = _classification_metrics(
                y_test, predictions, probabilities, labels, STATE["classes"]
            )
            if confusion is not None:
                confusion["labels"] = list(STATE["classes"])
            points = _sample_points(
                y_test, predictions, probabilities, STATE["classes"], task
            )
            preview = _test_preview(
                y_test, predictions, probabilities, STATE["classes"], task
            )
        else:
            metrics = _regression_metrics(y_test, predictions)
            confusion = None
            points = _sample_points(y_test, predictions, None, [], task)
            preview = _test_preview(y_test, predictions, None, [], task)

        metrics["cvScore"] = cv_score
        metrics["cvStd"] = cv_std

        train_predictions = pipe.predict(X_train)
        if task == "classification":
            train_score = _round(accuracy_score(y_train, train_predictions))
            test_score = _round(accuracy_score(y_test, predictions))
            _, counts = np.unique(y_train, return_counts=True)
            baseline_score = _round(float(counts.max() / len(y_train))) if len(y_train) and len(counts) else None
            class_imbalance = _round(float(counts.max() / counts.min())) if len(counts) and counts.min() > 0 else None
            metric_reason = "Model terbaik dipilih dari F1-score weighted pada data uji, dibandingkan dengan model lain pada pembagian data yang sama."
        else:
            train_score = _round(r2_score(y_train, train_predictions))
            test_score = _round(r2_score(y_test, predictions))
            baseline_score = 0.0
            class_imbalance = None
            metric_reason = "Model terbaik dipilih dari R² pada data uji; RMSE/MAE membantu menilai besar kesalahan."

        metrics["trainScore"] = train_score
        metrics["testScore"] = test_score
        metrics["baselineScore"] = baseline_score
        metrics["classImbalance"] = class_imbalance
        metrics["overfitGap"] = _round(train_score - test_score) if train_score is not None and test_score is not None else None
        metrics["stability"] = _round(cv_score - test_score) if cv_score is not None and test_score is not None else None
        metrics["isOverfit"] = bool(metrics["overfitGap"] is not None and metrics["overfitGap"] > 0.1)
        metrics["overfitWarning"] = (
            "Kesenjangan train vs uji cukup besar; pertimbangkan regularisasi, lebih banyak data, atau model lebih sederhana."
            if metrics["isOverfit"]
            else None
        )
        metrics["metricReason"] = metric_reason

        elapsed = time.time() - started
        STATE["trained"][model_key] = {
            "pipeline": pipe,
            "metrics": metrics,
            "params": params,
            "predictions": predictions,
            "probabilities": probabilities,
            "preview": preview,
            "train_seconds": elapsed,
        }

        result = {
            "ok": True,
            "key": model_key,
            "name": MODEL_NAMES.get(model_key, model_key),
            "metrics": metrics,
            "trainSeconds": round(elapsed, 2),
            "confusionMatrix": confusion,
            "predictions": points,
            "preview": preview,
            "hyperparameters": _json_ready(params),
            "cvFolds": cv_folds,
            "notes": [opt_note] if opt_note else [],
        }
        if STATE["optimize"] and grid:
            result["notes"] = ["Hyperparameter dioptimalkan dengan grid search."]
        return _dump(result)
    except Exception as error:
        return _dump(
            {
                "ok": False,
                "key": model_key,
                "error": _friendly_error(error),
                "trainSeconds": round(time.time() - started, 2),
            }
        )


def finalize_best(model_key):
    if not STATE or model_key not in STATE["trained"]:
        raise ValueError("Model terbaik belum tersedia.")
    trained = STATE["trained"][model_key]
    task = STATE["task"]
    started = time.time()
    pipeline = _model_pipeline(
        model_key,
        task,
        len(STATE["X_all"]),
        STATE["balance"],
        STATE["numeric_features"],
        STATE["categorical_features"],
        trained["params"],
    )
    pipeline.fit(STATE["X_all"], STATE["y_all"])
    STATE["final_pipeline"] = pipeline
    STATE["best_key"] = model_key

    importance = _feature_importance(trained["pipeline"], STATE["X_test"], STATE["y_test"], task)
    size_kb = None
    try:
        buffer = io.BytesIO()
        joblib.dump(pipeline, buffer)
        size_kb = round(len(buffer.getvalue()) / 1024, 1)
    except Exception:
        size_kb = None

    return _dump(
        {
            "ok": True,
            "bestKey": model_key,
            "bestName": MODEL_NAMES.get(model_key, model_key),
            "featureImportance": importance,
            "hyperparameters": _json_ready(trained["params"]),
            "modelSizeKb": size_kb,
            "fitSeconds": round(time.time() - started, 2),
            "testPreview": trained.get("preview", []),
        }
    )


def predict(values_json):
    if not STATE or STATE.get("final_pipeline") is None:
        raise ValueError("Model belum siap. Latih model terlebih dahulu.")
    values = json.loads(values_json) if isinstance(values_json, str) else dict(values_json)
    task = STATE["task"]
    features = STATE["features"]
    numeric_features = set(STATE["numeric_features"])

    row = {}
    for feature in features:
        value = values.get(feature)
        if feature in numeric_features:
            row[feature] = pd.to_numeric(pd.Series([value]), errors="coerce").iloc[0]
        else:
            row[feature] = _clean_frame_values(value)
    frame = pd.DataFrame([row], columns=features)
    pipeline = STATE["final_pipeline"]
    prediction = pipeline.predict(frame)[0]

    if task == "classification":
        label = STATE["classes"][int(prediction)]
        probabilities = []
        confidence = None
        try:
            proba = pipeline.predict_proba(frame)[0]
            order = np.argsort(proba)[::-1]
            for index in order:
                probabilities.append(
                    {
                        "label": STATE["classes"][int(index)],
                        "probability": _round(float(proba[index]), 6),
                    }
                )
            confidence = probabilities[0]["probability"] if probabilities else None
        except Exception:
            probabilities = []
        return _dump(
            {
                "ok": True,
                "task": task,
                "value": label,
                "probabilities": probabilities,
                "confidence": confidence,
            }
        )

    return _dump({"ok": True, "task": task, "value": _round(float(prediction), 6)})


def export_predictions_csv():
    if not STATE or STATE.get("best_key") not in STATE.get("trained", {}):
        raise ValueError("Belum ada model terlatih.")
    task = STATE["task"]
    trained = STATE["trained"][STATE["best_key"]]
    predictions = trained["predictions"]
    probabilities = trained["probabilities"]
    X_test = STATE["X_test"].reset_index(drop=True)
    y_test = STATE["y_test"]
    frame = X_test.copy()
    if task == "classification":
        frame["aktual"] = [STATE["classes"][int(value)] for value in y_test]
        frame["prediksi"] = [STATE["classes"][int(value)] for value in predictions]
        if probabilities is not None:
            frame["keyakinan"] = [
                round(float(probabilities[index][int(predictions[index])]), 4)
                for index in range(len(predictions))
            ]
        else:
            frame["keyakinan"] = ""
    else:
        frame["aktual"] = np.asarray(y_test)
        frame["prediksi"] = np.asarray(predictions)
        frame["selisih"] = np.asarray(predictions) - np.asarray(y_test)
    return _dump({"ok": True, "csv": frame.to_csv(index=False)})


def export_model_base64():
    if not STATE or STATE.get("final_pipeline") is None:
        raise ValueError("Model belum siap.")
    bundle = {
        "pipeline": STATE["final_pipeline"],
        "task": STATE["task"],
        "target": STATE["target"],
        "features": STATE["features"],
        "numeric_features": STATE["numeric_features"],
        "categorical_features": STATE["categorical_features"],
        "classes": STATE["classes"],
        "sklearn_version": "1.8.0",
    }
    buffer = io.BytesIO()
    joblib.dump(bundle, buffer)
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    return _dump({"ok": True, "base64": encoded})


def get_state_info():
    return _dump(
        {
            "ok": True,
            "prepared": bool(STATE),
            "trainedModels": list(STATE.get("trained", {}).keys()),
            "bestKey": STATE.get("best_key"),
        }
    )


def reset_state():
    STATE.clear()
    return _dump({"ok": True})
