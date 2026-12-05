import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { gzipSync } from "node:zlib"
import { build } from "esbuild"
import ts from "typescript-classic"

const library = fileURLToPath(new URL("../../", import.meta.url))
const reactRoot = resolve(library, "packages/@liquidify/react")
const require = createRequire(resolve(reactRoot, "package.json"))
const { createElement } = require("react")
const { renderToStaticMarkup } = require("react-dom/server")
const [previousPackage, currentPackage, site, output] = process.argv.slice(2, 6).map((path) => resolve(path))
const revisedNames = new Set(process.argv[6]?.split(",") ?? [])
assert(
  output,
  "Usage: node scripts/icons/review.mjs BASELINE_TGZ CURRENT_TGZ LIQUIDIFY_PAGE OUTPUT_DIR [canonical-name,canonical-name]",
)

const table = async (path) =>
  (await readFile(path, "utf8"))
    .trimEnd()
    .split("\n")
    .map((line) => line.split("\t"))

const [, ...mapping] = await table(resolve(library, "docs/icons/catalog.tsv"))
const rows = mapping.map(([category, concept, name, reference, direction]) => ({
  category,
  concept,
  name,
  reference,
  direction,
}))
assert.equal(rows.length, 207)
for (const name of revisedNames)
  assert(
    rows.some((row) => row.name === name),
    `No concept for ${name}`,
  )
for (const field of ["name", "concept", "reference"])
  assert.equal(new Set(rows.map((row) => row[field])).size, rows.length)

const scratch = await mkdtemp(join(tmpdir(), "liquidify-icon-review-"))
async function unpack(label, tarball) {
  const location = join(scratch, label)
  await mkdir(location)
  execFileSync("tar", ["-xzf", tarball, "-C", location])
  const root = join(location, "package")
  await symlink(resolve(reactRoot, "node_modules"), join(root, "node_modules"), "dir")
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"))
  return { root, manifest }
}

const entryFile = ({ root, manifest }, subpath) =>
  resolve(root, manifest.exports[subpath].import ?? manifest.exports[subpath].default)
const load = (pkg, subpath) => import(pathToFileURL(entryFile(pkg, subpath)).href)

async function bundleProbe(pkg, subpath, component) {
  const props =
    component === "Icon"
      ? "{ name }"
      : component === "CodeBlock"
        ? '{ source: "const probe = 1", filename: "probe.js", showCopyButton: false }'
        : '{ "aria-label": "Probe" }'
  const result = await build({
    stdin: {
      contents: `import { ${component} } from ${JSON.stringify(entryFile(pkg, subpath))}; import { jsx } from "react/jsx-runtime"; globalThis.mountProbe = name => jsx(${component}, ${props});`,
      resolveDir: pkg.root,
    },
    platform: "browser",
    format: "esm",
    target: ["chrome123", "safari17.5", "firefox121"],
    external: ["react", "react-dom", "scheduler"],
    define: { "process.env.NODE_ENV": '"production"' },
    bundle: true,
    minify: true,
    metafile: true,
    write: false,
    outdir: join(scratch, "probe"),
  })
  const js = result.outputFiles.find((file) => file.path.endsWith(".js"))
  const info = Object.entries(result.metafile.outputs).find(([path]) => path.endsWith(".js"))[1]
  const includesRegistry = Object.entries(info.inputs).some(
    ([path, input]) => /\/dist\/icon(?:-catalog|-reviewed)?\.js$/.test(path) && input.bytesInOutput > 0,
  )
  if (component !== "CodeBlock") {
    assert.equal(includesRegistry, component === "Icon", `${subpath} ${component} registry inclusion`)
  }
  return { bytes: js.contents.length, gzip: gzipSync(js.contents, { level: 9 }).length, includesRegistry }
}

const reviewDirectories = {
  library: ["packages/@liquidify/react/src", "docs/components", "apps/playground/src"],
  website: ["app", "components", "lib", "content/docs", "content/component-pages"],
}

