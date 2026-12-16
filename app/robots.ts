import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    // Private pages (/admin, /terminal, /parties, account) send "noindex" themselves.
    // They are not blocked here: a blocked URL can still be indexed, because Google never sees its noindex.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
