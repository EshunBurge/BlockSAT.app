import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/features", "/how-it-works", "/faq", "/about", "/contact", "/how-we-write-questions", "/for-schools", "/changelog", "/roadmap", "/brand", "/signup", "/login", "/legal/terms", "/legal/privacy"].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
  }));
}
