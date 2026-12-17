import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { dirname, resolve } from "node:path"
import { after, before, test } from "node:test"
import { fileURLToPath } from "node:url"
import { chromium } from "@playwright/test"
import { prepareTemplate, resolveTemplate, templateContext } from "./template/build.mjs"
import { captureTemplateFigures } from "./template/capture.mjs"
import { scaffoldTemplate } from "./template/cli.mjs"
import { compileTemplateExamples } from "./template/examples.mjs"
import { compactProp, contentHash, imageDimensions, inside, inspectStructure, safeHref } from "./template/model.mjs"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const fixtureRoot = await mkdtemp(resolve(tmpdir(), "liquidify-template-examples-"))
const ctx = { ...(await templateContext(root)), root: fixtureRoot },
  component = ctx.payload.components.find((c) => c.slug === "button")
const original = JSON.parse(await readFile(resolve(root, "docs/components/button/documentation/template.json"), "utf8"))
const clone = () => {
  const { review, ...draft } = structuredClone(original)
  return { ...draft, status: "draft" }
}

before(async () => {
  for (const path of ["packages", "node_modules", "docs"])
    await symlink(resolve(root, path), resolve(fixtureRoot, path), "dir")
  await compileTemplateExamples(ctx, component, original)
})
after(() => rm(fixtureRoot, { recursive: true, force: true }))

