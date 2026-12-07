import type { Metadata } from "next";
import { canonicalUrlWithSlash } from "@/lib/site";

export const metadata: Metadata = {
  title: "Studio — AutoML Studio",
  description:
    "Upload CSV/XLSX, latih semua model klasifikasi + regresi + clustering, prediksi manual, unduh kode Python reproducible, model.joblib, prediksi CSV, dan laporan PDF — pemrosesan data di browser.",
  alternates: { canonical: canonicalUrlWithSlash("/studio") },
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
