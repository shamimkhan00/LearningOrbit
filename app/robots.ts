import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/sign-in", "/sign-up", "/contact", "/privacy-policy", "/terms-and-conditions"],
      disallow: ["/dashboard", "/setup", "/api/"],
    },
    sitemap: "https://learningorbit.in/sitemap.xml",
  };
}
