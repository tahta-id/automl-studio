import type { MetadataRoute } from "next";
import { BASE_PATH, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  const basePath = BASE_PATH.replace(/\/+$/, "");

  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: `${basePath}/`,
    scope: `${basePath}/`,
    display: "standalone",
    background_color: "#F7F8FC",
    theme_color: "#F7F8FC",
    lang: "id",
    dir: "ltr",
    categories: ["education", "productivity", "developer tools"],
    icons: [
      { src: `${basePath}/icon.svg`, sizes: "any", type: "image/svg+xml" },
      { src: `${basePath}/apple-touch-icon.png`, sizes: "180x180", type: "image/png" },
      { src: `${basePath}/og-automl-studio.png`, sizes: "1200x630", type: "image/png" },
    ],
  };
}
