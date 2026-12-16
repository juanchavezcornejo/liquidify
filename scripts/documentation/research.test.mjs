import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { resolve } from "node:path"
import { test } from "node:test"
import { readDocumentationBundle } from "../metadata/button-documentation.mjs"
import { inspectComponent, resolveComponent } from "./inspect.mjs"
import { prepareTemplate, resolveTemplate, templateContext } from "./template/build.mjs"
import { canonicalAppleUrl, resolveResearch, validateCatalog, validateRelatedGuidance } from "./template/sources.mjs"

const root = process.cwd(),
  ctx = await templateContext(root),
  component = ctx.payload.components.find((c) => c.slug === "button")
const original = JSON.parse(await readFile(resolve(root, "docs/components/button/documentation/template.json"), "utf8"))
const clone = () => {
    const page = structuredClone(original)
    page.status = "draft"
    delete page.review
    return page
  },
  catalog = () => structuredClone(ctx.catalog)
test("public component resolution is case-insensitive and does not invent Modal", async () => {
  for (const name of ["TextField", "TEXTFIELD", "text-field"])
    assert.equal(resolveComponent(ctx.payload.components, name).slug, "text-field")
  assert.throws(() => resolveComponent(ctx.payload.components, "Modal"), /Verified alternatives: dialog, sheet, alert/)
  assert.throws(
    () => resolveComponent(ctx.payload.components, "InternalWidget"),
    /Verified alternatives: button, text-field, dialog/,
  )
  const site = await mkdtemp(resolve(tmpdir(), "liquidify-inspect-site-"))
  try {
    assert.equal((await inspectComponent("Button", root, site)).mode, "audit")
    await mkdir(resolve(site, "content"))
    await writeFile(
      resolve(site, "content/component-documentation-routes.json"),
      JSON.stringify({ templateSlugs: ["button"] }),
    )
    assert.equal((await inspectComponent("Button", root, site)).mode, "audit")
  } finally {
    await rm(site, { recursive: true, force: true })
  }
})
test("source-backed links generate titles/URLs and carry applicable source evidence", () => {
  const r = resolveResearch(clone(), catalog())
  assert.deepEqual(r.diagnostics, [])
  assert.equal(r.related.at(-1).title, "Apple: SwiftUI Button")
  assert.equal(r.related.at(-1).href, "https://developer.apple.com/documentation/swiftui/button")
  assert.equal(r.research.sources.length, 2)
})
test("unknown references, authored Apple URLs and unknown sections fail even for drafts", () => {
  const p = clone()
  p.related.at(-1).sourceId = "missing"
  assert.throws(() => resolveResearch(p, catalog()), /Unknown Apple source/)
  const q = clone()
  q.related.at(-1).headings = ["Invented"]
  assert.throws(() => resolveResearch(q, catalog()), /Unknown selected source heading/)
  const z = clone()
  z.related.push({ title: "Apple", href: "https://developer.apple.com/design/human-interface-guidelines/buttons" })
  assert.throws(() => resolveResearch(z, catalog()), /must use a reviewed sourceId/)
})
test("source title/URL overrides and blank exceptions are structurally rejected", async () => {
  for (const field of ["title", "href", "sha256"]) {
    const p = clone()
    p.related.at(-1)[field] = "override"
    await assert.rejects(() => prepareTemplate(ctx, component, p), /protected facts/)
  }
  const p = clone()
  p.researchException = { reason: "   " }
  await assert.rejects(() => prepareTemplate(ctx, component, p), /protected facts/)
})
test("missing design guidance is pending; an exception remains covered by editorial review", async () => {
  const p = clone()
  p.related = []
  assert.match(resolveResearch(p, catalog()).diagnostics.join(), /Apple HIG/)
  p.researchException = { reason: "Isolated test-only exception, requiring actual editorial approval." }
  assert.deepEqual(resolveResearch(p, catalog()).diagnostics, [])
  const { bundle } = await resolveTemplate(ctx, component, p)
  assert.ok(bundle.diagnostics.some((d) => d.startsWith("Editorial review")))
})
test("retrieved but unread sources and changed reviewed sections block ready status", async () => {
  const c = catalog()
  delete c.sources.find((s) => s.id === "apple-hig-buttons").review
  assert.match(resolveResearch(clone(), c).diagnostics.join(), /need review/)
  const p = clone()
  p.status = "ready"
  await assert.rejects(() => resolveTemplate({ ...ctx, catalog: c }, component, p), /Research apple-hig-buttons/)
})
test("source changes invalidate associated evidence while unrelated changes do not", async () => {
  const before = await prepareTemplate(ctx, component, clone()),
    c = catalog()
  c.sources.find((s) => s.id === "apple-hig-text-fields").title += " updated"
  assert.equal(
    (await prepareTemplate({ ...ctx, catalog: c }, component, clone())).evidence.fingerprint,
    before.evidence.fingerprint,
  )
  c.sources.find((s) => s.id === "apple-hig-buttons").sha256 = "a".repeat(64)
  const next = await resolveTemplate({ ...ctx, catalog: c }, component, clone())
  assert.notEqual(next.bundle.evidence.fingerprint, before.evidence.fingerprint)
  assert.ok(next.bundle.diagnostics.some((d) => d.startsWith("Research apple-hig-buttons")))
  assert.ok(next.bundle.diagnostics.some((d) => d.startsWith("Example basic:")))
})
test("unavailable new sources remain honest diagnostics without a fabricated review", () => {
  const c = catalog(),
    s = c.sources.find((s) => s.id === "apple-hig-buttons")
  delete s.sha256
  delete s.review
  s.status = "unavailable"
  s.error = "Network unavailable"
  validateCatalog(c)
  assert.match(resolveResearch(clone(), c).diagnostics.join(), /official source is unavailable/)
  for (const bad of [
    "http://developer.apple.com/design/human-interface-guidelines/buttons",
    "https://evil.example/buttons",
    "https://developer.apple.com@evil.example/buttons",
  ])
    assert.throws(() => canonicalAppleUrl(bad))
})
test("historical v1/v2 readers and the frozen v2 schema bundle remain compatible", async () => {
  const old = JSON.parse(
    await readFile(resolve(root, "scripts/documentation/fixtures/button-template-v2.json"), "utf8"),
  )
  assert.equal(readDocumentationBundle(old).schemaVersion, 2)
  const { createRequire } = await import("node:module"),
    require = createRequire(import.meta.url)
  const validate = require(resolve(root, "packages/@liquidify/react/dist/documentation/validators.cjs"))
  assert.equal(validate.bundleV2(old), true, JSON.stringify(validate.bundleV2.errors))
  assert.equal(validate.bundle(old), false)
})