function literalValues(node) {
  if (!node) return []
  if (ts.isStringLiteralLike(node)) return [node.text]
  if (ts.isJsxExpression(node) || ts.isParenthesizedExpression(node) || ts.isAsExpression(node))
    return literalValues(node.expression)
  if (ts.isConditionalExpression(node)) return [...literalValues(node.whenTrue), ...literalValues(node.whenFalse)]
  return []
}

function iconUsages(text, path) {
  const results = []
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const iconTags = new Set(["Icon"])
  const namespaceImports = new Set()
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteralLike(statement.moduleSpecifier)) continue
    const from = statement.moduleSpecifier.text
    if (!/(^@liquidify\/react(?:\/icon)?$|(?:^|\/)icon$)/.test(from)) continue
    const bindings = statement.importClause?.namedBindings
    if (bindings && ts.isNamedImports(bindings)) {
      for (const specifier of bindings.elements) {
        if ((specifier.propertyName ?? specifier.name).text === "Icon") iconTags.add(specifier.name.text)
      }
    }
    if (bindings && ts.isNamespaceImport(bindings)) namespaceImports.add(bindings.name.text)
  }
  const visit = (node) => {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const tag = node.tagName.getText(source)
      if (iconTags.has(tag) || [...namespaceImports].some((alias) => tag === `${alias}.Icon`)) {
        const props = node.attributes.properties.filter(ts.isJsxAttribute)
        const value = props.find((prop) => prop.name.getText(source) === "name")?.initializer
        const custom = props.some((prop) => prop.name.getText(source) === "glyph")
        const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1
        const names = literalValues(value)
        for (const name of names.length ? names : [value?.getText(source) ?? "(no literal name)"]) {
          results.push({ line, name, kind: custom ? "custom glyph" : names.length ? "registered" : "dynamic selector" })
        }
      }
    }
    node.forEachChild(visit)
  }
  visit(source)
  for (const match of text.matchAll(/<Icon\s+name\s*=\s*["']([^"']+)["']\s*\/>/g)) {
    const [, name] = match
    if (name === "…" || name === "...") continue
    const line = text.slice(0, match.index).split("\n").length
    if (!results.some((row) => row.line === line && row.name === name)) results.push({ line, name, kind: "registered" })
  }
  return results
}

async function inventoryUses(repo, surface) {
  const files = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...reviewDirectories[surface]],
    { cwd: repo },
  ).toString()
  const records = []
  for (const path of new Set(files.split("\0").filter((name) => /\.(?:[cm]?[jt]sx?|mdx?)$/.test(name)))) {
    if (/\.(?:test|e2e\.spec)\.[cm]?[jt]sx?$/.test(path)) continue
    const text = await readFile(join(repo, path), "utf8").catch((error) => {
      if (error.code === "ENOENT") return undefined
      throw error
    })
    if (!text?.includes("Icon")) continue
    for (const row of iconUsages(text, path)) {
      const locale = /\.(es|fr)\.mdx$/.exec(path)?.[1] ?? (path.endsWith(".mdx") ? "en" : "—")
      records.push({ surface, path, locale, ...row })
    }
  }
  return records.sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line)
}

const escapeHtml = (value) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  )

