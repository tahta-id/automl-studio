"""Buat fixture JSON dari automl_core untuk menguji generator kode ekspor.

Jalankan: .venv\\Scripts\\python.exe scripts\\make_fixtures.py
Output : .tmp-gen/fixture-iris.json, .tmp-gen/fixture-tips.json
"""

from __future__ import annotations

import json
import math
import sys
import time
from pathlib import Path

import pandas as pd
from pandas.api.types import is_numeric_dtype

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "public" / "py"))

import automl_core as core  # noqa: E402

COLORS = {
    "logistic_regression": "#6366f1",
    "decision_tree": "#0ea5e9",
    "random_forest": "#10b981",
    "hist_gradient_boosting": "#f59e0b",
    "svm": "#ec4899",
    "knn": "#8b5cf6",
    "naive_bayes": "#f43f5e",
    "linear_regression": "#6366f1",
    "ridge": "#0ea5e9",
    "decision_tree_regressor": "#14b8a6",
    "random_forest_regressor": "#10b981",
    "hist_gradient_boosting_regressor": "#f59e0b",
    "svr": "#ec4899",
    "knn_regressor": "#8b5cf6",
}

FAMILIES = {
    "logistic_regression": "Linear model",
    "decision_tree": "Tree-based",
    "random_forest": "Ensemble",
    "hist_gradient_boosting": "Ensemble",
    "svm": "Kernel method",
    "knn": "Instance-based",
    "naive_bayes": "Probabilistic",
    "linear_regression": "Linear model",
    "ridge": "Linear model",
    "decision_tree_regressor": "Tree-based",
    "random_forest_regressor": "Ensemble",
    "hist_gradient_boosting_regressor": "Ensemble",
    "svr": "Kernel method",
    "knn_regressor": "Instance-based",
}


def build_dataset(path: Path, source: str = "sample") -> tuple[dict, pd.DataFrame]:
    frame = pd.read_csv(path)
    columns = list(frame.columns)
    rows = json.loads(frame.to_json(orient="values", force_ascii=False))
    # JSON mengubah NaN menjadi null.
    meta = []
    for column in columns:
        series = frame[column]
        non_null = series.dropna()
        numeric = is_numeric_dtype(series)
        kind = "numeric" if numeric else "categorical"
        item = {
            "name": column,
            "kind": kind,
            "missing": int(series.isna().sum()),
            "unique": int(non_null.nunique()),
            "sampleValues": [str(value) for value in non_null.unique()[:5]],
            "uniqueRatio": round(float(non_null.nunique()) / max(1, len(series)), 4),
        }
        if numeric:
            numeric_values = pd.to_numeric(non_null, errors="coerce").dropna()
            if len(numeric_values):
                item.update(
                    {
                        "min": float(numeric_values.min()),
                        "max": float(numeric_values.max()),
                        "mean": round(float(numeric_values.mean()), 4),
                        "median": round(float(numeric_values.median()), 4),
                    }
                )
        else:
            counts = non_null.astype(str).value_counts().head(8)
            item["topValues"] = [str(value) for value in counts.index]
        meta.append(item)
    dataset = {
        "fileName": path.name,
        "source": source,
        "columns": columns,
        "rows": rows,
        "meta": meta,
        "rowCount": int(len(frame)),
        "warnings": [],
    }
    return dataset, frame


def run_case(name: str, filename: str, target: str, task: str, features: list[str], keys: list[str]):
    dataset, _ = build_dataset(ROOT / "public" / "samples" / filename)
    config = {
        "target": target,
        "task": task,
        "features": features,
        "testSize": 0.2,
        "cvFolds": 5,
        "optimize": False,
        "algorithms": keys,
    }
    started = time.time()
    summary = json.loads(core.prepare(json.dumps(dataset), json.dumps(config)))
    assert summary["ok"], summary

    models = []
    for key in keys:
        result = json.loads(core.train_model(key))
        print(f"  {key:30s} ok={result.get('ok')}")
        if not result.get("ok"):
            print("    error:", result.get("error"))
            continue
        models.append(
            {
                "key": key,
                "name": result["name"],
                "description": "",
                "color": COLORS.get(key, "#6366f1"),
                "metrics": result["metrics"],
                "trainSeconds": result["trainSeconds"],
                "confusionMatrix": result.get("confusionMatrix"),
                "predictions": result.get("predictions"),
                "hyperparameters": result.get("hyperparameters"),
                "algorithmFamily": FAMILIES.get(key, "Machine learning"),
            }
        )
    assert models, "minimal satu model harus berhasil"

    primary = "f1" if task == "classification" else "r2"
    best = max(models, key=lambda item: item["metrics"].get(primary) or -math.inf)
    final = json.loads(core.finalize_best(best["key"]))
    assert final["ok"], final
    best["featureImportance"] = final["featureImportance"]

    report = {
        "task": summary["task"],
        "target": summary["target"],
        "features": summary["features"],
        "models": models,
        "bestKey": best["key"],
        "datasetInfo": summary["datasetInfo"],
        "preprocessing": summary["preprocessing"],
        "durationSeconds": round(time.time() - started, 2),
        "warnings": summary["warnings"],
        "testPreview": final["testPreview"],
        "modelSizeKb": final["modelSizeKb"],
    }
    out = ROOT / ".tmp-gen" / f"fixture-{name}.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(
        json.dumps({"dataset": dataset, "config": config, "report": report}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"  -> {out.relative_to(ROOT)} (best={best['key']}, {len(models)} model)")


def main():
    print("Membuat fixture Iris (klasifikasi)...")
    run_case(
        "iris",
        "iris.csv",
        "species",
        "classification",
        ["sepal_length", "sepal_width", "petal_length", "petal_width"],
        ["logistic_regression", "decision_tree", "random_forest", "hist_gradient_boosting", "knn", "naive_bayes"],
    )
    print("Membuat fixture Tips (regresi)...")
    run_case(
        "tips",
        "tips.csv",
        "tip",
        "regression",
        ["total_bill", "sex", "smoker", "day", "time", "size"],
        ["linear_regression", "ridge", "decision_tree_regressor", "random_forest_regressor", "hist_gradient_boosting_regressor", "knn_regressor"],
    )
    print("Fixture selesai.")


if __name__ == "__main__":
    main()
