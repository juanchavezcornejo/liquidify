import assert from "node:assert/strict"
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import { test } from "node:test"
import { pathToFileURL } from "node:url"
import { hash } from "./build.mjs"
import { checkDocumentationExports } from "./check-exports.mjs"

const root = process.cwd(),
  pkg = resolve(root, "packages/@liquidify/react")
const read = async (p) => JSON.parse(await readFile(p, "utf8"))
const seal = (o) => {
  const { fingerprint, ...v } = o
  return { ...v, fingerprint: hash(JSON.stringify(v)) }
}
const put = (p, o) => writeFile(p, `${JSON.stringify(o, null, 2)}\n`)
async function fixture(run) {
  const dir = await mkdtemp("/tmp/liquidify-doc-exports-")
  try {
    for (const name of ["react", "tokens", "motion", "glass"])
      await cp(resolve(root, "packages/@liquidify", name), resolve(dir, name), {
        recursive: true,
        filter: (p) => !p.includes("/node_modules"),
      })
    await run(resolve(dir, "react"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
async function changeBundle(pkg, change) {
  const path = resolve(pkg, "dist/documentation/templates/button.json")
  const b = await read(path)
  change(b)
  const value = seal(b)
  await put(path, value)
  for (const f of ["index.json", "templates/index.json"]) {
    const p = resolve(pkg, "dist/documentation", f),
      index = await read(p),
      record = index.components.find((c) => c.slug === "button")
    record.fingerprint = value.fingerprint
    record.status = value.page.status
    record.diagnostics = value.diagnostics
    await put(p, seal(index))
  }
  const m = await read(resolve(pkg, "dist/metadata.json"))
  for (const path of Object.keys(m.artifacts)) m.artifacts[path] = hash(await readFile(resolve(pkg, path)))
  await put(resolve(pkg, "dist/metadata.json"), seal(m))
}
test("current source and package-only exports agree on reviewed Button", async () => {
  const a = await checkDocumentationExports({ packageRoot: pkg, sourceRoot: root, slugs: ["button"] })
  assert(a.valid, JSON.stringify(a))
  assert.deepEqual(a.diagnostics, [])
  assert.equal(a.pages[0].format, "liquidify-component-template")
  const b = await checkDocumentationExports({ packageRoot: pkg, slugs: ["button"], requireReady: true })
  assert(b.valid, JSON.stringify(b))
  assert.deepEqual(a.pages, b.pages)
})
test("a draft can be inspected but cannot pass the release gate", () =>
  fixture(async (pkg) => {
    await changeBundle(pkg, (bundle) => {
      bundle.page.status = "draft"
      delete bundle.page.review
      bundle.diagnostics = ["Editorial review required"]
    })
    const options = { packageRoot: pkg, slugs: ["button"] }
    const draft = await checkDocumentationExports(options)
    assert(draft.valid, JSON.stringify(draft))
    assert(draft.diagnostics.some((d) => d.code === "pending"))
    const release = await checkDocumentationExports({ ...options, requireReady: true })
    assert.equal(release.valid, false)
    assert(release.diagnostics.some((d) => d.code === "not-ready"))
  }))
test("package without authoring checkout validates mixed formats deterministically", () =>
  fixture(async (pkg) => {
    const { checkDocumentationExports: checkPackedExports } = await import(
      pathToFileURL(resolve(pkg, "dist/documentation/check-exports.mjs")).href
    )
    const a = await checkPackedExports({ packageRoot: pkg })
    const b = await checkPackedExports({ packageRoot: pkg })
    assert(a.valid, JSON.stringify(a))
    assert.deepEqual(a, b)
    assert.equal(
      new Set(a.pages.map((p) => p.slug)).size,
      (await read(resolve(pkg, "dist/metadata.json"))).components.length,
    )
    for (const slug of ["dialog", "text-field"])
      assert.deepEqual(
        a.pages
          .filter((p) => p.slug === slug)
          .map((p) => p.format)
          .sort(),
        ["liquidify-component-template"],
      )
  }))
test("obsolete fields, protected facts, unknown references, duplicate anchors and old versions fail", () =>
  fixture(async (pkg) => {
    const file = resolve(pkg, "dist/documentation/templates/button.json"),
      original = await read(file)
    for (const change of [
      (b) => (b.page.tokens[0].note = "removed"),
      (b) => (b.contract.props[0].displayTypes = ["fake"]),
      (b) => delete b.contract.props[0].displayTypes,
      (b) => (b.contract.props[0].branches = []),
      (b) => (b.page.props[0].displayTypes = ["fake"]),
      (b) => (b.contract.props[0].type = "any"),
      (b) => b.page.sections[0].blocks.push({ kind: "example", id: "missing" }),
      (b) => b.page.sections[0].aliases.push("appearance"),
      (b) => (b.schemaVersion = 1),
    ]) {
      await changeBundle(pkg, (b) => {
        Object.assign(b, structuredClone(original))
        change(b)
      })
      const result = await checkDocumentationExports({ packageRoot: pkg, slugs: ["button"] })
      assert.equal(result.valid, false, JSON.stringify(result))
    }
  }))
test("stale assets and unsafe package exports fail without repair", () =>
  fixture(async (pkg) => {
    const b = await read(resolve(pkg, "dist/documentation/templates/button.json")),
      asset = Object.values(b.assets)[0]
    await writeFile(resolve(pkg, asset.path), "stale")
    const result = await checkDocumentationExports({ packageRoot: pkg, slugs: ["button"] })
    assert.equal(result.valid, false)
    assert(result.diagnostics.some((d) => /artifact|hash/i.test(d.message)))
  }))

test("package-only source references cannot override generated labels or evidence", () =>
  fixture(async (pkg) => {
    const original = await read(resolve(pkg, "dist/documentation/templates/button.json"))
    for (const change of [
      (b) => (b.related.at(-1).title = "Authored title"),
      (b) => (b.related.at(-1).href = "https://example.com"),
      (b) => (b.research.sources[0].sha256 = "f".repeat(64)),
      (b) => (b.page.related.at(-1).sourceId = "unknown-source"),
    ]) {
      await changeBundle(pkg, (b) => {
        Object.assign(b, structuredClone(original))
        change(b)
      })
      const result = await checkDocumentationExports({ packageRoot: pkg, slugs: ["button"] })
      assert.equal(result.valid, false, JSON.stringify(result))
    }
  }))
test("changed shipped source evidence is detected offline without a library checkout", () =>
  fixture(async (pkg) => {
    const path = resolve(pkg, "dist/documentation/templates/sources.json"),
      catalog = await read(path)
    catalog.sources.find((s) => s.id === "apple-hig-buttons").sha256 = "e".repeat(64)
    await put(path, catalog)
    await changeBundle(pkg, () => {})
    const result = await checkDocumentationExports({ packageRoot: pkg, slugs: ["button"] })
    assert.equal(result.valid, false, JSON.stringify(result))
    assert(
      result.diagnostics.some((d) => /research|source/i.test(d.message)),
      JSON.stringify(result),
    )
  }))

test("package-only checks reject described external links and capitalized internal continuations", () =>
  fixture(async (pkg) => {
    const original = await read(resolve(pkg, "dist/documentation/templates/button.json"))
    for (const change of [
      (b) => (b.page.related.find((l) => l.sourceId).description = [{ kind: "text", text: "for more details." }]),
      (b) =>
        b.page.related.push({
          title: "External",
          href: "https://example.com",
          description: [{ kind: "text", text: "for more details." }],
        }),
      (b) =>
        (b.page.related.find((l) => l.href?.startsWith("/")).description = [
          { kind: "text", text: "For more details." },
        ]),
    ]) {
      await changeBundle(pkg, (b) => {
        Object.assign(b, structuredClone(original))
        change(b)
      })
      const result = await checkDocumentationExports({ packageRoot: pkg, slugs: ["button"] })
      assert.equal(result.valid, false, JSON.stringify(result))
      assert(
        result.diagnostics.some((d) => /Related guidance/.test(d.message)),
        JSON.stringify(result),
      )
    }
  }))
