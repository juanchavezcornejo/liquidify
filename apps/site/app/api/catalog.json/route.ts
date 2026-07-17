import { catalog } from "@/lib/catalog"

export const dynamic = "force-static"

export function GET() {
  return Response.json(catalog, {
    headers: {
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      "X-Liquidify-Catalog-Version": String(catalog.schemaVersion),
    },
  })
}
