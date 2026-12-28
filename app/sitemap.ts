import { catalog, questions, SITE } from "../lib/data.ts";
export default function sitemap() {
  return ["", ...catalog.categories.map((c) => `/c/${c.id}`), ...catalog.families.map((f) => `/p/${f.id}`), ...questions().map((q) => `/q/${q.slug}`)].map((p) => ({ url: `${SITE}${p}/` }));
}
export const dynamic = "force-static";
