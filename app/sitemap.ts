import type { MetadataRoute } from "next";
import { canonicalUrlWithSlash } from "@/lib/site";

export const dynamic = "force-static";

const ROUTES = [
  { path: "/", priority: 1, changeFrequency: "weekly" as const },
  { path: "/studio/", priority: 0.95, changeFrequency: "weekly" as const },
  { path: "/examples/", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/docs/", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/docs/dataset/", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/docs/ml-landscape/", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/docs/metrics/", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/docs/python/", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/docs/troubleshooting/", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/privacy/", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/changelog/", priority: 0.5, changeFrequency: "weekly" as const },
  { path: "/contributing/", priority: 0.5, changeFrequency: "monthly" as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return ROUTES.map((route) => ({
    url: canonicalUrlWithSlash(route.path),
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
