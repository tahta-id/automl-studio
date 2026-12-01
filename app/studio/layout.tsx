import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Studio — AutoML Studio",
  description:
    "Upload dataset, latih 14 algoritma machine learning, prediksi manual, unduh kode Python, dan ekspor laporan PDF — langsung di browser.",
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
