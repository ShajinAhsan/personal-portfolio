import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      lastModified: "2026-12-21",
      changeFrequency: "monthly",
      priority: 1,
      images: [`${siteUrl}/og-image.jpg`, `${siteUrl}/portrait.webp`],
    },
  ];
}
