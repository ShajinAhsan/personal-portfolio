import { siteDescription, siteName } from "@/lib/seo";
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteName} — Portfolio`,
    short_name: "Shajin",
    description: siteDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#FCFCF9",
    theme_color: "#0F0F0E",
    lang: "en-US",
    categories: ["portfolio", "technology", "education"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