test("Related guidance rejects external descriptions and uppercase or identifier-led continuations", () => {
  for (const link of [
    { sourceId: "apple-hig-buttons", description: [{ kind: "text", text: "for details." }] },
    { title: "Reference", href: "https://example.com", description: [{ kind: "text", text: "for details." }] },
  ])
    assert.throws(() => validateRelatedGuidance([link]), /external references are links only/)
  for (const description of [
    [{ kind: "text", text: " For details." }],
    [{ kind: "strong", content: [{ kind: "text", text: "See details." }] }],
    [{ kind: "code", text: "TextField" }],
    [{ kind: "text", text: "  " }],
  ])
    assert.throws(
      () => validateRelatedGuidance([{ title: "Guide", href: "/docs/guide", description }]),
      /lowercase connecting word/,
    )
  for (const description of [
    [{ kind: "text", text: "for details." }],
    [{ kind: "text", text: "   for details." }],
    [
      { kind: "strong", content: [{ kind: "text", text: " for" }] },
      { kind: "text", text: " details." },
    ],
    [
      { kind: "text", text: "for " },
      { kind: "code", text: "TextField" },
    ],
  ])
    assert.doesNotThrow(() => validateRelatedGuidance([{ title: "Guide", href: "/docs/guide", description }]))
  const p = clone()
  p.related.at(-1).description = [{ kind: "text", text: "for details." }]
  assert.throws(() => resolveResearch(p, catalog()), /external references are links only/)
})
