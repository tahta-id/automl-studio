/*
 * AutoML Studio — Pyodide Web Worker
 * Menjalankan scikit-learn sepenuhnya di browser. Tidak ada data yang dikirim ke server.
 */

const PYODIDE_VERSION = "314.0.8";
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const PACKAGES = ["scikit-learn", "pandas", "numpy", "scipy", "joblib"];

let pyodide = null;
let initPromise = null;
let queue = Promise.resolve();
let loadScriptError = null;
let loadPyodidePromise = null;

async function loadPyodideEngine() {
  if (!loadPyodidePromise) {
    loadPyodidePromise = import(`${INDEX_URL}pyodide.mjs`)
      .then((module) => module.loadPyodide)
      .catch((error) => {
        loadScriptError = error;
        loadPyodidePromise = null;
        throw error;
      });
  }
  return loadPyodidePromise;
}

function post(payload) {
  self.postMessage(payload);
}

function stage(stageName, message) {
  post({ type: "stage", stage: stageName, message });
}

function friendlyError(error) {
  const raw = String((error && (error.message || error.stack)) || error || "Terjadi kesalahan.");
  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const last = lines[lines.length - 1] || raw;
  if (last.includes("ValueError:")) return last.split("ValueError:").pop().trim();
  if (last.includes("Error:")) return last.split("Error:").pop().trim();
  return last.slice(0, 500);
}

async function ensureInit(id) {
  if (pyodide) return pyodide;
  if (loadScriptError) {
    throw new Error(
      "Gagal memuat mesin Python dari CDN. Periksa koneksi internet lalu coba lagi.",
    );
  }
  if (!initPromise) {
    initPromise = (async () => {
      stage("loading-engine", "Menyiapkan mesin Python (pertama kali ±15–30 detik)…");
      const loadPyodide = await loadPyodideEngine();
      pyodide = await loadPyodide({ indexURL: INDEX_URL });
      stage("loading-packages", "Mengunduh scikit-learn, pandas, dan numpy…");
      await pyodide.loadPackage(PACKAGES, {
        messageCallback: (message) => {
          const clean = String(message || "").replace(/\s+/g, " ").trim();
          if (clean) stage("loading-packages", `Menyiapkan paket: ${clean.slice(0, 140)}`);
        },
      });
      stage("loading-packages", "Memuat mesin AutoML…");
      const coreUrl = new URL("py/automl_core.py", self.location.href);
      const response = await fetch(coreUrl);
      if (!response.ok) throw new Error("File mesin ML (automl_core.py) tidak ditemukan.");
      const code = await response.text();
      pyodide.runPython(code);
      stage("ready", "Mesin machine learning siap.");
      return pyodide;
    })().catch((error) => {
      initPromise = null;
      pyodide = null;
      throw new Error(friendlyError(error));
    });
  }
  return initPromise;
}

async function callPython(expression, args = []) {
  const py = await ensureInit();
  const names = [];
  args.forEach((value, index) => {
    const name = `_automl_arg_${index}`;
    py.globals.set(name, value);
    names.push(name);
  });
  try {
    const raw = py.runPython(`${expression}(${names.join(", ")})`);
    const text = String(raw);
    if (typeof raw?.destroy === "function") raw.destroy();
    return text ? JSON.parse(text) : { ok: true };
  } finally {
    names.forEach((name) => {
      try {
        py.globals.delete(name);
      } catch {
        /* noop */
      }
    });
  }
}

async function handle(message) {
  const { id, type, payload } = message || {};
  if (!id) return;
  try {
    if (type === "init") {
      await ensureInit(id);
      post({ id, ok: true, result: { ready: true, version: PYODIDE_VERSION } });
      return;
    }

    if (type === "cancel") {
      post({ id, ok: true });
      return;
    }

    await ensureInit(id);
    let result;
    if (type === "prepare") {
      stage("preparing", "Memeriksa tipe data dan menyiapkan preprocessing…");
      result = await callPython("prepare", [
        JSON.stringify(payload.dataset),
        JSON.stringify(payload.config),
      ]);
    } else if (type === "train_model") {
      stage("training", `Melatih ${payload.label || payload.key}…`);
      result = await callPython("train_model", [payload.key]);
    } else if (type === "finalize") {
      stage("finalizing", "Melatih ulang model terbaik pada seluruh data…");
      result = await callPython("finalize_best", [payload.key]);
    } else if (type === "predict") {
      result = await callPython("predict", [JSON.stringify(payload.values)]);
    } else if (type === "export_predictions") {
      result = await callPython("export_predictions_csv", []);
    } else if (type === "export_processed") {
      result = await callPython("export_processed_csv", []);
    } else if (type === "export_model") {
      result = await callPython("export_model_base64", []);
    } else if (type === "reset") {
      result = await callPython("reset_state", []);
    } else {
      throw new Error(`Perintah tidak dikenal: ${type}`);
    }

    if (result && result.ok === false) {
      post({
        id,
        ok: false,
        error: result.error || "Proses gagal.",
        skipped: Boolean(result.skipped),
        raw: result,
      });
    } else {
      post({ id, ok: true, result });
    }
  } catch (error) {
    post({ id, ok: false, error: friendlyError(error) });
  }
}

self.onmessage = (event) => {
  const message = event.data;
  if (!message || !message.id) return;
  queue = queue.then(() => handle(message)).catch(() => {});
};
