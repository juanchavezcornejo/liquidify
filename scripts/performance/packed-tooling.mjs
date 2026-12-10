import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { globSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { queryCatalog } from "@liquidify/mcp/catalog"
import { loadCatalog } from "@liquidify/mcp/server"
import { checkDocumentationExports } from "@liquidify/react/documentation/check-exports"
import { highlightCode } from "@liquidify/react/highlighting/shiki"
import { build } from "vite"
import { manifest, metrics, save } from "./metrics.mjs"

const entries = {}
for (const name of ["tokens", "motion", "glass", "react", "mcp"]) {
  const base = `node_modules/@liquidify/${name}`
  const pkg = manifest(name)
  for (const [key, target] of Object.entries(pkg.exports)) {
    const condition = typeof target === "string" ? target : (target.import ?? target.default)
    const files = globSync(condition, { cwd: base })
    assert.ok(files.length, key)
    entries[`${name}/${key}`] = {}
    for (const file of files) {
      const data = readFileSync(join(base, file))
      if (file.endsWith(".json")) JSON.parse(data)
      entries[`${name}/${key}`][file] = metrics(data)
    }
  }
}
const catalog = await loadCatalog({ project: process.cwd() })
assert.equal(catalog.length, 4)
assert.ok(queryCatalog(catalog, "get_component", { slug: "button" }))
execFileSync("node_modules/.bin/liquidify-mcp", ["--help"])
const docs = await checkDocumentationExports({ packageRoot: join(process.cwd(), "node_modules/@liquidify/react") })
assert.ok(docs.valid, JSON.stringify(docs.diagnostics.filter((d) => d.severity === "error").slice(0, 3)))
assert.ok(docs.pages.length > 40)
assert.ok(highlightCode("const answer = 42", "ts").some((token) => token.kind))
writeFileSync(
  "probe.js",
  'import { highlightCode } from "@liquidify/react/highlighting/shiki"; globalThis.probe = highlightCode',
)
const { output } = await build({
  configFile: false,
  logLevel: "error",
  build: { target: "es2022", write: false, rollupOptions: { input: "probe.js" } },
})
const chunks = output.filter((item) => item.type === "chunk")
assert.ok(chunks.some((chunk) => Object.keys(chunk.modules).some((id) => id.includes("/@shikijs/"))))
save("exports.json", {
  entries,
  docsPages: docs.pages.length,
  catalogPackages: catalog.length,
  shiki: chunks.map((chunk) => ({
    file: chunk.fileName,
    ...metrics(chunk.code),
  })),
})

execFileSync(process.execPath, ["next-probe.mjs", "--shiki"], { stdio: "inherit" })