function contactSheet(groups, focused = false) {
  const count = groups.reduce((total, [, icons]) => total + icons.length, 0)
  const menu = groups.map(([name], index) => `<a href="#group-${index}">${escapeHtml(name)}</a>`).join("")
  const groupsHtml = groups
    .map(
      ([name, icons], index) =>
        `<section id="group-${index}"><h2>${escapeHtml(name)} <small>${icons.length}</small></h2><ul>${icons.map(({ concept, name, mini, regular, beforeMini, beforeRegular }) => `<li><strong>${escapeHtml(concept)}</strong><code>${escapeHtml(name)}</code>${beforeMini ? `<div class="comparison"><div><small>Before</small><div class="glyphs">${beforeMini}${beforeRegular}</div></div><div><small>After</small><div class="glyphs">${mini}${regular}</div></div></div>` : `<div class="glyphs">${mini}${regular}</div>`}</li>`).join("")}</ul></section>`,
    )
    .join("")
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${focused ? "Liquidify icon review" : "Liquidify icon catalog"}</title>
<style>
:root{color-scheme:light dark;font:15px/1.5 system-ui,sans-serif;--page:#f5f4ef;--paper:#fffdfa;--ink:#262724;--muted:#595d55;--line:#d7d9d0}
@media(prefers-color-scheme:dark){:root{--page:#161917;--paper:#222623;--ink:#f2f2e8;--muted:#b4bcb2;--line:#3c453f}}
body{margin:0;background:var(--page);color:var(--ink)}main{max-width:88rem;margin:auto;padding:clamp(1rem,5vw,4rem)}
h1,h2{line-height:1.12;letter-spacing:-.025em}h1{font-size:clamp(2.4rem,6vw,4.75rem);margin:.4em 0 .2em}
h2{margin:2.1em 0 .7em;font-size:1.65rem}small,p,code{color:var(--muted)}small{font-size:.65em;margin-left:.35em}
nav{display:flex;flex-wrap:wrap;gap:.5rem;margin:2rem 0}a{color:inherit;border:1px solid var(--line);border-radius:999px;padding:.35em .85em;text-decoration:none}a:hover{text-decoration:underline}
ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));gap:1px;background:var(--line);padding:1px;list-style:none;border-radius:10px;overflow:hidden}
body[data-focused] ul{grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))}.comparison{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-top:.45rem}.comparison small{margin:0;font-size:.78rem}.comparison>div+div{border-inline-start:1px solid var(--line);padding-inline-start:1rem}
li{background:var(--paper);padding:.8rem .9rem;min-height:5.3rem;display:grid;align-content:start;gap:.2rem}code,strong{overflow-wrap:anywhere}code{font-size:.79rem}
.glyphs{display:flex;align-items:center;gap:.7rem;height:1.75rem;margin-bottom:.2rem}.lq-icon[data-size=mini]{width:12px;height:12px}.lq-icon[data-size=regular]{width:20px;height:20px}.lq-icon-glyph{fill:currentColor}.lq-icon-wave{fill:none;stroke:currentColor}
</style></head><body${focused ? " data-focused" : ""}><main><header><h1>${focused ? "Liquidify icon review" : "Liquidify icon catalog"}</h1><p>${focused ? `${count} revised concepts at 12 and 20 px, from the two packed React builds.` : `${rows.length} interface concepts. Each pair shows mini and regular glyphs from the packed React package.`}</p></header><nav aria-label="Icon categories">${menu}</nav>${groupsHtml}</main></body></html>`
}

try {
  const baseline = await unpack("baseline", previousPackage)
  const candidate = await unpack("candidate", currentPackage)
  const {
    Icon: BaselineIcon,
    ICON_NAMES: baselineNames,
    ICON_CANONICAL_NAMES: baselineCanonicalNames,
  } = await load(baseline, "./icon")
  const { Icon, ICON_NAMES, ICON_CANONICAL_NAMES } = await load(candidate, "./icon")
  const rootImport = await load(candidate, ".")
  assert.equal(rootImport.Icon, Icon)
  assert.equal(rootImport.ICON_NAMES, ICON_NAMES)
  assert.equal(rootImport.ICON_CANONICAL_NAMES, ICON_CANONICAL_NAMES)
  assert.equal(ICON_NAMES, ICON_CANONICAL_NAMES)
  const canonicalNames = new Set(ICON_NAMES)
  assert.equal(ICON_NAMES.length, 256)
  assert.equal(canonicalNames.size, ICON_NAMES.length)
  const previousCanonicalNames = new Set(baselineCanonicalNames)
  for (const name of previousCanonicalNames) assert(canonicalNames.has(name), `Removed canonical name: ${name}`)
  const addedNames = new Set(ICON_NAMES.filter((name) => !previousCanonicalNames.has(name)))
  for (const name of revisedNames) assert(previousCanonicalNames.has(name), `No baseline artwork for revision: ${name}`)
  for (const { name, direction } of rows) {
    assert(canonicalNames.has(name), `Noncanonical mapped icon: ${name}`)
    if (direction === "logical") assert(canonicalNames.has(`${name}-rtl`), `Missing RTL artwork: ${name}`)
  }
  const [, ...proven] = await table(join(candidate.root, "dist/icon-provenance.tsv"))
  assert.deepEqual(proven.map(([name]) => name).sort(), [...ICON_NAMES].sort())
  await stat(join(candidate.root, "LICENSE"))
  const render = (name, attrs = {}) => renderToStaticMarkup(createElement(Icon, { name, ...attrs }))
  const art = (markup) => markup.slice(markup.indexOf(">") + 1, markup.lastIndexOf("</svg>"))
  const renderBefore = (name, attrs = {}) => renderToStaticMarkup(createElement(BaselineIcon, { name, ...attrs }))
  assert.notEqual(art(render("square-grid-2x2")), art(render("square-grid-2x2-outline")))
  assert.equal(new Set(rows.map(({ name }) => art(render(name)))).size, rows.length)
  const fallback = art(render("lq-review-unregistered"))
  for (const bad of ["constructor", "__proto__", "toString"]) assert.equal(art(render(bad)), fallback)
  const retiredNames = new Set(baselineNames.filter((name) => !canonicalNames.has(name)))
  for (const name of retiredNames) {
    assert.notEqual(art(renderBefore(name)), fallback, `Baseline did not render a retired name: ${name}`)
    assert.equal(art(render(name)), fallback, `Retired name still renders a glyph: ${name}`)
  }
  for (const name of ICON_NAMES) {
    assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    const svg = render(name)
    assert(svg.includes(`data-icon="${name}"`))
    const markup = art(svg)
    assert.notEqual(markup, fallback, `Registered name rendered fallback: ${name}`)
    assert.match(markup, /<(?:path|rect|circle|ellipse|polygon|line|polyline)\b/)
    if (addedNames.has(name)) continue
    const before = art(renderBefore(name))
    if (revisedNames.has(name)) assert.notEqual(markup, before, `Requested glyph did not change: ${name}`)
    else assert.equal(markup, before, `Unexpected artwork change: ${name}`)
  }

  const usage = [...(await inventoryUses(library, "library")), ...(await inventoryUses(site, "website"))]
  const catalogMap = (await readFile(join(site, "lib/catalog/icons.ts"), "utf8")).split("} as const")[0]
  for (const [, name] of catalogMap.matchAll(/:\s*"([^"]+)"/g)) {
    usage.push({
      surface: "website",
      path: "lib/catalog/icons.ts",
      locale: "—",
      line: 0,
      name,
      kind: "registered map value",
    })
  }
  await mkdir(output, { recursive: true })
  const tsv = (value) => String(value).replace(/[\r\n\t]+/g, " ")
  const inventory = [
    "surface\tpath\tline\tlocale\tkind\tname",
    ...usage.map((row) => [row.surface, row.path, row.line, row.locale, row.kind, row.name].map(tsv).join("\t")),
  ]
  await writeFile(join(output, "usage.tsv"), `${inventory.join("\n")}\n`)
  for (const row of usage.filter(({ kind }) => kind.startsWith("registered"))) {
    assert(canonicalNames.has(row.name), `Noncanonical shipped name at ${row.path}:${row.line}: ${row.name}`)
  }

  for (const row of usage.filter(({ kind }) => kind === "custom glyph")) {
    assert(
      !canonicalNames.has(row.name) && !retiredNames.has(row.name),
      `Custom glyph identifier conflicts with a registered name at ${row.path}:${row.line}: ${row.name}`,
    )
  }

  const seen = new Set(rows.map(({ name }) => name))
  const galleryRows = [
    ...rows,
    ...ICON_CANONICAL_NAMES.filter((name) => !seen.has(name)).map((name) => ({
      category: "Variants and retained names",
      concept: name,
      name,
    })),
  ].map((row) => ({ ...row, mini: render(row.name, { size: "mini" }), regular: render(row.name, { size: "regular" }) }))
  await writeFile(
    join(output, "contact-sheet.html"),
    contactSheet(Object.entries(Object.groupBy(galleryRows, (row) => row.category))),
  )
  if (revisedNames.size > 0) {
    const focusedRows = galleryRows
      .filter((row) => revisedNames.has(row.name))
      .map((row) => ({
        ...row,
        beforeMini: renderBefore(row.name, { size: "mini" }),
        beforeRegular: renderBefore(row.name, { size: "regular" }),
      }))
    await writeFile(
      join(output, "focused-review.html"),
      contactSheet(Object.entries(Object.groupBy(focusedRows, (row) => row.category)), true),
    )
  }
  const nativeSvg = (name, size) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">${art(render(name)).replaceAll('class="lq-icon-wave"', 'fill="none" stroke="black"').replaceAll('class="lq-icon-glyph"', 'fill="black"').replaceAll("currentColor", "black")}</svg>`
  const [, ...notes] = await table(join(library, "docs/icons/review-notes.tsv"))
  const notesByName = new Map(notes)
  for (const name of notesByName.keys()) assert(seen.has(name), `Review note has no concept: ${name}`)
  await writeFile(
    join(output, "pairings.json"),
    JSON.stringify(
      rows.map((row) => ({
        ...row,
        mini: nativeSvg(row.name, 12),
        regular: nativeSvg(row.name, 20),
        added: addedNames.has(row.name),
        revised: revisedNames.has(row.name),
        note:
          notesByName.get(row.name) ??
          (row.direction === "logical" ? "Liquidify selects a named RTL variant using local direction." : ""),
      })),
      null,
      2,
    ),
  )
  await writeFile(join(output, "icon-provenance.tsv"), await readFile(join(candidate.root, "dist/icon-provenance.tsv")))

  const probes = { before: {}, after: {} }
  for (const [label, pkg] of [
    ["before", baseline],
    ["after", candidate],
  ]) {
    for (const [name, subpath, component] of [
      ["rootIcon", ".", "Icon"],
      ["subpathIcon", "./icon", "Icon"],
      ["rootButton", ".", "Button"],
      ["subpathCodeBlock", "./code-block", "CodeBlock"],
    ]) {
      probes[label][name] = await bundleProbe(pkg, subpath, component)
    }
  }
  assert.equal(probes.after.subpathCodeBlock.includesRegistry, false)
  const sha = async (path) =>
    createHash("sha256")
      .update(await readFile(path))
      .digest("hex")
  const evidence = {
    concepts: rows.length,
    registered: ICON_NAMES.length,
    canonical: canonicalNames.size,
    retiredNames: [...retiredNames].sort(),
    addedNames: [...addedNames].sort(),
    revisedNames: [...revisedNames].sort(),
    usageRecords: usage.length,
    dynamicSelectors: usage.filter(({ kind }) => kind === "dynamic selector").length,
    libraryBase: execFileSync("git", ["rev-parse", "HEAD"], { cwd: library, encoding: "utf8" }).trim(),
    websiteBase: execFileSync("git", ["rev-parse", "HEAD"], { cwd: site, encoding: "utf8" }).trim(),
    artifacts: {
      baseline: { file: basename(previousPackage), sha256: await sha(previousPackage) },
      candidate: { file: basename(currentPackage), sha256: await sha(currentPackage) },
      mappingSha256: await sha(join(library, "docs/icons/catalog.tsv")),
    },
    probes,
  }
  await writeFile(join(output, "packed-evidence.json"), `${JSON.stringify(evidence, null, 2)}\n`)
  console.log(JSON.stringify(evidence, null, 2))
} finally {
  await rm(scratch, { recursive: true, force: true })
}
