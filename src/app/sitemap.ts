import { siteOrigin } from "@/lib/site-url";
import type { MetadataRoute } from "next";
import { projects } from "@/lib/marketplace-data";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = siteOrigin;

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/marketplace`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/membership`, changeFrequency: "monthly", priority: 0.8 },
    { url: baseUrl + "/membership/method", priority: 0.8 },
    { url: baseUrl + "/membership/request", priority: 0.7 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/contact`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/legal/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/legal/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/legal/compliance`, changeFrequency: "yearly", priority: 0.5 },
  ];
  const projectRoutes: MetadataRoute.Sitemap = projects.map((project) => ({
    url: `${baseUrl}/${project.slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...projectRoutes];
}
