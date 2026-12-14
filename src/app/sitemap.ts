import { MetadataRoute } from "next";

import { SITE_URL } from "@/config/constants";
import { GAME_SLUGS } from "@/config/games";
import { locales } from "@/i18n/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_URL;
  const routes = [
    "",
    "/about",
    "/experience",
    "/projects",
    "/games",
    "/contact",
    "/book",
    "/resume",
  ];

  const sitemapEntries: MetadataRoute.Sitemap = [];

  locales.forEach((locale) => {
    [...routes, ...GAME_SLUGS.map((slug) => `/games/${slug}`)].forEach((route) => {
      sitemapEntries.push({
        url: `${baseUrl}/${locale}${route}`,
        lastModified: new Date(),
        changeFrequency: route === "/projects" ? "weekly" : "monthly",
        priority: route === "" ? 1 : 0.8,
      });
    });
  });

  return sitemapEntries;
}
