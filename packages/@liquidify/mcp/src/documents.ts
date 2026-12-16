import { createHash } from "node:crypto"
import { brotliDecompressSync } from "node:zlib"
import { z } from "zod"
import type { Catalog } from "./catalog.js"

export const localeSchema = z.enum(["en", "es", "fr", "pt", "zh", "ja"])
type Locale = z.infer<typeof localeSchema>
const translation = z.object({ title: z.string().min(1), content: z.string().min(1) })
const snapshotSchema = z.object({
  version: z.string().min(1),
  componentUrls: z.record(z.string(), z.string().startsWith("/docs/")).default({}),
  fingerprints: z.record(z.string(), z.string().regex(/^[a-f0-9]{64}$/)),
  sections: z
    .array(
      z.object({
        id: z.string().startsWith("/docs/").max(512),
        variants: z.partialRecord(localeSchema, translation),
      }),
    )
    .min(1),
})
export const documentSchema = translation.extend({
  id: z.string(),
  path: z.string(),
  requestedLocale: localeSchema,
  locale: localeSchema,
  fallback: z.boolean(),
  version: z.string(),
  revision: z.string(),
  url: z.string().optional(),
})
type Document = z.infer<typeof documentSchema>
function normalize(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .normalize("NFD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
}
export function createDocumentation(catalog: Catalog, snapshot?: { revision: string; data: string }) {
  const pages = new Map<
    string,
    {
      path: string
      version: string
      revision: string
      variants: Partial<Record<Locale, z.infer<typeof translation>>> & { en: z.infer<typeof translation> }
    }
  >()
  for (const m of catalog)
    for (const doc of m.guidance) {
      if (pages.has(doc.id)) throw new Error(`Duplicate document: ${doc.id}`)
      pages.set(doc.id, { path: doc.path, version: m.package.version, revision: m.fingerprint, variants: { en: doc } })
    }
  let status: "packaged" | "matched" | "incompatible" = "packaged"
  let componentUrls: Record<string, string> = {}
  if (snapshot) {
    // The site hashes the uncompressed snapshot, including package fingerprints even when the prose is unchanged.
    const bytes = brotliDecompressSync(Buffer.from(snapshot.data, "base64"), { maxOutputLength: 32 * 1024 * 1024 })
    if (createHash("sha256").update(bytes).digest("hex") !== snapshot.revision)
      throw new Error("Documentation digest mismatch")
    const docs = snapshotSchema.parse(JSON.parse(bytes.toString()))
    status = catalog.every((m) => docs.fingerprints[m.package.name] === m.fingerprint) ? "matched" : "incompatible"
    if (status === "matched") {
      componentUrls = docs.componentUrls
      for (const { id, variants } of docs.sections) {
        if (!variants.en || pages.has(id)) throw new Error(`Missing English or duplicate document: ${id}`)
        pages.set(id, {
          path: id,
          version: docs.version,
          revision: snapshot.revision,
          variants: { ...variants, en: variants.en },
        })
      }
    }
  }
  const cache = new Map<Locale, Map<string, { doc: Document; text: string }>>()
  function localized(requestedLocale: Locale) {
    const previous = cache.get(requestedLocale)
    if (previous) return previous
    const entries = new Map<string, { doc: Document; text: string }>()
    for (const [id, page] of pages) {
      const locale = page.variants[requestedLocale] ? requestedLocale : "en"
      const { title, content } = page.variants[requestedLocale] ?? page.variants.en
      const doc: Document = {
        id,
        path: page.path,
        title,
        content,
        locale,
        requestedLocale,
        fallback: locale !== requestedLocale,
        version: page.version,
        revision: page.revision,
      }
      if (id.startsWith("/docs/")) doc.url = `https://liquidify.dev${locale === "en" ? "" : `/${locale}`}${id}`
      entries.set(id, { doc, text: normalize(`${id} ${title} ${content}`) })
    }
    cache.set(requestedLocale, entries)
    return entries
  }
  return {
    status,
    revision: status === "matched" ? snapshot?.revision : undefined,
    total: pages.size,
    componentUrl(slug: string) {
      return componentUrls[slug]
    },
    get(id: string, locale: Locale) {
      if (id.startsWith("/docs/") && status === "incompatible")
        throw new Error(
          "Documentation does not match installed package fingerprints. Use matching documentation or query installed contracts.",
        )
      return localized(locale).get(id)?.doc
    },
    search(query: string, locale: Locale) {
      const q = normalize(query.trim())
      const results = []
      for (const { doc, text } of localized(locale).values()) {
        if (!text.includes(q)) continue
        const { content, ...summary } = doc
        const offset = q ? Math.max(0, normalize(content).indexOf(q) - 70) : 0
        results.push({ ...summary, excerpt: content.slice(offset, offset + 240) })
      }
      if (q)
        results.sort(
          (a, b) =>
            Number(a.fallback) - Number(b.fallback) ||
            Number(normalize(b.title).includes(q)) - Number(normalize(a.title).includes(q)),
        )
      return results
    },
  }
}
export type Documentation = ReturnType<typeof createDocumentation>
