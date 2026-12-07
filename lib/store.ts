"use client";

import { create } from "zustand";
import type {
  Dataset,
  DatasetConfig,
  ManualPrediction,
  ModelResult,
  PredictionResult,
  TaskType,
  TrainingReport,
  TrainingStage,
} from "./types";
import {
  recommendedConfig,
  suggestConfig,
  detectTask,
  type SuggestedConfig,
} from "./data";
import { detectQualityWarnings } from "./quality";
import {
  algorithmsForTask,
  defaultAlgorithmKeys,
  algorithmByKey,
} from "./algorithms";
import {
  getMLClient,
  MLRequestError,
  type ModelTrainingOutput,
  type PrepareSummary,
} from "./ml-client";
import { nowIso, uid } from "./utils";

export type EngineStatus = "idle" | "loading" | "ready" | "error";
export type TrainingStatus = "idle" | "running" | "done" | "error" | "cancelled";

interface TrainingProgressState {
  stage: TrainingStage;
  message: string;
  currentModel?: string;
  completed: number;
  total: number;
  startedAt?: number;
}

interface StudioState {
  dataset: Dataset | null;
  sampleId: string | null;
  config: DatasetConfig;
  configWarnings: string[];
  step: number;
  engineStatus: EngineStatus;
  engineMessage: string;
  prepareSummary: PrepareSummary | null;
  trainingStatus: TrainingStatus;
  trainingError: string | null;
  progress: TrainingProgressState;
  models: ModelResult[];
  report: TrainingReport | null;
  engineStarted: boolean;
  manualValues: Record<string, string>;
  prediction: PredictionResult | null;
  predicting: boolean;
  predictionError: string | null;
  history: ManualPrediction[];

  setDataset: (dataset: Dataset, sampleId?: string | null) => void;
  clearDataset: () => void;
  setStep: (step: number) => void;
  selectOutputModel: (key: string) => Promise<void>;
  setTarget: (target: string) => void;
  setTask: (task: TaskType) => void;
  setFeatures: (features: string[]) => void;
  toggleFeature: (feature: string) => void;
  selectAllFeatures: (selected: boolean) => void;
  setTestSize: (value: number) => void;
  setCvFolds: (value: number) => void;
  setOptimize: (value: boolean) => void;
  setNClusters: (value: number) => void;
  toggleAlgorithm: (key: string) => void;
  setAllAlgorithms: (selected: boolean) => void;
  ensureEngine: () => Promise<boolean>;
  startTraining: () => Promise<void>;
  cancelTraining: () => void;
  resetAll: () => void;
  initManualValues: () => void;
  setManualValue: (feature: string, value: string) => void;
  setManualValues: (values: Record<string, string>) => void;
  runPrediction: (options?: { keepResult?: boolean }) => Promise<PredictionResult | null>;
  clearHistory: () => void;
}

const EMPTY_CONFIG: DatasetConfig = {
  target: "",
  task: "classification",
  features: [],
  testSize: 0.2,
  cvFolds: 5,
  optimize: false,
  algorithms: defaultAlgorithmKeys("classification"),
  nClusters: 3,
};

const EMPTY_PROGRESS: TrainingProgressState = {
  stage: "idle",
  message: "",
  completed: 0,
  total: 0,
};

function normalizeAlgorithms(task: TaskType, selected: string[]): string[] {
  const valid = new Set(algorithmsForTask(task).map((algorithm) => algorithm.key));
  const filtered = selected.filter((key) => valid.has(key));
  return filtered.length > 0 ? filtered : defaultAlgorithmKeys(task);
}

function recommendedManualValues(dataset: Dataset, features: string[], target: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const feature of features) {
    if (feature === target) continue;
    const meta = dataset.meta.find((column) => column.name === feature);
    if (!meta) {
      values[feature] = "";
      continue;
    }
    if (meta.kind === "numeric") {
      const value = meta.median ?? meta.mean ?? meta.min ?? 0;
      values[feature] = String(Number(value.toFixed(4)));
    } else {
      values[feature] = meta.topValues?.[0] ?? meta.sampleValues[0] ?? "";
    }
  }
  return values;
}

