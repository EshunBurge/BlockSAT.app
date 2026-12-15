import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/dashboard", "/play", "/progress", "/classes", "/leaderboard", "/profile", "/settings"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
