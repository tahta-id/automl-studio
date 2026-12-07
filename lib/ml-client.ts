import type {
  ConfusionMatrixData,
  Dataset,
  DatasetConfig,
  DatasetInfo,
  FeatureImportanceItem,
  ModelMetrics,
  PredictionPoint,
  PredictionResult,
  PreprocessingInfo,
  TaskType,
} from "./types";
import { withBasePath } from "./base-path";
import { uid } from "./utils";

export interface PrepareSummary {
  ok: boolean;
  task: TaskType;
  target: string;
  features: string[];
  datasetInfo: DatasetInfo;
  preprocessing: PreprocessingInfo;
  cvFolds: number;
  warnings: string[];
}

export interface ModelTrainingOutput {
  ok: boolean;
  key: string;
  name: string;
  metrics: ModelMetrics;
  trainSeconds: number;
  confusionMatrix: ConfusionMatrixData | null;
  predictions: PredictionPoint[];
  preview: PredictionPoint[];
  hyperparameters: Record<string, unknown>;
  cvFolds: number;
  notes: string[];
  processedColumns?: string[] | null;
  processedRows?: (number | null)[][] | null;
}

export interface FinalizeOutput {
  ok: boolean;
  bestKey: string;
  bestName: string;
  featureImportance: FeatureImportanceItem[];
  hyperparameters: Record<string, unknown>;
  modelSizeKb: number | null;
  fitSeconds: number;
  testPreview: PredictionPoint[];
}

export type StageHandler = (stage: string, message: string) => void;

export class MLRequestError extends Error {
  skipped: boolean;

  constructor(message: string, skipped = false) {
    super(message);
    this.name = "MLRequestError";
    this.skipped = skipped;
  }
}

interface WorkerReply {
  id?: string;
  type?: "stage" | "error";
  stage?: string;
  message?: string;
  ok?: boolean;
  error?: string;
  skipped?: boolean;
  result?: unknown;
}

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}

class MLClient {
  private worker: Worker | null = null;
  private pending = new Map<string, PendingRequest>();
  private stageHandler: StageHandler | null = null;
  private ready = false;
  private initPromise: Promise<void> | null = null;
  private initializing = false;

  setStageHandler(handler: StageHandler | null) {
    this.stageHandler = handler;
  }

  isReady() {
    return this.ready;
  }

  private emitStage(stage: string, message: string) {
    this.stageHandler?.(stage, message);
  }

  private failAll(error: Error) {
    this.pending.forEach(({ reject }) => reject(error));
    this.pending.clear();
  }

  private ensureWorker() {
    if (this.worker) return;
    const worker = new Worker(withBasePath("/pyodide-worker.js"), { type: "module" });
    worker.onmessage = (event: MessageEvent<WorkerReply>) => {
      const data = event.data;
      if (!data) return;
      if (data.type === "stage") {
        this.emitStage(data.stage || "loading-engine", data.message || "");
        return;
      }
      if (data.type === "error") {
        this.emitStage("error", data.message || "Terjadi kesalahan pada mesin ML.");
        return;
      }
      if (!data.id) return;
      const pending = this.pending.get(data.id);
      if (!pending) return;
      this.pending.delete(data.id);
      if (data.ok) {
        pending.resolve(data.result);
      } else {
        pending.reject(new MLRequestError(data.error || "Proses gagal.", Boolean(data.skipped)));
      }
    };
    worker.onerror = (event) => {
      const message = event.message || "Web Worker gagal dijalankan.";
      this.emitStage("error", message);
      this.failAll(new Error(message));
      this.ready = false;
      this.initPromise = null;
      this.initializing = false;
      this.worker?.terminate();
      this.worker = null;
    };
    this.worker = worker;
  }

  private request<T>(type: string, payload?: unknown): Promise<T> {
    this.ensureWorker();
    return new Promise<T>((resolve, reject) => {
      const id = uid("req");
      this.pending.set(id, {
        resolve: (value) => resolve(value as T),
        reject,
      });
      this.worker?.postMessage({ id, type, payload });
    });
  }

  async init(): Promise<void> {
    if (this.ready) return;
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      this.initializing = true;
      try {
        await this.request("init");
        this.ready = true;
        this.emitStage("ready", "Mesin machine learning siap.");
      } catch (error) {
        this.ready = false;
        this.terminate();
        throw error;
      } finally {
        this.initializing = false;
        this.initPromise = null;
      }
    })();
    return this.initPromise;
  }

  async prepare(dataset: Dataset, config: DatasetConfig): Promise<PrepareSummary> {
    await this.init();
    this.emitStage("preparing", "Menyiapkan data dan preprocessing…");
    return this.request<PrepareSummary>("prepare", {
      dataset: {
        columns: dataset.columns,
        rows: dataset.rows,
        meta: dataset.meta,
      },
      config,
    });
  }

  async trainModel(
    key: string,
    label: string,
    onStage?: (message: string) => void,
  ): Promise<ModelTrainingOutput> {
    if (!this.ready) await this.init();
    onStage?.(`Melatih ${label}…`);
    return this.request<ModelTrainingOutput>("train_model", { key, label });
  }

  async finalize(key: string): Promise<FinalizeOutput> {
    if (!this.ready) await this.init();
    return this.request<FinalizeOutput>("finalize", { key });
  }

  async predict(values: Record<string, string>): Promise<PredictionResult> {
    if (!this.ready) await this.init();
    return this.request<PredictionResult>("predict", { values });
  }

  async exportPredictionsCsv(): Promise<string> {
    if (!this.ready) await this.init();
    const result = await this.request<{ csv: string }>("export_predictions");
    return result.csv;
  }

  async exportProcessedCsv(): Promise<string> {
    if (!this.ready) await this.init();
    const result = await this.request<{ csv: string }>("export_processed");
    return result.csv;
  }

  async exportModelBase64(): Promise<string> {
    if (!this.ready) await this.init();
    const result = await this.request<{ base64: string }>("export_model");
    return result.base64;
  }

  async reset(): Promise<void> {
    if (!this.worker) return;
    try {
      await this.request("reset");
    } catch {
      /* ignore */
    }
  }

  isBusy() {
    return this.initializing;
  }

  cancel() {
    this.terminate();
    this.emitStage("idle", "Dibatalkan.");
  }

  private terminate() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    this.initPromise = null;
    this.initializing = false;
    this.failAll(new MLRequestError("Proses dibatalkan.", true));
  }
}

let client: MLClient | null = null;

export function getMLClient(): MLClient {
  if (!client) client = new MLClient();
  return client;
}

export type { MLClient };
