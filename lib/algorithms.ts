import type { TaskType } from "./types";

export interface AlgorithmSpec {
  key: string;
  name: string;
  shortName: string;
  description: string;
  family: string;
  color: string;
  category: "linear" | "tree" | "ensemble" | "kernel" | "distance" | "probabilistic";
}

export const CLASSIFICATION_ALGORITHMS: AlgorithmSpec[] = [
  {
    key: "logistic_regression",
    name: "Logistic Regression",
    shortName: "Logistic",
    family: "Linear model",
    description: "Cepat, stabil, dan mudah diinterpretasikan. Cocok sebagai baseline klasifikasi.",
    color: "#6366f1",
    category: "linear",
  },
  {
    key: "decision_tree",
    name: "Decision Tree",
    shortName: "Tree",
    family: "Tree-based",
    description: "Membuat aturan keputusan bertingkat yang mudah dipahami dan divisualisasikan.",
    color: "#0ea5e9",
    category: "tree",
  },
  {
    key: "random_forest",
    name: "Random Forest",
    shortName: "RF",
    family: "Ensemble",
    description: "Gabungan banyak pohon keputusan. Kuat, tahan overfitting, dan akurat.",
    color: "#10b981",
    category: "ensemble",
  },
  {
    key: "hist_gradient_boosting",
    name: "Gradient Boosting",
    shortName: "GB",
    family: "Ensemble",
    description: "Pohon yang dilatih secara bertahap untuk mengejar error. Sering jadi model terbaik.",
    color: "#f59e0b",
    category: "ensemble",
  },
  {
    key: "svm",
    name: "Support Vector Machine",
    shortName: "SVM",
    family: "Kernel method",
    description: "Mencari batas keputusan terbaik, efektif untuk data berdimensi tinggi.",
    color: "#ec4899",
    category: "kernel",
  },
  {
    key: "knn",
    name: "K-Nearest Neighbors",
    shortName: "KNN",
    family: "Instance-based",
    description: "Memprediksi berdasarkan kedekatan dengan data lain. Sederhana dan intuitif.",
    color: "#8b5cf6",
    category: "distance",
  },
  {
    key: "naive_bayes",
    name: "Naive Bayes",
    shortName: "NB",
    family: "Probabilistic",
    description: "Sangat cepat dan ringan, bekerja baik untuk data dengan banyak fitur.",
    color: "#14b8a6",
    category: "probabilistic",
  },
  {
    key: "extra_trees",
    name: "Extra Trees",
    shortName: "ET",
    family: "Ensemble",
    description: "Banyak pohon dengan pembagian acak. Cepat, tahan noise, dan kuat untuk data tabular.",
    color: "#0d9488",
    category: "ensemble",
  },
];

export const REGRESSION_ALGORITHMS: AlgorithmSpec[] = [
  {
    key: "linear_regression",
    name: "Linear Regression",
    shortName: "Linear",
    family: "Linear model",
    description: "Model garis lurus klasik. Mudah dijelaskan dan menjadi baseline yang baik.",
    color: "#6366f1",
    category: "linear",
  },
  {
    key: "ridge",
    name: "Ridge Regression",
    shortName: "Ridge",
    family: "Linear model",
    description: "Regresi linear dengan regularisasi agar lebih tahan terhadap multikolinearitas.",
    color: "#0ea5e9",
    category: "linear",
  },
  {
    key: "lasso",
    name: "Lasso Regression",
    shortName: "Lasso",
    family: "Linear model",
    description: "Regresi linear dengan L1 regularisasi; membantu seleksi fitur dengan koefisien nol.",
    color: "#06b6d4",
    category: "linear",
  },
  {
    key: "elastic_net",
    name: "ElasticNet Regression",
    shortName: "ElasticNet",
    family: "Linear model",
    description: "Kombinasi L1 + L2 regularisasi; tahan multikolinearitas dan seleksi fitur.",
    color: "#14b8a6",
    category: "linear",
  },
  {
    key: "decision_tree_regressor",
    name: "Decision Tree Regressor",
    shortName: "Tree",
    family: "Tree-based",
    description: "Membelah data menjadi kelompok dengan pola nilai target yang mirip.",
    color: "#22c55e",
    category: "tree",
  },
  {
    key: "random_forest_regressor",
    name: "Random Forest Regressor",
    shortName: "RF",
    family: "Ensemble",
    description: "Rata-rata dari banyak pohon regresi. Tangguh untuk data tabular.",
    color: "#10b981",
    category: "ensemble",
  },
  {
    key: "extra_trees_regressor",
    name: "Extra Trees Regressor",
    shortName: "ET",
    family: "Ensemble",
    description: "Banyak pohon regresi dengan pembagian acak. Tahan noise dan kuat pada data tabular.",
    color: "#0d9488",
    category: "ensemble",
  },
  {
    key: "hist_gradient_boosting_regressor",
    name: "Gradient Boosting Regressor",
    shortName: "GB",
    family: "Ensemble",
    description: "Boosting bertahap yang sering memberikan akurasi terbaik pada data tabular.",
    color: "#f59e0b",
    category: "ensemble",
  },
  {
    key: "svr",
    name: "Support Vector Regressor",
    shortName: "SVR",
    family: "Kernel method",
    description: "Mencari fungsi regresi dengan margin toleransi error yang optimal.",
    color: "#ec4899",
    category: "kernel",
  },
  {
    key: "knn_regressor",
    name: "K-Nearest Neighbors Regressor",
    shortName: "KNN",
    family: "Instance-based",
    description: "Memprediksi nilai dari rata-rata tetangga terdekat di ruang fitur.",
    color: "#8b5cf6",
    category: "distance",
  },
];

export function algorithmsForTask(task: TaskType): AlgorithmSpec[] {
  return task === "classification" ? CLASSIFICATION_ALGORITHMS : REGRESSION_ALGORITHMS;
}

export function algorithmByKey(key: string): AlgorithmSpec | undefined {
  return [...CLASSIFICATION_ALGORITHMS, ...REGRESSION_ALGORITHMS].find(
    (algorithm) => algorithm.key === key,
  );
}

export function defaultAlgorithmKeys(task: TaskType): string[] {
  const recommendedExtra = new Set(["extra_trees", "lasso", "elastic_net", "extra_trees_regressor"]);
  return algorithmsForTask(task)
    .filter(
      (algorithm) =>
        algorithm.key !== "svm" &&
        algorithm.key !== "svr" &&
        !recommendedExtra.has(algorithm.key),
    )
    .map((algorithm) => algorithm.key);
}
