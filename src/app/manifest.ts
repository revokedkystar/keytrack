import type { MetadataRoute } from "next";
import { BRAND_COLORS } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "keytrack",
    short_name: "keytrack",
    description: "Apprentice work log, college, photos, diary and projects.",
    start_url: "/",
    display: "standalone",
    background_color: BRAND_COLORS.black,
    theme_color: BRAND_COLORS.black,
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
