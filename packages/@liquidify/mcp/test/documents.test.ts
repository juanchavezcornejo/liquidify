import { readdirSync, readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { createDocumentation, queryCatalog, validateCatalog } from "../src/catalog.js"

const catalog = validateCatalog(JSON.parse(readFileSync(new URL("../dist/catalog.json", import.meta.url), "utf8")))
const snapshot = JSON.parse(readFileSync(new URL("../dist/documentation.json", import.meta.url), "utf8"))
const docs = createDocumentation(catalog, snapshot)
const terms = {
  en: "Installation",
  es: "instalacion",
  fr: "installer",
  pt: "instalacao",
  zh: "安装",
  ja: "インストール",
} as const
it("round-trips every section across languages with explicit fallback", () => {
  expect(docs.status).toBe("matched")
  for (const locale of Object.keys(terms) as (keyof typeof terms)[]) {
    const items = docs.search("", locale)
    expect(items.length).toBeGreaterThan(100)
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length)
    for (const summary of items) {
      const page = docs.get(summary.id, locale)
      if (
        !page?.content ||
        page.title !== summary.title ||
        page.requestedLocale !== locale ||
        page.fallback !== (page.locale !== locale)
      )
        throw new Error(summary.id)
      if (
        page.id.startsWith("/docs/") &&
        page.url !== `https://liquidify.dev${page.locale === "en" ? "" : `/${page.locale}`}${page.id}`
      )
        throw new Error(page.id)
    }
    const match = docs.search(terms[locale], locale).find((item) => item.id.includes("/quickstart/installation"))
    if (!match) throw new Error(`Missing installation guide for ${locale}`)
    expect(match).toMatchObject({ locale, fallback: false, revision: snapshot.revision })
    expect(queryCatalog(catalog, "get_doc", { locale, id: match.id }, docs).data).toEqual(docs.get(match.id, locale))
  }
}, 30000)
it("supports multilingual pagination, exact identifiers, accents, empty results and English defaults", () => {
  const first = queryCatalog(catalog, "search_docs", { query: "安装", locale: "zh", limit: 1 }, docs)
  expect(first.data).toMatchObject({ nextOffset: 1, items: [{ locale: "zh", fallback: false }] })
  expect(
    queryCatalog(catalog, "search_docs", { query: "安装", locale: "zh", limit: 1, offset: 1 }, docs).data,
  ).not.toEqual(first.data)
  expect(docs.search("instalación", "es")).toEqual(docs.search("instalacion", "es"))
  expect(docs.search("nonexistent-liquidify-page-12345", "fr")).toHaveLength(0)
  expect(queryCatalog(catalog, "get_doc", { id: "/docs/components/button#api-reference" }, docs).data).toMatchObject({
    locale: "en",
    fallback: false,
  })
  expect(docs.get("getting-started", "ja")).toMatchObject({ locale: "en", fallback: true, requestedLocale: "ja" })
  expect(() => queryCatalog(catalog, "search_docs", { locale: "xx" }, docs)).toThrow()
})
it("keeps a mismatched release's editorial content out of project results", () => {
  expect(() => createDocumentation(catalog, { ...snapshot, revision: "0".repeat(64) })).toThrow(/digest/)
  if (!catalog[0]) throw new Error("Missing test metadata")
  const other = createDocumentation([{ ...catalog[0], fingerprint: "a".repeat(64) }], snapshot)
  expect(other.status).toBe("incompatible")
  expect(other.search("", "es")).toHaveLength(0)
  expect(() => other.get("/docs/components/button", "es")).toThrow(/does not match/)
})

it("rejects duplicate guidance identifiers and incomplete source sections", async () => {
  const { createHash } = await import("node:crypto")
  const { brotliCompressSync } = await import("node:zlib")
  expect(() => createDocumentation([...catalog, ...catalog])).toThrow(/Duplicate/)
  const data = JSON.stringify({
    version: "1",
    fingerprints: Object.fromEntries(catalog.map((m) => [m.package.name, m.fingerprint])),
    sections: [{ id: "/docs/test", variants: { fr: { title: "Essai", content: "Essai" } } }],
  })
  expect(() =>
    createDocumentation(catalog, {
      revision: createHash("sha256").update(data).digest("hex"),
      data: brotliCompressSync(data).toString("base64"),
    }),
  ).toThrow(/Missing English/)
})

