// LQ-401 · A1 — stamp the RSC `"use client"` boundary onto built entry files.
//
// esbuild hoists imports to the top of every bundled ESM output, so a leading
// `"use client"` (from source OR a tsup banner) is pushed below an import and
// dropped ("module level directives cause errors when bundled"). A post-build
// text prepend is the only reliable way to land the directive as the true first
// line of the entry a consumer's Server Component imports — which is what the
// Next.js App Router / RSC graph checks (ADR-0013/D5).
//
// Run from a package dir (cwd = packages/@liquidify/<pkg>) for client packages
// only (react, glass). esbuild chunk files are skipped: the entry re-export
// carries the boundary at the import site.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { basename, join } from "node:path"

const dist = join(process.cwd(), "dist")
const DIRECTIVE = '"use client";'
// Optional entry names let mixed packages retain a server-safe core entry.
const selectedEntries = new Set(process.argv.slice(2))

function walk(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walk(p))
    else out.push(p)
  }
  return out
}

let stamped = 0
for (const file of walk(dist)) {
  if (file.includes("/highlighting/")) continue
  const name = basename(file)
  if (selectedEntries.size && !selectedEntries.has(name)) continue
  if (!name.endsWith(".js") || name.startsWith("chunk-")) continue
  const js = readFileSync(file, "utf8")
  if (js.startsWith(DIRECTIVE)) continue
  writeFileSync(file, `${DIRECTIVE}\n${js}`)
  stamped += 1
}
console.log(`add-use-client: stamped ${stamped} entry file(s) in ${dist}`)
