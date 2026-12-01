"""Uji langsung automl_core.py tanpa browser.

Jalankan: .venv\\Scripts\\python.exe scripts\\test_core.py
"""

import json
import sys
from pathlib import Path

import pandas as pd
from pandas.api.types import is_numeric_dtype

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "public" / "py"))

import automl_core as core  # noqa: E402


def build_dataset(path: Path):
    frame = pd.read_csv(path)
    columns = list(frame.columns)
    rows = json.loads(frame.to_json(orient="values", force_ascii=False))
    meta = []
    for column in columns:
        series = frame[column]
        kind = "numeric" if is_numeric_dtype(series) else "categorical"
        meta.append({"name": column, "kind": kind})
    return {"columns": columns, "rows": rows, "meta": meta}, frame


def run_case(name, path, target, task, features, train_keys, optimize=False):
    print("\n" + "=" * 70)
    print(f"CASE: {name} | task={task} | target={target}")
    print("=" * 70)
    dataset, frame = build_dataset(path)
    config = {
        "target": target,
        "task": task,
        "features": features,
        "testSize": 0.2,
        "cvFolds": 5,
        "optimize": optimize,
    }
    summary = json.loads(core.prepare(json.dumps(dataset), json.dumps(config)))
    assert summary["ok"], summary
    print("rows:", summary["datasetInfo"]["rows"])
    print("train/test:", summary["datasetInfo"]["trainRows"], "/", summary["datasetInfo"]["testRows"])
    print("encoded features:", summary["preprocessing"]["encodedFeatures"])
    print("numeric:", summary["preprocessing"]["numeric"])
    print("categorical:", summary["preprocessing"]["categorical"])
    print("warnings:", summary["warnings"])

    results = []
    for key in train_keys:
        result = json.loads(core.train_model(key))
        print(f"- {key:28s} ok={result.get('ok')} time={result.get('trainSeconds')}s")
        if result.get("ok"):
            metrics = result["metrics"]
            print("  metrics:", {k: v for k, v in metrics.items() if k in ("accuracy", "f1", "rocAuc", "r2", "rmse", "mae", "cvScore")})
            assert result["predictions"], "prediction points should not be empty"
            results.append(result)
        else:
            print("  ERROR:", result.get("error"))
    assert results, "at least one model should succeed"

    if task == "classification":
        best = max(results, key=lambda item: item["metrics"].get("f1") or -1)
    else:
        best = max(results, key=lambda item: item["metrics"].get("r2") or -1)
    print("best:", best["key"], best["metrics"])
    final = json.loads(core.finalize_best(best["key"]))
    assert final["ok"], final
    print("feature importance:", final["featureImportance"][:5])
    print("model size KB:", final["modelSizeKb"])
    print("test preview:", final["testPreview"][:2])

    if task == "classification":
        sample = frame[features].iloc[0].to_dict()
    else:
        sample = frame[features].iloc[1].to_dict()
    sample = {key: ("" if pd.isna(value) else str(value)) for key, value in sample.items()}
    prediction = json.loads(core.predict(json.dumps(sample)))
    print("manual prediction:", prediction)
    assert prediction["ok"], prediction

    csv = json.loads(core.export_predictions_csv())
    print("csv lines:", len(csv["csv"].splitlines()))
    model = json.loads(core.export_model_base64())
    print("model base64 KB:", round(len(model["base64"]) * 3 / 4 / 1024, 1))
    return summary, best, final


def main():
    run_case(
        "Iris",
        ROOT / "public" / "samples" / "iris.csv",
        "species",
        "classification",
        ["sepal_length", "sepal_width", "petal_length", "petal_width"],
        ["logistic_regression", "decision_tree", "random_forest", "hist_gradient_boosting", "knn", "naive_bayes"],
    )
    run_case(
        "Titanic",
        ROOT / "public" / "samples" / "titanic.csv",
        "survived",
        "classification",
        ["pclass", "sex", "age", "sibsp", "parch", "fare", "embarked"],
        ["logistic_regression", "decision_tree", "random_forest", "hist_gradient_boosting"],
    )
    run_case(
        "Tips",
        ROOT / "public" / "samples" / "tips.csv",
        "tip",
        "regression",
        ["total_bill", "sex", "smoker", "day", "time", "size"],
        ["linear_regression", "ridge", "decision_tree_regressor", "random_forest_regressor", "hist_gradient_boosting_regressor", "knn_regressor"],
    )
    run_case(
        "Iris optimize",
        ROOT / "public" / "samples" / "iris.csv",
        "species",
        "classification",
        ["sepal_length", "sepal_width", "petal_length", "petal_width"],
        ["decision_tree"],
        optimize=True,
    )
    print("\nALL CORE TESTS PASSED")


if __name__ == "__main__":
    main()
