import type { MetadataRoute } from "next";
import guides from "@/lib/guides.json";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/emergency", "/privacy", "/before-you-pay", "/privacy-check",
    ...guides.languages.en.map(item => "/emergency/" + item.slug)];
  return paths.map(path => ({ url: "https://cybersaathi.abarjun.online" + path }));
}
