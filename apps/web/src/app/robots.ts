import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/auth/", "/settings", "/dashboard", "/history", "/vault/", "/offline/"] },
    sitemap: "https://cybersaathi.abarjun.online/sitemap.xml",
  };
}