test("template preserves accepted accessible examples and generated API selection", async () => {
  const receipt = JSON.parse(
    await readFile(resolve(root, "scripts/documentation/fixtures/button-current-examples.json"), "utf8"),
  )
  const migration = JSON.parse(
    await readFile(resolve(root, "scripts/documentation/fixtures", receipt.supersedes), "utf8"),
  )
  assert.deepEqual(Object.keys(receipt.examples).sort(), Object.keys(migration.examples).sort())
  const { bundle } = await resolveTemplate(ctx, component)
  for (const [id, digest] of Object.entries(receipt.examples))
    assert.equal(createHash("sha256").update(bundle.examples[id].code).digest("hex"), digest)
  assert.equal(bundle.contract.props.find((p) => p.name === "aria-label").required, true)
  assert.equal(bundle.contract.props.find((p) => p.name === "href").requirement, "conditional")
  assert.ok(!JSON.stringify(bundle.contract).includes("branches"))
  assert.ok(bundle.contract.props.find((p) => p.name === "ref").type.includes("HTMLAnchorElement"))
  assert.equal(bundle.page.status, original.status)
  if (original.status === "ready") assert.deepEqual(bundle.diagnostics, [])
  assert.ok(bundle.diagnostics.every((d) => d.startsWith("Figure ") || d.startsWith("Editorial review")))
})
test("core frame accepts arbitrary ordered middle topics, but rejects misplaced topics and duplicate core sections", () => {
  const p = clone()
  p.sections.splice(1, 0, { id: "custom-topic", title: "A component-specific decision", role: "topic", blocks: [] })
  inspectStructure(p, component, ctx.validate)
  p.sections.push({ id: "later", title: "Too late", role: "topic", blocks: [] })
  assert.throws(() => inspectStructure(p, component, ctx.validate), /Topics belong/)
  const duplicate = clone()
  duplicate.sections.push({ ...duplicate.sections[0], id: "another-usage", aliases: [] })
  assert.throws(() => inspectStructure(duplicate, component, ctx.validate), /Duplicate core/)
})
test("protected fields, unsupported blocks and arbitrary styling fail even for drafts", () => {
  for (const protectedValue of [
    { type: "any" },
    { required: true },
    { defaultValue: "wrong" },
    { branches: [] },
    { displayTypes: ["fake"] },
  ]) {
    const p = clone()
    Object.assign(p.props[0], protectedValue)
    assert.throws(() => inspectStructure(p, component, ctx.validate), /protected facts/)
  }
  for (const block of [
    { kind: "html", html: "<script/>" },
    { kind: "prose", content: [{ kind: "text", text: "x" }], className: "custom" },
  ]) {
    const p = clone()
    p.sections[0].blocks.push(block)
    assert.throws(() => inspectStructure(p, component, ctx.validate), /protected facts/)
  }
  const token = clone()
  token.tokens[0].value = "1px"
  assert.throws(() => inspectStructure(token, component, ctx.validate), /protected facts/)
})
test("unknown references, branch selections, anchors and public token names fail", async () => {
  const missing = clone()
  missing.sections[0].blocks.push({ kind: "example", id: "missing" })
  assert.throws(() => inspectStructure(missing, component, ctx.validate), /Unknown example/)
  const duplicate = clone()
  duplicate.sections[0].aliases.push(duplicate.sections[1].id)
  assert.throws(() => inspectStructure(duplicate, component, ctx.validate), /Duplicate template anchor/)
  const branch = clone()
  branch.header.introduction = [
    { kind: "fact", reference: { kind: "prop", name: "href", field: "type", branch: "invented" } },
  ]
  await assert.rejects(() => prepareTemplate(ctx, component, branch), /protected facts/)
  const token = clone()
  token.tokens = [{ name: "--lq-button-fill" }]
  await assert.rejects(() => prepareTemplate(ctx, component, token), /Unresolved public token/)
  const wildcard = clone()
  wildcard.tokens = [{ name: "--lq-space-" }]
  await assert.rejects(() => prepareTemplate(ctx, component, wildcard), /Unresolved public token/)
  const anchor = clone()
  anchor.header.introduction = [{ kind: "link", href: "#missing", content: [{ kind: "text", text: "x" }] }]
  await assert.rejects(() => prepareTemplate(ctx, component, anchor), /Unknown anchor/)
})
test("safe links and image assets reject executable or escaping input", async () => {
  for (const href of ["javascript:alert(1)", "//example.com", "/\\evil.com", "https://example.com\nfoo"])
    assert.throws(() => safeHref(href), /Unsafe link/)
  safeHref("/docs/test")
  safeHref("https://example.com/test")
  safeHref("#usage")
  await assert.rejects(() => inside(root, "../secrets"), /Unsafe source path/)
  assert.throws(
    () => imageDimensions(Buffer.from('<svg width="10" height="10"><script>alert(1)</script></svg>'), "x.svg"),
    /Unsafe SVG/,
  )
  assert.deepEqual(
    imageDimensions(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="20"><rect width="10" height="20"/></svg>',
      ),
      "x.svg",
    ),
    { width: 10, height: 20 },
  )
})
test("fixtures cover conditional input, overlay, generic table, root-only imports and zero topics", async () => {
  for (const slug of ["text-field", "dialog", "table", "theme"]) {
    const c = ctx.payload.components.find((c) => c.slug === slug),
      p = scaffoldTemplate(c)
    const { bundle } = await resolveTemplate(ctx, c, p)
    assert.equal(bundle.importCode, `import { ${c.name} } from "${c.importPath}";`)
    assert.deepEqual(bundle.contract.props, [])
    assert.equal("branches" in bundle.contract, false)
    assert.equal(bundle.page.sections.filter((s) => s.role === "topic").length, 0)
    if (slug === "theme") assert.equal(c.importPath, "@liquidify/react")
  }
})
async function fixture(run) {
  const dir = await mkdtemp(resolve(tmpdir(), "liquidify-template-test-"))
  try {
    await symlink(resolve(root, "packages"), resolve(dir, "packages"), "dir")
    await symlink(resolve(root, "node_modules"), resolve(dir, "node_modules"), "dir")
    await mkdir(resolve(dir, "docs/components/button"), { recursive: true })
    await cp(
      resolve(root, "docs/components/button/documentation"),
      resolve(dir, "docs/components/button/documentation"),
      { recursive: true },
    )
    await cp(resolve(root, "docs/component-documentation"), resolve(dir, "docs/component-documentation"), {
      recursive: true,
    })
    await mkdir(resolve(dir, ".cache/documentation-templates"), { recursive: true })
    await cp(
      resolve(fixtureRoot, ".cache/documentation-templates/button"),
      resolve(dir, ".cache/documentation-templates/button"),
      { recursive: true },
    )
    await run({ ...ctx, root: dir }, resolve(dir, "docs/components/button/documentation"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
test("a clean build compiles missing examples while checks still reject missing or altered evidence", async () =>
  fixture(async (local) => {
    const cache = resolve(local.root, ".cache/documentation-templates/button")
    await rm(cache, { recursive: true })
    await assert.rejects(() => resolveTemplate(local, component), /docs:examples/)
    const options = { buildMissingExamples: true }
    const { bundle } = await resolveTemplate(local, component, original, options)
    assert.deepEqual(bundle.diagnostics, [])
    await writeFile(resolve(cache, "basic/app.js"), "changed")
    await assert.rejects(
      () => resolveTemplate(local, component, original, options),
      /compiled asset fingerprint mismatch/,
    )
  }))
test("invalid enum values and invalid input branches fail actual example compilation", async () =>
  fixture(async (local, dir) => {
    await writeFile(
      resolve(dir, "template-examples/basic.jsx"),
      'import {Button} from "@liquidify/react"; export default ()=><Button variant="prominent"/>',
    )
    await assert.rejects(() => compileTemplateExamples(local, component, original), /not assignable/)
    await writeFile(
      resolve(dir, "template-examples/basic.jsx"),
      'import {TextField} from "@liquidify/react"; export default ()=><TextField multiline secure/>',
    )
    await assert.rejects(() => compileTemplateExamples(local, component, original), /not assignable/)
    for (const source of [
      '<Button as="a">Missing destination</Button>',
      '<Button asChild as="a" href="/">Invalid combination</Button>',
      '<Button href="/">Native button cannot navigate</Button>',
    ]) {
      await writeFile(
        resolve(dir, "template-examples/basic.jsx"),
        `import {Button} from "@liquidify/react"; export default ()=>${source}`,
      )
      await assert.rejects(() => compileTemplateExamples(local, component, original), /not assignable|missing/)
    }
  }))
test("changed CSS dependencies invalidate examples and review", async () =>
  fixture(async (local, dir) => {
    await writeFile(resolve(dir, "template-examples/styles.css"), "main {display:grid;}")
    const { bundle } = await resolveTemplate(local, component, clone())
    assert.ok(bundle.diagnostics.some((d) => d.startsWith("Example basic:")))
    const ready = clone()
    ready.status = "ready"
    await assert.rejects(() => resolveTemplate(local, component, ready), /ready but failed/)
  }))
test("missing required figures, altered dimensions and retained evidence cannot become ready", async () => {
  const missing = clone()
  delete missing.figures[0].assets
  delete missing.figures[0].mobile
  const { bundle } = await resolveTemplate(ctx, component, missing)
  assert.ok(bundle.diagnostics.some((d) => d.includes("assets are required")))
  const ready = clone()
  ready.status = "ready"
  ready.figures[0].kind = "retained"
  delete ready.figures[0].example
  delete ready.figures[0].source
  await assert.rejects(() => resolveTemplate(ctx, component, ready), /retained approved asset/)
  const wrong = clone()
  wrong.figures[0].kind = "capture"
  wrong.figures[0].example = "basic"
  wrong.figures[0].assets.light.width = 1
  wrong.figures[0].assets.dark.width = 1
  await assert.rejects(() => resolveTemplate(ctx, component, wrong), /dimensions mismatch/)
})
test("heading artwork must exist and cannot also be rendered as an inline figure", () => {
  const p = clone()
  p.header.figure = "missing-heading-artwork"
  assert.throws(() => inspectStructure(p, component, ctx.validate), /Unknown heading figure/)
  p.header.figure = p.figures[0].id
  p.sections[0].blocks.push({ kind: "figure", id: p.header.figure })
  assert.throws(() => inspectStructure(p, component, ctx.validate), /rendered figure/)
})
test("draft becomes ready only with current editorial evidence; content changes revoke review", async () =>
  fixture(async (local) => {
    const p = clone()
    delete p.header.figure
    p.figures = []
    const remove = (blocks) =>
      blocks.filter((b) => b.kind !== "figure").map((b) => (b.blocks ? { ...b, blocks: remove(b.blocks) } : b))
    p.sections.forEach((s) => {
      s.blocks = remove(s.blocks)
    })
    await compileTemplateExamples(local, component, p)
    const result = await resolveTemplate(local, component, p)
    assert.deepEqual(result.bundle.diagnostics, [
      "Editorial review required: review prose, examples and figures against current evidence",
    ])
    // Test-only simulated editorial receipt; no repository page is marked reviewed.
    p.review = {
      reviewer: "test fixture",
      reviewedAt: "test",
      content: contentHash(p),
      evidence: result.bundle.evidence.fingerprint,
      figures: result.figureHash,
    }
    p.status = "ready"
    assert.deepEqual((await resolveTemplate(local, component, p)).bundle.diagnostics, [])
    p.header.description = "Changed prose"
    await assert.rejects(() => resolveTemplate(local, component, p), /Editorial review/)
  }))

test("template adoption covers the complete inventory with current canonical formats", async () => {
  const index = JSON.parse(
    await readFile(resolve(root, "packages/@liquidify/react/dist/documentation/templates/index.json"), "utf8"),
  )
  const legacy = JSON.parse(
    await readFile(resolve(root, "packages/@liquidify/react/dist/documentation/index.json"), "utf8"),
  )
  assert.equal(index.components.length, ctx.payload.components.length)
  const authored = []
  for (const c of ctx.payload.components) {
    try {
      await readFile(resolve(root, `docs/components/${c.slug}/documentation/template.json`))
      authored.push(c.slug)
    } catch (error) {
      if (error.code !== "ENOENT") throw error
    }
  }
  assert.deepEqual(
    index.components
      .filter((c) => c.status !== "not authored")
      .map((c) => c.slug)
      .sort(),
    authored.sort(),
  )
  assert.equal(
    index.components.filter((c) => c.status === "not authored").length,
    ctx.payload.components.length - authored.length,
  )
  for (const canonical of legacy.components.filter((entry) => entry.format === "liquidify-component-template")) {
    const template = index.components.find((entry) => entry.slug === canonical.slug)
    assert.equal(canonical.status, template.status)
    assert.equal(canonical.fingerprint, template.fingerprint)
    assert.deepEqual(canonical.diagnostics, template.diagnostics)
  }
})

test("exported subpath TSX and root-only imports compile against matching declarations", async () =>
  fixture(async (local, dir) => {
    const p = clone()
    p.examples = p.examples.filter((e) => e.id === "basic")
    p.examples[0].source = "template-examples/subpath.tsx"
    // Keep source declarations referenced by sections for structural validation.
    p.examples.push(...original.examples.filter((e) => e.id !== "basic"))
    await writeFile(
      resolve(dir, "template-examples/subpath.tsx"),
      'import {Button} from "@liquidify/react/button"; import {Theme} from "@liquidify/react"; export default ()=><Theme><Button aria-label="Save">Save</Button></Theme>',
    )
    await compileTemplateExamples(local, component, p)
  }))

test("examples resolve public glass provider declarations from the matching package", async () =>
  fixture(async (local, dir) => {
    const p = clone()
    p.examples[0].source = "template-examples/material-provider.tsx"
    await writeFile(
      resolve(dir, p.examples[0].source),
      'import {Material} from "@liquidify/glass"; import {Button} from "@liquidify/react/button"; export default ()=><Material default="clear"><Button aria-label="Save">Save</Button></Material>',
    )
    await compileTemplateExamples(local, component, p)
  }))
test("examples compile React DOM portal imports from the peer declarations", async () =>
  fixture(async (local, dir) => {
    const p = clone()
    p.examples[0].source = "template-examples/portal-peer.tsx"
    await writeFile(
      resolve(dir, p.examples[0].source),
      'import {useState} from "react"; import {createPortal} from "react-dom"; import {Theme} from "@liquidify/react"; export default function Example(){const [open,setOpen]=useState(false);return <><button type="button" onClick={()=>setOpen(!open)}>Toggle</button>{open&&createPortal(<Theme type="dark"><span>Notice</span></Theme>,document.body)}</>}',
    )
    await compileTemplateExamples(local, component, p)
  }))
test("examples preserve explicit tokens, glass and component CSS order", async () =>
  fixture(async (local, dir) => {
    const p = clone()
    p.examples[0].source = "template-examples/css-order.tsx"
    await writeFile(
      resolve(dir, p.examples[0].source),
      'import "@liquidify/tokens/variables.css"; import "@liquidify/glass/glass.css"; import "@liquidify/react/styles.css"; import {ContextMenu} from "@liquidify/react/context-menu"; export default ()=><ContextMenu aria-label="Context actions" defaultOpen items={[{id:"copy",label:"Copy"}]}>Source</ContextMenu>',
    )
    await compileTemplateExamples(local, component, p)
    const base = resolve(local.root, ".cache/documentation-templates/button/basic")
    const server = createServer(async (req, res) => {
      try {
        const file = req.url === "/" ? "index.html" : req.url.slice(1)
        res.setHeader(
          "Content-Type",
          file.endsWith(".css") ? "text/css" : file.endsWith(".js") ? "text/javascript" : "text/html",
        )
        res.end(await readFile(await inside(base, file)))
      } catch {
        res.writeHead(404).end()
      }
    })
    await new Promise((done) => server.listen(0, "127.0.0.1", done))
    let browser
    try {
      browser = await chromium.launch()
      const view = await browser.newPage({ reducedMotion: "reduce" })
      await view.goto(`http://127.0.0.1:${server.address().port}/`)
      await view.getByRole("menuitem", { name: "Copy" }).waitFor()
      assert.equal(await view.getByRole("menu").evaluate((el) => getComputedStyle(el).position), "fixed")
    } finally {
      try {
        await browser?.close()
      } finally {
        await new Promise((done) => server.close(done))
      }
    }
  }))

test("diagram helper changes invalidate evidence, and missing figure files remain draft diagnostics", async () =>
  fixture(async (local, dir) => {
    await writeFile(
      resolve(dir, "diagram.mjs"),
      'import {color} from "./diagram-colors.mjs"; export function renderFigure(){return color}',
    )
    await writeFile(resolve(dir, "diagram-colors.mjs"), 'export const color="red"')
    const p = clone()
    p.figures[0].kind = "diagram"
    p.figures[0].source = "diagram.mjs"
    const before = await prepareTemplate(local, component, p)
    await writeFile(resolve(dir, "diagram-colors.mjs"), 'export const color="blue"')
    const after = await prepareTemplate(local, component, p)
    assert.notEqual(before.evidence.fingerprint, after.evidence.fingerprint)
    p.figures[0].assets.light.source = "template-assets/missing.png"
    assert.ok(
      (await resolveTemplate(local, component, p)).bundle.diagnostics.some((d) =>
        d.includes("missing assets/light asset"),
      ),
    )
  }))

test("actual capture and diagram receipts validate light/dark, mobile and stale assets", async () =>
  fixture(async (local, dir) => {
    const p = scaffoldTemplate(component)
    p.examples = [
      { id: "basic", title: "Save", description: "A native action.", source: "template-examples/basic.jsx" },
    ]
    p.props = [{ name: "children" }]
    p.researchException = { reason: "Test-only capture fixture; source review is tested separately." }
    p.sections[0].blocks = [{ kind: "example", id: "basic" }]
    delete p.header.figure
    p.figures = [
      {
        id: "actual-button",
        title: "Button",
        caption: [{ kind: "text", text: "A native action." }],
        alt: "Save changes button",
        kind: "capture",
        required: true,
        example: "basic",
        assets: Object.fromEntries(
          ["light", "dark"].map((theme) => [theme, { source: `captures/${theme}.png`, width: 500, height: 220 }]),
        ),
        mobile: Object.fromEntries(
          ["light", "dark"].map((theme) => [
            theme,
            { source: `captures/${theme}-mobile.png`, width: 320, height: 220 },
          ]),
        ),
      },
      {
        id: "flow",
        title: "Flow",
        caption: [{ kind: "text", text: "A relationship." }],
        alt: "An arrow joins two boxes",
        kind: "diagram",
        required: true,
        source: "diagram.mjs",
      },
    ]
    await writeFile(
      resolve(dir, "diagram.mjs"),
      // biome-ignore lint/suspicious/noTemplateCurlyInString: This is the literal source of a production module fixture.
      'export const renderFigure=({width,height})=>`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="120" height="80" fill="currentColor"/></svg>`',
    )
    await captureTemplateFigures(local, component, p)
    const result = await resolveTemplate(local, component, p)
    assert.deepEqual(result.bundle.diagnostics, [
      "Editorial review required: review prose, examples and figures against current evidence",
    ])
    assert.equal(result.bundle.figures["actual-button"].provenance.assets["mobile/dark"].width, 320)
    const ready = structuredClone(p)
    ready.status = "ready"
    await assert.rejects(() => resolveTemplate(local, component, ready), /Editorial review/)
    // Test-only editorial receipt proves exceptions are included in the review binding.
    ready.review = {
      reviewer: "test fixture",
      reviewedAt: "test",
      content: contentHash(ready),
      evidence: result.bundle.evidence.fingerprint,
      figures: result.figureHash,
    }
    assert.deepEqual((await resolveTemplate(local, component, ready)).bundle.diagnostics, [])
    ready.researchException.reason = "Changed exception requires a new editorial review."
    await assert.rejects(() => resolveTemplate(local, component, ready), /Editorial review/)
    const receipt = resolve(dir, p.figures[0].provenance),
      value = JSON.parse(await readFile(receipt, "utf8"))
    value.evidence = "stale"
    await writeFile(receipt, JSON.stringify(value))
    assert.ok(
      (await resolveTemplate(local, component, p)).bundle.diagnostics.some((d) => d.includes("stale figure evidence")),
    )
  }))

test("generated anchors resolve and resource placement cannot duplicate IDs", async () => {
  for (const id of [
    "basic-heading",
    "preview-basic",
    original.header.figure,
    "button-state-comparison",
    "developer-resources",
    "button-title",
  ]) {
    const page = clone()
    page.header.introduction = [{ kind: "link", href: `#${id}`, content: [{ kind: "text", text: "Jump" }] }]
    await prepareTemplate(ctx, component, page)
  }
  const misplaced = clone()
  misplaced.sections[0].blocks.push({ kind: "reference", reference: "resources" })
  assert.throws(() => inspectStructure(misplaced, component, ctx.validate), /belongs in the related/)
  const duplicate = clone()
  duplicate.sections.at(-1).blocks.push({ kind: "reference", reference: "resources" })
  assert.throws(() => inspectStructure(duplicate, component, ctx.validate), /only once/)
  const gallery = clone()
  gallery.sections[0].aliases.push("preview-basic")
  assert.throws(() => inspectStructure(gallery, component, ctx.validate), /Duplicate rendered ID/)
})

test("removed API features are rejected instead of silently hidden", async () => {
  for (const value of [true, false]) {
    const page = clone()
    page.sections.find((s) => s.role === "api").blocks.find((b) => b.reference === "props").fullContract = value
    await assert.rejects(() => prepareTemplate(ctx, component, page), /protected facts/)
  }
  const page = clone()
  page.header.introduction = [{ kind: "fact", reference: { kind: "prop", name: "href", field: "availability" } }]
  await assert.rejects(() => prepareTemplate(ctx, component, page), /protected facts/)
  const { bundle } = await resolveTemplate(ctx, component)
  assert.deepEqual(
    bundle.contract.props.map((p) => p.name),
    page.props.map((p) => p.name),
  )
  assert.ok(!bundle.diagnostics.some((d) => /API branch|Full contract/.test(d)))
})

test("compact facts preserve conditional requirements and omit differing defaults", () => {
  const prop = {
    name: "value",
    type: "string",
    required: false,
    description: "",
    declaredIn: "Example",
    defaultValue: "old",
    branches: [
      { name: "a", required: true, defaultValue: "a" },
      { name: "b", required: false, defaultValue: "b" },
    ],
  }
  assert.equal(compactProp(prop).requirement, "conditional")
  assert.equal(compactProp(prop).defaultValue, undefined)
  assert.equal("branches" in compactProp(prop), false)
  prop.branches.forEach((p) => {
    p.defaultValue = "same"
  })
  assert.equal(compactProp(prop).defaultValue, "same")
  delete prop.branches[0].defaultValue
  assert.equal(compactProp(prop).defaultValue, "same")
  for (const spelling of ["undefined", "`undefined`"]) {
    prop.branches[1].defaultValue = spelling
    assert.equal(compactProp(prop).defaultValue, undefined)
  }
  prop.branches[1].defaultValue = '"undefined"'
  assert.equal(compactProp(prop).defaultValue, '"undefined"')
})

test("example entry points must render without required application props", async () =>
  fixture(async (local, dir) => {
    const p = clone()
    p.examples[0].source = "template-examples/invalid-entry.tsx"
    for (const source of [
      "export default 42",
      "export default function Example({name}: {name: string}) {return <span>{name}</span>}",
    ]) {
      await writeFile(resolve(dir, "template-examples/invalid-entry.tsx"), source)
      await assert.rejects(
        () => compileTemplateExamples(local, component, p),
        /cannot be used as a JSX component|does not have any construct|Property 'name' is missing/,
      )
    }
  }))

test("token notes are rejected while property explanations remain supported", async () => {
  const page = clone()
  page.tokens[0].note = [{ kind: "text", text: "Not supported" }]
  await assert.rejects(() => prepareTemplate(ctx, component, page), /protected facts/)
  const accepted = clone()
  accepted.props[0].note = [{ kind: "text", text: "Explain a supported property." }]
  await prepareTemplate(ctx, component, accepted)
})

test("valid generated prose facts use the shared compact contract resolver", async () => {
  const page = clone()
  page.header.introduction = [{ kind: "fact", reference: { kind: "prop", name: "children", field: "type" } }]
  const result = await prepareTemplate(ctx, component, page)
  assert.equal(
    result.facts[JSON.stringify(page.header.introduction[0].reference)],
    component.props.find((p) => p.name === "children").type,
  )
})
