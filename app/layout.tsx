import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { THEME_STORAGE_KEY } from "@/lib/theme";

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
    "Latih 18 algoritma machine learning, prediksi manual, unduh kode Python, dan ekspor laporan PDF — semuanya langsung di browser tanpa coding.",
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
      "Upload dataset, bandingkan 18 algoritma, dan dapatkan model terbaik beserta kode Python & laporan PDF.",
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
    <html lang="id" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var m=window.localStorage.getItem(k);if(m!=="light"&&m!=="dark"&&m!=="system")m="system";var d=m==="dark"||(m==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.dataset.theme=m;r.dataset.resolvedTheme=d?"dark":"light";r.style.colorScheme=d?"dark":"light";var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",d?"#020617":"#4f46e5");}catch(e){}})();`,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
