import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AutoML Studio — Machine Learning Tanpa Coding",
  description:
    "Latih 14 algoritma machine learning, prediksi manual, unduh kode Python, dan ekspor laporan PDF — semuanya langsung di browser tanpa coding.",
  keywords: [
    "AutoML",
    "machine learning",
    "tanpa coding",
    "scikit-learn",
    "prediksi",
    "data science",
  ],
  authors: [{ name: "AutoML Studio" }],
  openGraph: {
    title: "AutoML Studio — Machine Learning Tanpa Coding",
    description:
      "Upload dataset, bandingkan 14 algoritma, dan dapatkan model terbaik beserta kode Python & laporan PDF.",
    type: "website",
    locale: "id_ID",
  },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${sans.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
