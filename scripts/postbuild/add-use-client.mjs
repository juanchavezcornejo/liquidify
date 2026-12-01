// LQ-401 · A1 — stamp the RSC `"use client"` boundary onto built entry files.
//
// esbuild hoists imports to the top of every bundled ESM output, so a leading
// `"use client"` (from source OR a tsup banner) is pushed below an import and
// dropped ("module level directives cause errors when bundled"). A post-build
// text prepend is the only reliable way to land the directive as the true first
// line of the entry a consumer's Server Component imports — which is what the
// Next.js App Router / RSC graph checks (ADR-0013/D5).
//
// Only explicitly classified entries may be stamped. React and motion preserve
// their source module boundaries and never call this script. Glass classifies
// its single bundled entry as a client surface.
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const dist = join(process.cwd(), "dist")
const DIRECTIVE = '"use client";'
const selectedEntries = new Set(process.argv.slice(2))
if (!selectedEntries.size) throw new Error("Explicit client entry names are required")

let stamped = 0
for (const name of selectedEntries) {
  if (!/^[a-z0-9-]+\.js$/.test(name)) throw new Error(`Invalid client entry: ${name}`)
  const file = join(dist, name)
  const js = readFileSync(file, "utf8")
  if (js.startsWith(DIRECTIVE)) continue
  writeFileSync(file, `${DIRECTIVE}\n${js}`)
  stamped += 1
}
console.log(`add-use-client: stamped ${stamped} entry file(s) in ${dist}`)
