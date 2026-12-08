import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { PORTFOLIO_THEME_STORAGE_KEY, THEME_STORAGE_KEY } from "@/lib/theme";
import {
  canonicalUrl,
  canonicalUrlWithSlash,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_REPO_URL,
  SITE_URL,
} from "@/lib/site";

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

const shareImage = `${SITE_URL}/og-automl-studio.png`;
const shareImageAlt =
  "AutoML Studio: upload data tabular, bandingkan model klasifikasi + regresi, ekspor kode Python + model + prediksi + laporan PDF";

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: `${SITE_NAME} — Machine Learning Tanpa Coding`,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "EducationalApplication",
  alternates: { canonical: canonicalUrlWithSlash("/") },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/icon.svg`, type: "image/svg+xml" },
    ],
    apple: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/apple-touch-icon.png`,
  },
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/manifest.webmanifest`,
  openGraph: {
    title: `${SITE_NAME} — Machine Learning Tanpa Coding`,
    description:
      "Upload CSV/XLSX, bandingkan semua model klasifikasi + regresi, dapatkan model terbaik + kode Python + model.joblib + prediksi CSV + laporan PDF; pemrosesan data di browser.",
    type: "website",
    locale: "id_ID",
    url: canonicalUrlWithSlash("/"),
    siteName: SITE_NAME,
    images: [
      {
        url: shareImage,
        width: 1200,
        height: 630,
        alt: shareImageAlt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Machine Learning Tanpa Coding`,
    description:
      "AutoML tanpa coding untuk data tabular; pemrosesan lokal; kode Python + model + prediksi + PDF; runtime CDN saat pertama kali.",
    images: [{ url: shareImage, alt: shareImageAlt }],
  },
  other: {
    "repository": SITE_REPO_URL,
  },
};

export const viewport: Viewport = {
  themeColor: "#F7F8FC",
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
            __html: `(function(){try{var k=${JSON.stringify(PORTFOLIO_THEME_STORAGE_KEY)};var legacy=${JSON.stringify(THEME_STORAGE_KEY)};var m=window.localStorage.getItem(k);if(m!=="light"&&m!=="dark"&&m!=="system")m=window.localStorage.getItem(legacy);if(m!=="light"&&m!=="dark"&&m!=="system")m="system";var d=m==="dark"||(m==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.dataset.theme=m;r.dataset.resolvedTheme=d?"dark":"light";r.style.colorScheme=d?"dark":"light";var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",d?"#0C0F16":"#F7F8FC");}catch(e){}})();`,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
