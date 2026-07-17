import type { MetadataRoute } from "next"
import { catalogComponents } from "@/lib/catalog"
import { source } from "@/lib/source"

const routes = ["", "/docs", "/docs/getting-started", "/docs/components", "/docs/packages", "/examples", "/showcase", "/community", "/ai", "/versions", "/license", "/brand"]

export default function sitemap(): MetadataRoute.Sitemap {
  const documentationRoutes = source.getPages().map((page) => page.url)
  const componentRoutes = catalogComponents.flatMap((component) => [
    `/docs/components/${component.slug}`,
    ...component.variantPages.map((variant) => `/docs/components/${variant.slug}`),
  ])
  return [...new Set([...routes, ...documentationRoutes, ...componentRoutes])]
    .map((route) => ({ url: `https://liquidify.dev${route}`, changeFrequency: route === "" ? "weekly" : "monthly", priority: route === "" ? 1 : 0.7 }))
}
