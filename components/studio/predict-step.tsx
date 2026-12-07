"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Gauge,
  History,
  Info,
  Loader2,
  RotateCcw,
  Shuffle,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Wand2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useStudioStore } from "@/lib/store";
import type { ColumnMeta } from "@/lib/types";
import { cn, formatNumber, formatPercent } from "@/lib/utils";

function NumericField({
  meta,
  value,
  onChange,
}: {
  meta: ColumnMeta;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`field-${meta.name}`} className="text-[11px] font-bold text-ink-800">
          {meta.name}
        </label>
        <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[8px] font-bold uppercase text-sky-700">
          angka
        </span>
      </div>
      <input
        id={`field-${meta.name}`}
        type="number"
        step="any"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={meta.median !== undefined ? `median: ${formatNumber(meta.median, 4)}` : "Masukkan angka"}
        className="input mt-1.5 h-10 font-mono text-xs"
      />
      <p className="mt-1 flex flex-wrap gap-x-2 text-[9px] text-ink-400">
        {meta.min !== undefined && meta.max !== undefined && (
          <span>
            Rentang data: {formatNumber(meta.min, 3)} – {formatNumber(meta.max, 3)}
          </span>
        )}
        {meta.median !== undefined && <span>Median: {formatNumber(meta.median, 3)}</span>}
      </p>
    </div>
  );
}

function CategoricalField({
  meta,
  value,
  onChange,
}: {
  meta: ColumnMeta;
  value: string;
  onChange: (value: string) => void;
}) {
  const options = meta.topValues ?? [];
  const useSelect = options.length > 0 && options.length <= 20;
  const listId = `list-${meta.name.replace(/\W+/g, "-")}`;
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`field-${meta.name}`} className="text-[11px] font-bold text-ink-800">
          {meta.name}
        </label>
        <span className="rounded bg-violet-50 px-1.5 py-0.5 text-[8px] font-bold uppercase text-violet-700">
          kategori
        </span>
      </div>
      {useSelect ? (
        <select
          id={`field-${meta.name}`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="input mt-1.5 h-10 text-xs"
        >
          <option value="">(kosong — isi otomatis)</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <>
          <input
            id={`field-${meta.name}`}
            list={listId}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={options[0] ?? "Masukkan kategori"}
            className="input mt-1.5 h-10 text-xs"
          />
          <datalist id={listId}>
            {options.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
        </>
      )}
      <p className="mt-1 text-[9px] text-ink-400">
        {options.length > 0 ? `${options.length} nilai umum` : "Nilai bebas"}
        {meta.missing > 0 && " · kosong = modus"}
      </p>
    </div>
  );
}

