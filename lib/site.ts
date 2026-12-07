export const SITE_NAME = "AutoML Studio";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://tahta-id.github.io/automl-studio"
).replace(/\/+$/, "");

export const SITE_REPO_URL =
  process.env.NEXT_PUBLIC_REPOSITORY_URL ||
  "https://github.com/tahta-id/automl-studio";

export const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || "halo@automl.studio";

export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

export const SITE_DESCRIPTION =
  "AutoML untuk data tabular tanpa coding: upload CSV/XLSX, bandingkan semua model klasifikasi, regresi, dan clustering, prediksi, unduh model, kode Python reproducible, prediksi CSV, dan laporan PDF — pemrosesan data di browser.";

export const SITE_KEYWORDS = [
  "AutoML",
  "machine learning tanpa coding",
  "no-code machine learning",
  "data tabular",
  "klasifikasi",
  "regresi",
  "scikit-learn",
  "Pyodide",
  "ekspor kode Python",
  "laporan PDF",
  "model joblib",
  "prediksi CSV",
];

export function sitePath(path = "/") {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${BASE_PATH}${cleanPath}`;
}

export function canonicalUrl(path = "/") {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${cleanPath}`;
}

export function canonicalUrlWithSlash(path = "/") {
  const url = canonicalUrl(path);
  return path === "/" || url.endsWith("/") ? url : `${url}/`;
}