it("returns the public indexes and the matching site's canonical component guides", () => {
  expect(docs.get("/docs/components/all-components", "en")?.content).toContain("[Button](/docs/components/button)")
  expect(docs.get("/docs/styling-and-theming/iconography", "ja")?.content.split("\n").length).toBeGreaterThan(200)
  for (const adapter of [undefined, docs]) {
    expect(queryCatalog(catalog, "get_component", { slug: "button" }, adapter).data).toMatchObject({
      documentationUrl: "/docs/components/button",
      documentationStatus: "stable",
    })
    expect(queryCatalog(catalog, "list_components", { query: "GlassEffectContainer" }, adapter).data).toMatchObject({
      items: [{ docsUrl: "https://liquidify.dev/docs/developing-and-support/motion#api-glass-effect-container" }],
    })
  }
})

it("distinguishes a missing guide in earlier metadata from an available site guide", () => {
  const earlier = structuredClone(catalog)
  const button = earlier.flatMap((item) => item.components).find((component) => component.slug === "button")
  if (!button) throw new Error("Missing Button contract")
  delete button.documentationUrl
  button.documentationStatus = "missing"
  expect(queryCatalog(earlier, "get_component", { slug: "button" }).data).toMatchObject({
    documentationStatus: "missing",
  })
  expect(queryCatalog(earlier, "get_component", { slug: "button" }, docs).data).toMatchObject({
    documentationUrl: "/docs/components/button",
    documentationStatus: "available",
  })
})

it("round-trips every packaged example to its authoritative TSX source", () => {
  const folder = new URL("../../../../scripts/metadata/examples/", import.meta.url)
  const files = readdirSync(folder).filter((file) => file.endsWith(".tsx"))
  const examples = catalog.flatMap((item) => item.examples)
  expect(new Set(examples.map((example) => example.id)).size).toBe(examples.length)
  expect(examples.map((example) => example.source).sort()).toEqual(
    files.map((file) => `scripts/metadata/examples/${file}`).sort(),
  )
  for (const example of examples) {
    const code = readFileSync(new URL(`../../../../${example.source}`, import.meta.url), "utf8")
    const result = queryCatalog(catalog, "get_example", { id: example.id }, docs)
    expect(result.data).toEqual({ ...example, code })
  }
})

it("matches every paginated component and its canonical link to the package contract", () => {
  const components = catalog.flatMap((item) => item.components)
  const remaining = new Map(components.map((component) => [component.slug, component]))
  expect(remaining.size).toBe(components.length)
  for (let offset = 0; offset < components.length; offset += 10) {
    const page = queryCatalog(catalog, "list_components", { offset }, docs).data
    if (!("items" in page)) throw new Error("Missing component page")
    expect(page.total).toBe(components.length)
    expect(page.items).toHaveLength(Math.min(10, components.length - offset))
    expect(page.nextOffset).toBe(offset + 10 < components.length ? offset + 10 : null)
    for (const item of page.items) {
      if (!("slug" in item)) throw new Error("Missing component slug")
      const component = remaining.get(item.slug)
      expect(remaining.delete(item.slug)).toBe(true)
      const documentationUrl = docs.componentUrl(item.slug)
      expect(item.docsUrl).toBe(`https://liquidify.dev${documentationUrl}`)
      expect(queryCatalog(catalog, "get_component", { slug: item.slug }, docs).data).toEqual({
        ...component,
        documentationUrl,
        documentationStatus:
          component?.documentationStatus === "missing" ? "available" : component?.documentationStatus,
      })
    }
  }
  expect(remaining.size).toBe(0)
})