function mergeModelResult(
  output: ModelTrainingOutput,
  task: TaskType,
): ModelResult {
  const spec = algorithmByKey(output.key);
  return {
    key: output.key,
    name: spec?.name ?? output.name ?? output.key,
    description: spec?.description ?? "",
    color: spec?.color ?? "#6366f1",
    algorithmFamily: spec?.family,
    metrics: output.metrics ?? {},
    trainSeconds: output.trainSeconds ?? 0,
    confusionMatrix: output.confusionMatrix,
    predictions: output.predictions ?? [],
    hyperparameters: output.hyperparameters,
    processedColumns: output.processedColumns ?? [],
    processedRows: output.processedRows ?? [],
    error: output.ok === false ? "Model gagal dilatih." : undefined,
  };
}

function failedModelResult(
  key: string,
  message: string,
  seconds = 0,
): ModelResult {
  const spec = algorithmByKey(key);
  return {
    key,
    name: spec?.name ?? key,
    description: spec?.description ?? "",
    color: spec?.color ?? "#94a3b8",
    algorithmFamily: spec?.family,
    metrics: {},
    trainSeconds: seconds,
    predictions: [],
    error: message,
  };
}

function primaryScore(model: ModelResult, task: TaskType): number {
  if (model.error) return Number.NEGATIVE_INFINITY;
  const value =
    task === "classification"
      ? model.metrics.f1
      : task === "clustering"
        ? model.metrics.silhouette ??
          (model.metrics.daviesBouldin == null ? null : -model.metrics.daviesBouldin)
        : model.metrics.r2;
  return typeof value === "number" && Number.isFinite(value) ? value : Number.NEGATIVE_INFINITY;
}

function uniqueStrings(values: (string | null | undefined)[]): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value && value.trim())))];
}