export function PredictStep() {
  const dataset = useStudioStore((state) => state.dataset);
  const report = useStudioStore((state) => state.report);
  const manualValues = useStudioStore((state) => state.manualValues);
  const prediction = useStudioStore((state) => state.prediction);
  const predicting = useStudioStore((state) => state.predicting);
  const predictionError = useStudioStore((state) => state.predictionError);
  const history = useStudioStore((state) => state.history);
  const setStep = useStudioStore((state) => state.setStep);
  const setManualValue = useStudioStore((state) => state.setManualValue);
  const setManualValues = useStudioStore((state) => state.setManualValues);
  const initManualValues = useStudioStore((state) => state.initManualValues);
  const runPrediction = useStudioStore((state) => state.runPrediction);
  const clearHistory = useStudioStore((state) => state.clearHistory);
  const [sampleSeed, setSampleSeed] = useState(0);

  const fields = useMemo(() => {
    if (!dataset || !report) return [];
    return report.features
      .map((feature) => dataset.meta.find((column) => column.name === feature))
      .filter((meta): meta is ColumnMeta => Boolean(meta));
  }, [dataset, report]);

  if (!report || !dataset) {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <Target className="h-5 w-5" />
        </span>
        <h2 className="mt-4 text-lg font-extrabold text-ink-900">Prediksi belum tersedia</h2>
        <p className="mt-1.5 text-sm text-ink-500">
          Latih model terlebih dahulu, lalu kembali ke halaman ini untuk mencoba prediksi manual.
        </p>
        <Button className="mt-5" onClick={() => setStep(2)}>
          Atur & latih model <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  const best = report.models.find((model) => model.key === report.bestKey);
  const numericFields = fields.filter((meta) => meta.kind === "numeric");
  const categoricalFields = fields.filter((meta) => meta.kind !== "numeric");
  const isClassification = report.task === "classification";
  const isClustering = report.task === "clustering";
  const topProbability = prediction?.probabilities?.[0];

  function fillFromData(random = false) {
    if (!dataset || !report) return;
    const targetIndex = new Map(dataset.columns.map((column, index) => [column, index]));
    let rowIndex = 0;
    if (random) {
      rowIndex = Math.floor(Math.random() * dataset.rowCount);
    } else {
      rowIndex = (sampleSeed * 7 + 3) % dataset.rowCount;
      setSampleSeed((value) => value + 1);
    }
    const row = dataset.rows[rowIndex];
    const values: Record<string, string> = {};
    for (const feature of report.features) {
      const index = targetIndex.get(feature);
      if (index === undefined) continue;
      const cell = row[index];
      values[feature] = cell === null || cell === undefined ? "" : String(cell);
    }
    setManualValues(values);
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">
            <Target className="h-3 w-3" />
            Prediksi manual
          </span>
          <h1 className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-ink-900 sm:text-[34px]">
            Coba model dengan data baru.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-500">
            Form di bawah dibuat otomatis dari fitur dataset. Isi nilai variabel, lalu lihat
            hasil {isClustering ? "cluster yang ditetapkan model" : `prediksi ${isClassification ? "beserta probabilitas tiap kelas" : "beserta perkiraan error model"}`}.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setStep(4)}>
            <ArrowLeft className="h-4 w-4" /> Hasil
          </Button>
          <Button variant="outline" onClick={() => setStep(6)}>
            Ekspor <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {best && (
          <Badge variant="warning">
            <Trophy className="h-3 w-3" />
            Model: {best.name}
          </Badge>
        )}
        {!isClustering && (
          <Badge variant="neutral">
            <Target className="h-3 w-3" />
            Target: {report.target}
          </Badge>
        )}
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          {fields.length} variabel input
        </Badge>
        <Badge variant="info">{isClustering ? "Clustering" : isClassification ? "Klasifikasi" : "Regresi"}</Badge>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <section className="surface overflow-hidden">
          <div className="flex flex-col justify-between gap-3 border-b border-ink-100 px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-extrabold text-ink-900">Masukkan nilai variabel</h2>
              <p className="mt-0.5 text-[10px] text-ink-400">
                Kosongkan kolom untuk memakai nilai otomatis (median/modus).
              </p>
            </div>
            <div className="flex gap-1.5">
              <Button variant="ghost" size="sm" onClick={initManualValues} title="Isi dengan nilai tengah dataset">
                <Wand2 className="h-3.5 w-3.5" /> Nilai tengah
              </Button>
              <Button variant="outline" size="sm" onClick={() => fillFromData(true)} title="Ambil baris acak dari dataset">
                <Shuffle className="h-3.5 w-3.5" /> Contoh acak
              </Button>
            </div>
          </div>

          <div className="p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {numericFields.map((meta) => (
                <NumericField
                  key={meta.name}
                  meta={meta}
                  value={manualValues[meta.name] ?? ""}
                  onChange={(value) => setManualValue(meta.name, value)}
                />
              ))}
            </div>

            {categoricalFields.length > 0 && (
              <>
                <div className="my-5 flex items-center gap-3">
                  <span className="h-px flex-1 bg-ink-100" />
                  <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-ink-400">
                    Variabel kategori
                  </span>
                  <span className="h-px flex-1 bg-ink-100" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {categoricalFields.map((meta) => (
                    <CategoricalField
                      key={meta.name}
                      meta={meta}
                      value={manualValues[meta.name] ?? ""}
                      onChange={(value) => setManualValue(meta.name, value)}
                    />
                  ))}
                </div>
              </>
            )}

            <div className="mt-6 flex flex-col gap-3 border-t border-ink-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-1.5 text-[9px] text-ink-400">
                <Info className="mt-0.5 h-3 w-3 shrink-0" />
                Prediksi memakai model yang sudah dilatih ulang pada seluruh dataset.
              </div>
              <Button
                size="lg"
                onClick={() => void runPrediction()}
                disabled={predicting || manualValues === null}
                className="w-full sm:w-auto"
              >
                {predicting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {predicting ? "Menghitung…" : "Prediksi sekarang"}
              </Button>
            </div>
          </div>
        </section>

        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="relative overflow-hidden rounded-2xl border border-brand-100 bg-gradient-to-br from-ink-950 to-brand-950 p-5 text-white shadow-lift">
            <div className="pointer-events-none absolute -right-8 -top-12 h-48 w-48 rounded-full bg-brand-500/25 blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-brand-200">
                  <Gauge className="h-3 w-3" />
                  Hasil prediksi
                </span>
                {prediction && (
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[8px] font-medium text-white/60">
                    {new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
              </div>

              {predictionError && (
                <p className="mt-4 rounded-lg bg-rose-500/15 px-3 py-2 text-[11px] text-rose-200 ring-1 ring-rose-400/20">
                  {predictionError}
                </p>
              )}

              {!prediction && !predicting && !predictionError && (
                <div className="py-10 text-center">
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/[0.06] text-white/30 ring-1 ring-white/10">
                    <Target className="h-6 w-6" />
                  </span>
                  <p className="mt-3 text-sm font-bold text-white/80">Belum ada prediksi</p>
                  <p className="mx-auto mt-1 max-w-[220px] text-[10px] leading-relaxed text-white/35">
                    Isi variabel di samping lalu tekan “Prediksi sekarang” untuk melihat hasilnya.
                  </p>
                </div>
              )}

              {predicting && (
                <div className="py-12 text-center">
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-300" />
                  <p className="mt-3 text-xs font-semibold text-white/70">Menghitung prediksi…</p>
                </div>
              )}

              {prediction && (
                <div className="mt-4">
                  {isClustering ? (
                    <>
                      <p className="text-[9px] font-bold uppercase tracking-wide text-white/40">Cluster assignment</p>
                      <p className="mt-1 break-words text-3xl font-extrabold tracking-tight text-white">
                        {String(prediction.value)}
                      </p>
                      {prediction.cluster !== undefined && prediction.cluster !== null && (
                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <div className="rounded-xl bg-white/[0.06] px-3 py-2.5 ring-1 ring-white/10"><p className="text-[9px] text-white/45">Cluster ID</p><p className="font-mono text-sm font-bold">{prediction.cluster}</p></div>
                          <div className="rounded-xl bg-white/[0.06] px-3 py-2.5 ring-1 ring-white/10"><p className="text-[9px] text-white/45">Ukuran cluster</p><p className="font-mono text-sm font-bold">{prediction.clusterSize ?? "—"}</p></div>
                        </div>
                      )}
                      <p className="mt-3 text-[9px] leading-relaxed text-white/40">Assignment intrinsic; tidak ada label kelas eksternal. Periksa cluster + domain.</p>
                    </>
                  ) : isClassification ? (
                    <>
                      <p className="text-[9px] font-bold uppercase tracking-wide text-white/40">Kelas prediksi</p>
                      <p className="mt-1 break-words text-3xl font-extrabold tracking-tight text-white">
                        {String(prediction.value)}
                      </p>
                      {prediction.confidence !== undefined && (
                        <div className="mt-4">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-white/45">Keyakinan model</span>
                            <span className="font-bold text-emerald-300">{formatPercent(prediction.confidence)}</span>
                          </div>
                          <Progress
                            value={(prediction.confidence ?? 0) * 100}
                            className="mt-1.5 h-1.5 bg-white/10"
                            barClassName="bg-gradient-to-r from-emerald-400 to-teal-300"
                          />
                        </div>
                      )}

                      {prediction.probabilities && prediction.probabilities.length > 0 && (
                        <div className="mt-5 space-y-2.5">
                          <p className="text-[9px] font-bold uppercase tracking-wide text-white/40">
                            Probabilitas tiap kelas
                          </p>
                          {prediction.probabilities.map((item) => (
                            <div key={item.label}>
                              <div className="flex items-center justify-between text-[10px]">
                                <span className={cn("truncate font-semibold", item.label === String(prediction.value) ? "text-white" : "text-white/55")}>
                                  {item.label}
                                </span>
                                <span className="font-mono font-bold text-white/70">
                                  {formatPercent(item.probability)}
                                </span>
                              </div>
                              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-all duration-700",
                                    item.label === String(prediction.value)
                                      ? "bg-gradient-to-r from-brand-400 to-violet-300"
                                      : "bg-white/25",
                                  )}
                                  style={{ width: `${Math.max(item.probability * 100, 1)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-[9px] font-bold uppercase tracking-wide text-white/40">Nilai prediksi</p>
                      <p className="mt-1 text-4xl font-extrabold tracking-tight text-white">
                        {formatNumber(Number(prediction.value), 4)}
                      </p>
                      {typeof best?.metrics.rmse === "number" && (
                        <div className="mt-4 rounded-xl bg-white/[0.06] px-3 py-2.5 ring-1 ring-white/10">
                          <p className="text-[9px] text-white/45">Perkiraan rentang (± RMSE)</p>
                          <p className="mt-0.5 font-mono text-sm font-bold text-white/85">
                            {formatNumber(Number(prediction.value) - best.metrics.rmse, 3)} —{" "}
                            {formatNumber(Number(prediction.value) + best.metrics.rmse, 3)}
                          </p>
                        </div>
                      )}
                      <p className="mt-3 flex items-start gap-1.5 text-[9px] leading-relaxed text-white/40">
                        <Info className="mt-0.5 h-3 w-3 shrink-0" />
                        Model regresi memprediksi angka kontinu. RMSE menunjukkan rata-rata selisih
                        prediksi terhadap nilai aktual saat pengujian.
                      </p>
                    </>
                  )}

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="text-[9px] text-white/35">{isClustering ? "Mode clustering" : `Target: ${report.target}`}</span>
                    <button
                      type="button"
                      onClick={() => void runPrediction()}
                      className="inline-flex items-center gap-1 text-[9px] font-bold text-brand-300 hover:text-white"
                    >
                      <RotateCcw className="h-2.5 w-2.5" /> Hitung ulang
                    </button>
                  </div>
                </div>
              )}

              {topProbability && isClassification && prediction && (
                <div className="mt-4 rounded-lg bg-white/[0.04] px-3 py-2 text-[9px] text-white/40 ring-1 ring-white/10">
                  Kelas teratas: <span className="font-bold text-white/70">{topProbability.label}</span> ·{" "}
                  {prediction.probabilities?.length} kelas total
                </div>
              )}
            </div>
          </section>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold text-amber-800">
              <Sparkles className="h-3 w-3" /> Tips mencoba
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-amber-700">
              Gunakan “Contoh acak” untuk mengambil satu baris asli dataset, lalu ubah beberapa
              variabel dan bandingkan hasilnya.
            </p>
          </div>
        </div>
      </div>

      {history.length > 0 && (
        <section className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-ink-400" />
              <h2 className="text-sm font-extrabold text-ink-900">Riwayat prediksi</h2>
              <Badge variant="neutral">{history.length}</Badge>
            </div>
            <Button variant="ghost" size="sm" onClick={clearHistory}>
              <Trash2 className="h-3.5 w-3.5" /> Bersihkan
            </Button>
          </div>
          <div className="divide-y divide-ink-100">
            {history.map((record) => (
              <div key={record.id} className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    <Target className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="text-[12px] font-bold text-ink-900">
                      {record.result.task === "clustering"
                        ? `Cluster: ${record.result.value}`
                        : record.result.task === "classification"
                          ? `Kelas: ${record.result.value}`
                          : `Nilai: ${formatNumber(Number(record.result.value), 4)}`}
                      {record.result.confidence !== undefined && (
                        <span className="ml-2 text-[9px] font-medium text-emerald-600">
                          {formatPercent(record.result.confidence)} yakin
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-[9px] text-ink-400">
                      {new Date(record.createdAt).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {Object.values(record.values).filter(Boolean).length} variabel diisi
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setManualValues(record.values)}
                  className="self-start sm:self-auto"
                >
                  <RotateCcw className="h-3 w-3" /> Isi ulang
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-ink-200/70 bg-white/60 px-4 py-3 sm:flex-row">
        <p className="flex items-center gap-1.5 text-[10px] text-ink-400">
          <Info className="h-3 w-3" /> Hasil prediksi bersifat estimasi, bukan keputusan final.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setStep(4)}>
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke hasil
          </Button>
          <Button size="sm" onClick={() => setStep(6)}>
            Lanjut ekspor <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
