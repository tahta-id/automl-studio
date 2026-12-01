import json
import sys
import traceback
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import LabelEncoder

warnings.filterwarnings("ignore")
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "public" / "py"))
import automl_core as core

frame = pd.read_csv(ROOT / "public" / "samples" / "titanic.csv")
print("Titanic HGB importance test")
X = frame[["pclass", "sex", "age", "sibsp", "parch", "fare", "embarked"]].copy()
X["age"] = pd.to_numeric(X["age"], errors="coerce")
y = LabelEncoder().fit_transform(frame["survived"].astype(str))
pre = ColumnTransformer([
    ("num", Pipeline([("imputer", SimpleImputer(strategy="median")), ("scaler", StandardScaler())]), ["pclass", "age", "sibsp", "parch", "fare"]),
    ("cat", Pipeline([("imputer", SimpleImputer(strategy="most_frequent")), ("encoder", OneHotEncoder(handle_unknown="ignore", max_categories=30, sparse_output=False))]), ["sex", "embarked"]),
])
pipe = Pipeline([("preprocessor", pre), ("model", HistGradientBoostingClassifier(max_iter=180, learning_rate=0.1, max_leaf_nodes=31, min_samples_leaf=5, random_state=42))])
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
pipe.fit(X_train, y_train)
has_attr = hasattr(pipe.named_steps["model"], "feature_importances_")
print("has feature_importances_:", has_attr)
try:
    if has_attr:
        vals = pipe.named_steps["model"].feature_importances_
        print("importances:", vals[:5], len(vals))
    result = permutation_importance(pipe, X_test, y_test, n_repeats=4, random_state=42, max_samples=179, n_jobs=1)
    print("permutation mean:", result.importances_mean[:8])
except Exception:
    traceback.print_exc()

print("\nROC AUC test on iris")
iris = pd.read_csv(ROOT / "public" / "samples" / "iris.csv")
Xi = iris.drop(columns=["species"])
yi = LabelEncoder().fit_transform(iris["species"])
X_train, X_test, y_train, y_test = train_test_split(Xi, yi, test_size=0.2, random_state=42, stratify=yi)
pipe = Pipeline([("scale", StandardScaler()), ("model", LogisticRegression(max_iter=500))])
pipe.fit(X_train, y_train)
proba = pipe.predict_proba(X_test)
print("proba shape", proba.shape, "classes", np.unique(y_test))
for kwargs in [
    {},
    {"average": "weighted"},
    {"average": "weighted", "multi_class": "ovr"},
]:
    try:
        print(kwargs, "->", roc_auc_score(y_test, proba, **kwargs))
    except Exception as exc:
        print(kwargs, "ERROR:", exc)
