import { createHash } from "node:crypto"
import { describe, it, expect } from "vitest"
import { readFileSync } from "node:fs"
import { validateCatalog, queryCatalog } from "../src/catalog.js"
import { verifyFingerprint, loadCatalog } from "../src/load.js"
const raw = ["tokens", "motion", "glass", "react"].map((n) =>
  JSON.parse(readFileSync(new URL(`../../${n}/dist/metadata.json`, import.meta.url), "utf8")),
)
const catalog = validateCatalog(raw)
describe("catalog contract", () => {
  it("covers all component entries and root exports", () => {
    const react = catalog.find((m) => m.package.name === "@liquidify/react")!
    for (const e of react.package.exports.filter((e) => e.kind === "component"))
      expect(react.components.some((c) => c.importPath === e.importPath)).toBe(true)
    expect(react.symbols.some((s) => s.name === "Button")).toBe(true)
  })
  it("paginates discovery and resolves aliases", () => {
    const page = queryCatalog(catalog, "list_components", { limit: 1 }).data as any
    expect(page.items).toHaveLength(1)
    expect(page.nextOffset).toBe(1)
    expect((queryCatalog(catalog, "get_component", { slug: "toggle-checkbox" }).data as any).slug).toBe("toggle")
  })
  it("resolves owned and retired member identifiers to parent contracts and anchors", () => {
    const sidebar = queryCatalog(catalog, "get_component", { slug: "sidebar-item" }).data as any
    expect(sidebar.slug).toBe("sidebar")
    expect(
      sidebar.linkedComponents
        .find((member: any) => member.member === "Item")
        .props.some((prop: any) => prop.name === "value"),
    ).toBe(true)
    const result = queryCatalog(catalog, "list_components", { query: "SidebarItem" }).data as any
    expect(result.items[0].docsUrl).toMatch(/sidebar#api-sidebar-item$/)
    expect((queryCatalog(catalog, "get_component", { slug: "GlassMorphItem" }).data as any).name).toBe(
      "GlassEffectContainer",
    )
    expect(queryCatalog(catalog, "get_component", { slug: "Form.Section" }).schemaVersion).toBe(3)
  })
  it("retrieves every tool with provenance", () => {
    for (const [name, args] of Object.entries({
      get_package: { name: "@liquidify/react" },
      get_example: { id: "button" },
      get_tokens: { query: "color" },
      search_docs: { query: "Liquidify" },
      get_doc: { id: "getting-started" },
    }))
      expect(queryCatalog(catalog, name as any, args).provenance).toHaveLength(4)
  })
  it("rejects unsupported input and absent identifiers", () => {
    expect(() => queryCatalog(catalog, "list_components", { limit: 51 })).toThrow()
    expect(() => queryCatalog(catalog, "list_components", { command: "rm" })).toThrow()
    expect(() => queryCatalog(catalog, "get_component", { slug: "invented" })).toThrow(/Unknown/)
    expect(() => validateCatalog([{ ...raw[0], schemaVersion: 99 }])).toThrow()
  })
  it("detects altered fingerprints and incompatible builds", () => {
    raw.forEach(verifyFingerprint)
    expect(() => verifyFingerprint({ ...raw[0], tokens: {} })).toThrow(/fingerprint/)
    expect(() => validateCatalog(raw.map((m, i) => (i ? m : { ...m, fingerprint: "a".repeat(64) })))).toThrow(
      /fingerprint/,
    )
    const incompatible = structuredClone(raw)
    incompatible[0].package.version = "0.0.1"
    const { fingerprint: previous, ...payload } = incompatible[0]
    incompatible[0].fingerprint = createHash("sha256").update(JSON.stringify(payload)).digest("hex")
    expect(() => validateCatalog(incompatible)).toThrow(/Incompatible/)
    expect(() => validateCatalog([...raw, raw[0]])).toThrow(/Duplicate/)
    expect(() => queryCatalog(catalog, "not_a_tool" as any, {})).toThrow(/Unknown tool/)
  })
  it("never substitutes bundled metadata for a missing installation", async () => {
    await expect(loadCatalog({ project: "/tmp/liquidify-does-not-exist" })).rejects.toThrow(/unavailable/)
    await expect(loadCatalog({})).rejects.toThrow(/exactly one/)
  })
})

it("only exposes the installed subset and explains missing APIs", () => {
  const subset = validateCatalog([raw[0]])
  expect(queryCatalog(subset, "get_tokens", { query: "color.accent" }).data).toMatchObject({
    items: expect.arrayContaining([expect.objectContaining({ name: "color.accent" })]),
  })
  expect(queryCatalog(subset, "list_components", {}).data).toMatchObject({ total: 0 })
  for (const [tool, input] of [
    ["get_component", { slug: "button" }],
    ["get_package", { name: "@liquidify/react" }],
    ["get_example", { id: "button" }],
  ] as const) {
    expect(() => queryCatalog(subset, tool, input)).toThrow(/@liquidify\/react is unavailable.*@liquidify\/tokens/)
  }
  expect(() => queryCatalog(catalog, "get_component", { slug: "constructor" })).toThrow(/Unknown component/)
})
