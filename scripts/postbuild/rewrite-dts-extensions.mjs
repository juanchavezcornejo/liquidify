// LQ-747 · TS7 build migration — add explicit `.js` extensions to relative
// specifiers in emitted `.d.ts` files so they resolve under `node16`/`NodeNext`.
//
// main's TS7-native switch moved declaration emit from tsup's rollup-plugin-dts
// (which bundled everything into one extensionless index.d.ts) to raw `tsc`,
// which emits per-file declarations whose relative imports are extensionless
// (`from "./Backdrop"`). node16 module resolution requires an explicit
// extension, so attw flags every such import as an InternalResolutionError.
// This pass rewrites `./Backdrop` → `./Backdrop.js` (a file) and `./layers`
// → `./layers/index.js` (a directory barrel); node16 then resolves the `.js`
// specifier to the sibling `.d.ts`. Types-only — the bundled runtime `index.js`
// never imports these paths.
//
// Run from a package dir (cwd = packages/@liquidify/<pkg>) after `tsc`.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"

const dist = join(process.cwd(), "dist")

function walk(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walk(p))
    else out.push(p)
  }
  return out
}

// Resolve a relative specifier (from a file) to the extension node16 needs.
// Returns null when it already has an extension or cannot be resolved.
function extensionFor(fromFile, spec) {
  if (![".", ".."].includes(spec) && !spec.startsWith("./") && !spec.startsWith("../")) return null
  if (/\.(js|mjs|cjs|json|css)$/.test(spec)) return null
  const base = resolve(dirname(fromFile), spec)
  if (existsSync(`${base}.d.ts`)) return `${spec}.js`
  if (existsSync(join(base, "index.d.ts"))) return `${spec}/index.js`
  return null
}

// `from "..."` / `export ... from "..."` / `import("...")` specifiers.
const SPEC_RE = /(from\s*|import\()\s*(["'])(\.\.?(?:\/[^"']*)?)\2/g

// Bare side-effect asset imports (`import "./styles.css";`) that raw `tsc`
// preserves in declaration output. They carry no type information and point at
// untyped, dist-external stylesheets, so node16 flags them as unresolvable —
// the old dts bundler stripped them. Drop the whole statement.
const SIDE_EFFECT_ASSET_RE = /^[ \t]*import\s*(["'])\.\.?\/[^"']*\.(?:css|scss|sass|less)\1\s*;?[ \t]*\r?\n/gm

let touched = 0
for (const file of walk(dist)) {
  if (!file.endsWith(".d.ts")) continue
  const src = readFileSync(file, "utf8")
  let changed = false
  let out = src.replace(SIDE_EFFECT_ASSET_RE, () => {
    changed = true
    return ""
  })
  out = out.replace(SPEC_RE, (match, head, quote, spec) => {
    const rewritten = extensionFor(file, spec)
    if (!rewritten) return match
    changed = true
    return `${head}${quote}${rewritten}${quote}`
  })
  if (changed) {
    writeFileSync(file, out)
    touched += 1
  }
}
console.log(`rewrite-dts-extensions: rewrote ${touched} declaration file(s) in ${dist}`)