export const useStudioStore = create<StudioState>((set, get) => {
  const bindEngineStageHandler = () => {
    getMLClient().setStageHandler((stage, message) => {
      if (stage === "loading-engine" || stage === "loading-packages") {
        set({ engineStatus: "loading", engineMessage: message, engineStarted: true });
      } else if (stage === "ready") {
        set({ engineStatus: "ready", engineMessage: message, engineStarted: true });
      } else if (stage === "error") {
        set({ engineStatus: "error", engineMessage: message });
      }
    });
  };

  const clearResults = () => {
    set({
      models: [],
      report: null,
      prepareSummary: null,
      trainingStatus: "idle",
      trainingError: null,
      progress: EMPTY_PROGRESS,
      prediction: null,
      predictionError: null,
      history: [],
      manualValues: {},
    });
  };

  const configWarnings = (dataset: Dataset | null, config: DatasetConfig): string[] => {
    if (!dataset) return [];
    const suggestion = config.task === "clustering" ? null : suggestConfig(dataset, config.target);
    const warnings = suggestion ? [...suggestion.warnings] : [];
    if (config.task === "regression") {
      const targetMeta = dataset.meta.find((column) => column.name === config.target);
      if (targetMeta && targetMeta.kind !== "numeric") {
        warnings.push("Target regresi harus berupa angka. Pilih target lain atau ubah jenis tugas.");
      }
    }
    if (config.features.length === 0) {
      warnings.push("Pilih minimal satu fitur agar model bisa dilatih.");
    }
    warnings.push(...detectQualityWarnings(dataset, config));
    return Array.from(new Set(warnings));
  };

  return {
    dataset: null,
    sampleId: null,
    config: EMPTY_CONFIG,
    configWarnings: [],
    step: 1,
    engineStatus: "idle",
    engineMessage: "",
    prepareSummary: null,
    trainingStatus: "idle",
    trainingError: null,
    progress: EMPTY_PROGRESS,
    models: [],
    report: null,
    engineStarted: false,
    manualValues: {},
    prediction: null,
    predicting: false,
    predictionError: null,
    history: [],

    setDataset: (dataset, sampleId = null) => {
      const client = getMLClient();
      client.cancel();
      const recommended = recommendedConfig(dataset, sampleId ?? undefined);
      const algorithms = normalizeAlgorithms(recommended.task, recommended.algorithms.length ? recommended.algorithms : defaultAlgorithmKeys(recommended.task));
      const config: DatasetConfig = {
        target: recommended.target,
        task: recommended.task,
        features: recommended.features,
        testSize: recommended.testSize,
        cvFolds: recommended.cvFolds,
        optimize: recommended.optimize,
        algorithms,
        nClusters: recommended.nClusters ?? 3,
      };
      set({
        dataset,
        sampleId,
        config,
        configWarnings: configWarnings(dataset, config),
        step: 2,
        engineStatus: "idle",
        engineMessage: "",
        prepareSummary: null,
        trainingStatus: "idle",
        trainingError: null,
        progress: EMPTY_PROGRESS,
        models: [],
        report: null,
        engineStarted: false,
        manualValues: recommendedManualValues(dataset, config.features, config.target),
        prediction: null,
        predictionError: null,
        history: [],
      });
    },

    clearDataset: () => {
      getMLClient().cancel();
      set({
        dataset: null,
        sampleId: null,
        config: EMPTY_CONFIG,
        configWarnings: [],
        step: 1,
        engineStatus: "idle",
        engineMessage: "",
        prepareSummary: null,
        trainingStatus: "idle",
        trainingError: null,
        progress: EMPTY_PROGRESS,
        models: [],
        report: null,
        engineStarted: false,
        manualValues: {},
        prediction: null,
        predicting: false,
        predictionError: null,
        history: [],
      });
    },

    setStep: (step) => set({ step }),

    selectOutputModel: async (key) => {
      const report = get().report;
      if (!report || !key || key === (report.outputKey ?? report.bestKey)) return;
      const selectedModel = report.models.find((model) => model.key === key && !model.error);
      if (!selectedModel) return;

      const finalized = await getMLClient().finalize(key);
      const models = report.models.map((model) =>
        model.key === key
          ? {
              ...model,
              featureImportance: finalized.featureImportance,
              hyperparameters: finalized.hyperparameters,
            }
          : model,
      );
      set({
        report: {
          ...report,
          models,
          outputKey: key,
          testPreview: finalized.testPreview,
          modelSizeKb: finalized.modelSizeKb ?? undefined,
        },
      });
    },

    setTarget: (target) => {
      const dataset = get().dataset;
      if (!dataset) return;
      const meta = dataset.meta.find((column) => column.name === target);
      const task = detectTask(meta);
      const suggestion = suggestConfig(dataset, target);
      const config: DatasetConfig = {
        ...get().config,
        target,
        task,
        features: suggestion.features,
        algorithms: defaultAlgorithmKeys(task),
      };
      set({
        config,
        configWarnings: configWarnings(dataset, config),
        manualValues: recommendedManualValues(dataset, config.features, target),
      });
      clearResults();
    },

    setTask: (task) => {
      const dataset = get().dataset;
      const config = get().config;
      const next: DatasetConfig = {
        ...config,
        task,
        target: task === "clustering" ? "" : config.target,
        features:
          task === "clustering" && config.target
            ? config.features.filter((feature) => feature !== config.target)
            : config.features,
        algorithms: defaultAlgorithmKeys(task),
        nClusters: config.nClusters ?? 3,
      };
      set({
        config: next,
        configWarnings: configWarnings(dataset, next),
        manualValues: dataset
          ? recommendedManualValues(dataset, next.features, next.target)
          : {},
      });
      clearResults();
    },

    setFeatures: (features) => {
      const dataset = get().dataset;
      const config = { ...get().config, features };
      set({
        config,
        configWarnings: configWarnings(dataset, config),
        manualValues: dataset
          ? recommendedManualValues(dataset, features, config.target)
          : {},
      });
      clearResults();
    },

    toggleFeature: (feature) => {
      const features = get().config.features;
      const next = features.includes(feature)
        ? features.filter((item) => item !== feature)
        : [...features, feature];
      get().setFeatures(next);
    },

    selectAllFeatures: (selected) => {
      const dataset = get().dataset;
      if (!dataset) return;
      const suggestion = suggestConfig(dataset, get().config.target);
      get().setFeatures(selected ? suggestion.features : []);
    },

    setTestSize: (value) => {
      const config = { ...get().config, testSize: value };
      set({ config });
      clearResults();
    },

    setCvFolds: (value) => {
      const config = { ...get().config, cvFolds: value };
      set({ config });
      clearResults();
    },

    setOptimize: (value) => {
      const config = { ...get().config, optimize: value };
      set({ config });
      clearResults();
    },

    setNClusters: (value) => {
      const nClusters = Number.isFinite(value) ? Math.max(2, Math.min(50, Math.round(value))) : 3;
      set({ config: { ...get().config, nClusters } });
      clearResults();
    },

    toggleAlgorithm: (key) => {
      const config = get().config;
      const selected = config.algorithms.includes(key)
        ? config.algorithms.filter((item) => item !== key)
        : [...config.algorithms, key];
      if (selected.length === 0) return;
      set({ config: { ...config, algorithms: normalizeAlgorithms(config.task, selected) } });
      clearResults();
    },

    setAllAlgorithms: (selected) => {
      const config = get().config;
      set({
        config: {
          ...config,
          algorithms: selected
            ? algorithmsForTask(config.task).map((algorithm) => algorithm.key)
            : [algorithmsForTask(config.task)[0].key],
        },
      });
      clearResults();
    },

    ensureEngine: async () => {
      bindEngineStageHandler();
      if (get().engineStatus === "ready") return true;
      set({ engineStatus: "loading", engineMessage: "Menyiapkan mesin machine learning…", engineStarted: true });
      try {
        await getMLClient().init();
        set({ engineStatus: "ready", engineMessage: "Mesin machine learning siap." });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Mesin ML gagal dimuat.";
        set({ engineStatus: "error", engineMessage: message });
        return false;
      }
    },

    startTraining: async () => {
      const { dataset, config } = get();
      if (!dataset) return;
      if (config.features.length === 0) {
        set({ trainingError: "Pilih minimal satu fitur terlebih dahulu." });
        return;
      }
      if (config.task !== "clustering" && !config.target) {
        set({ trainingError: "Pilih kolom target terlebih dahulu." });
        return;
      }
      if (config.task === "regression") {
        const targetMeta = dataset.meta.find((column) => column.name === config.target);
        if (!targetMeta || targetMeta.kind !== "numeric") {
          set({ trainingError: "Target untuk regresi harus berupa kolom angka." });
          return;
        }
      }

      bindEngineStageHandler();
      const started = Date.now();
      const total = config.algorithms.length;
      set({
        step: 3,
        models: [],
        report: null,
        prepareSummary: null,
        trainingStatus: "running",
        trainingError: null,
        prediction: null,
        predictionError: null,
        history: [],
        progress: {
          stage: "loading-engine",
          message: "Menyiapkan mesin machine learning…",
          completed: 0,
          total,
          startedAt: started,
        },
      });

      try {
        const engineReady = await get().ensureEngine();
        if (!engineReady) throw new Error(get().engineMessage || "Mesin ML gagal dimuat.");

        set({
          progress: {
            stage: "preparing",
            message: "Menyiapkan data dan preprocessing…",
            completed: 0,
            total,
            startedAt: started,
          },
        });
        const summary = await getMLClient().prepare(dataset, config);
        set({ prepareSummary: summary });
        if (summary.warnings.length > 0) {
          set((state) => ({
            configWarnings: uniqueStrings([...state.configWarnings, ...summary.warnings]),
          }));
        }

        const models: ModelResult[] = [];
        for (let index = 0; index < config.algorithms.length; index += 1) {
          if (get().trainingStatus === "cancelled") return;
          const key = config.algorithms[index];
          const spec = algorithmByKey(key);
          set((state) => ({
            progress: {
              ...state.progress,
              stage: "training",
              currentModel: key,
              message: `Melatih ${spec?.name ?? key} (${index + 1}/${total})…`,
            },
          }));
          try {
            const output = await getMLClient().trainModel(key, spec?.name ?? key);
            models.push(mergeModelResult(output, config.task));
          } catch (error) {
            if (get().trainingStatus === "cancelled") return;
            const message = error instanceof Error ? error.message : "Model gagal dilatih.";
            models.push(failedModelResult(key, message));
          }
          set((state) => ({
            models: [...models],
            progress: {
              ...state.progress,
              completed: index + 1,
              message: `${spec?.name ?? key} selesai (${index + 1}/${total}).`,
            },
          }));
        }

        const successful = models.filter((model) => !model.error);
        if (successful.length === 0) {
          throw new Error("Semua model gagal dilatih. Periksa kembali dataset dan konfigurasi fitur.");
        }
        const best = [...successful].sort(
          (a, b) => primaryScore(b, config.task) - primaryScore(a, config.task),
        )[0];

        set((state) => ({
          progress: {
            ...state.progress,
            stage: "finalizing",
            message: `Melatih ulang ${best.name} pada seluruh data…`,
          },
        }));
        const finalized = await getMLClient().finalize(best.key);
        const finalModels = models.map((model) =>
          model.key === finalized.bestKey
            ? {
                ...model,
                featureImportance: finalized.featureImportance,
                hyperparameters: finalized.hyperparameters,
              }
            : model,
        );
        const summaryInfo = summary.datasetInfo;
        const durationSeconds = (Date.now() - started) / 1000;
        const report: TrainingReport = {
          task: config.task,
          target: config.target,
          features: summary.features,
          models: finalModels,
          bestKey: best.key,
          outputKey: best.key,
          datasetInfo: summaryInfo,
          preprocessing: {
            ...summary.preprocessing,
            notes: uniqueStrings([...summary.preprocessing.notes, ...summary.warnings]),
          },
          durationSeconds,
          warnings: uniqueStrings([
            ...dataset.warnings,
            ...summary.warnings,
          ]),
          testPreview: finalized.testPreview,
          modelSizeKb: finalized.modelSizeKb ?? undefined,
        };
        set({
          models: finalModels,
          report,
          trainingStatus: "done",
          trainingError: null,
          manualValues: recommendedManualValues(dataset, summary.features, summary.target),
          progress: {
            stage: "done",
            message: "Semua model selesai dilatih.",
            completed: total,
            total,
            startedAt: started,
          },
          config: { ...config, features: summary.features },
        });
      } catch (error) {
        if (get().trainingStatus === "cancelled") return;
        const message =
          error instanceof MLRequestError || error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat melatih model.";
        set({
          trainingStatus: "error",
          trainingError: message,
          progress: {
            ...get().progress,
            stage: "error",
            message,
          },
        });
      }
    },

    cancelTraining: () => {
      getMLClient().cancel();
      set({
        trainingStatus: "cancelled",
        trainingError: null,
        progress: {
          ...get().progress,
          stage: "cancelled",
          message: "Pelatihan dibatalkan.",
        },
        engineStatus: "idle",
        engineMessage: "",
        models: [],
        report: null,
        prepareSummary: null,
      });
    },

    resetAll: () => {
      getMLClient().cancel();
      set({
        dataset: null,
        sampleId: null,
        config: EMPTY_CONFIG,
        configWarnings: [],
        step: 1,
        engineStatus: "idle",
        engineMessage: "",
        prepareSummary: null,
        trainingStatus: "idle",
        trainingError: null,
        progress: EMPTY_PROGRESS,
        models: [],
        report: null,
        engineStarted: false,
        manualValues: {},
        prediction: null,
        predicting: false,
        predictionError: null,
        history: [],
      });
    },

    initManualValues: () => {
      const { dataset, config } = get();
      if (!dataset) return;
      set({
        manualValues: recommendedManualValues(dataset, config.features, config.target),
        prediction: null,
        predictionError: null,
      });
    },

    setManualValue: (feature, value) => {
      set((state) => ({
        manualValues: { ...state.manualValues, [feature]: value },
      }));
    },

    setManualValues: (values) => {
      set((state) => ({
        manualValues: { ...state.manualValues, ...values },
      }));
    },

    runPrediction: async () => {
      const { manualValues, report, dataset } = get();
      if (!report) {
        set({ predictionError: "Latih model terlebih dahulu." });
        return null;
      }
      set({ predicting: true, predictionError: null });
      try {
        let normalized = { ...manualValues };
        if (dataset) {
          for (const feature of report.features) {
            const meta = dataset.meta.find((column) => column.name === feature);
            if (meta?.kind === "numeric" && normalized[feature]) {
              normalized[feature] = normalized[feature]
                .toString()
                .replace(/\s/g, "")
                .replace(/\.(?=\d{3}(\D|$))/g, "")
                .replace(",", ".");
            }
          }
        }
        const result = await getMLClient().predict(normalized);
        const record: ManualPrediction = {
          id: uid("pred"),
          createdAt: nowIso(),
          values: { ...manualValues },
          result,
        };
        set((state) => ({
          prediction: result,
          predicting: false,
          history: [record, ...state.history].slice(0, 20),
        }));
        return result;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Prediksi gagal.";
        set({ predicting: false, predictionError: message });
        return null;
      }
    },

    clearHistory: () => set({ history: [], prediction: null }),
  };
});

export function useTaskAlgorithms() {
  return useStudioStore((state) => algorithmsForTask(state.config.task));
}

export function suggestedFeaturesForTarget(dataset: Dataset | null, target: string): SuggestedConfig | null {
  if (!dataset || !target) return null;
  return suggestConfig(dataset, target);
}
