export type TaskType = "classification" | "regression" | "clustering";

export type ColumnKind = "numeric" | "categorical" | "datetime" | "empty";

export type CellValue = string | number | boolean | null;

export interface ColumnMeta {
  name: string;
  kind: ColumnKind;
  missing: number;
  unique: number;
  sampleValues: string[];
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  topValues?: string[];
  isLikelyId?: boolean;
  isConstant?: boolean;
  highCardinality?: boolean;
  uniqueRatio: number;
}

export interface Dataset {
  fileName: string;
  source: "csv" | "excel" | "sample";
  columns: string[];
  rows: CellValue[][];
  meta: ColumnMeta[];
  rowCount: number;
  warnings: string[];
}

export interface DatasetConfig {
  target: string;
  task: TaskType;
  features: string[];
  testSize: number;
  cvFolds: number;
  optimize: boolean;
  algorithms: string[];
  /** Number of clusters for clustering; ignored for classification/regression. */
  nClusters?: number;
}

export interface ClassDistributionItem {
  label: string;
  count: number;
}

export interface DatasetInfo {
  rows: number;
  trainRows: number;
  testRows: number;
  featureCount: number;
  classes?: string[];
  classDistribution?: ClassDistributionItem[];
}

export interface PreprocessingInfo {
  numeric: string[];
  categorical: string[];
  dropped: string[];
  missingFilled: number;
  encodedFeatures: number;
  scaled: boolean;
  notes: string[];
}

export interface FeatureImportanceItem {
  name: string;
  value: number;
}

export interface ModelMetrics {
  accuracy?: number | null;
  precision?: number | null;
  recall?: number | null;
  f1?: number | null;
  rocAuc?: number | null;
  prAuc?: number | null;
  brierScore?: number | null;
  calibration?: CalibrationBin[] | null;
  classMetrics?: ClassMetric[] | null;
  trainScore?: number | null;
  testScore?: number | null;
  baselineScore?: number | null;
  classImbalance?: number | null;
  overfitGap?: number | null;
  stability?: number | null;
  isOverfit?: boolean;
  overfitWarning?: string | null;
  metricReason?: string;
  r2?: number | null;
  rmse?: number | null;
  mae?: number | null;
  mape?: number | null;
  cvScore?: number | null;
  cvStd?: number | null;
  /** Clustering metrics */
  silhouette?: number | null;
  daviesBouldin?: number | null;
  calinskiHarabasz?: number | null;
  nClusters?: number | null;
  noisePoints?: number | null;
  inertia?: number | null;
  clusterSizes?: Record<string, number> | null;
}

export interface CalibrationBin {
  bin: string;
  count: number;
  avgConfidence: number | null;
  accuracy: number | null;
}

export interface ClassMetric {
  label: string;
  precision: number | null;
  recall: number | null;
  f1: number | null;
  support: number;
}

export interface ConfusionMatrixData {
  labels: string[];
  matrix: number[][];
}

export interface PredictionPoint {
  actual: string | number;
  predicted: string | number;
  probability?: number | null;
}

export interface ModelResult {
  key: string;
  name: string;
  description: string;
  color: string;
  metrics: ModelMetrics;
  trainSeconds: number;
  error?: string;
  confusionMatrix?: ConfusionMatrixData | null;
  predictions?: PredictionPoint[];
  featureImportance?: FeatureImportanceItem[];
  hyperparameters?: Record<string, unknown>;
  algorithmFamily?: string;
  /** Processed test features produced by scikit-learn preprocessing, with processed__ column names. */
  processedColumns?: string[] | null;
  processedRows?: (number | null)[][] | null;
}

export interface TrainingReport {
  task: TaskType;
  target: string;
  features: string[];
  models: ModelResult[];
  bestKey: string;
  /** Selected output model; defaults to automatic best model. */
  outputKey?: string;
  datasetInfo: DatasetInfo;
  preprocessing: PreprocessingInfo;
  durationSeconds: number;
  warnings: string[];
  testPreview: PredictionPoint[];
  modelSizeKb?: number;
}

export interface ClassProbability {
  label: string;
  probability: number;
}

export interface PredictionResult {
  task: TaskType;
  value: string | number;
  probabilities?: ClassProbability[];
  confidence?: number;
  /** Assigned cluster id for clustering predictions. */
  cluster?: number;
  /** Nearest/assigned cluster size when available. */
  clusterSize?: number;
}

export interface ManualPrediction {
  id: string;
  createdAt: string;
  values: Record<string, string>;
  result: PredictionResult;
}

export type TrainingStage =
  | "idle"
  | "loading-engine"
  | "loading-packages"
  | "preparing"
  | "training"
  | "finalizing"
  | "done"
  | "error"
  | "cancelled";

export interface TrainingProgress {
  stage: TrainingStage;
  message: string;
  currentModel?: string;
  completed: number;
  total: number;
}

export interface LoadedSample {
  id: string;
  name: string;
  description: string;
  file: string;
  target: string;
  task: TaskType;
  icon: "flower" | "ship" | "receipt";
  rows: string;
  features: string;
}
