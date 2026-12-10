import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync, lstatSync, readdirSync, renameSync } from "node:fs"
import { join } from "node:path"
import { json, save } from "./metrics.mjs"

function bytes(dir) {
  let total = 0
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const stat = lstatSync(path)
    if (stat.isFile()) total += stat.size
    else if (stat.isDirectory()) total += bytes(path)
  }
  return total
}

const lock = json("package-lock.json").packages
const runtime = Object.fromEntries(
  Object.entries(lock)
    .filter(([path]) => path && existsSync(path))
    .map(([path, pkg]) => [path, pkg.version]),
)
assert.ok(!Object.keys(runtime).some((name) => /\/shiki$|\/@shikijs\//.test(name)))
// Resolve npm's physical placement at each ancestor, including nested packages.
function closure(root) {
  const seen = new Set()
  function visit(path) {
    if (seen.has(path)) return
    seen.add(path)
    const pkg = lock[path]
    for (const name of Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies, ...pkg.optionalDependencies })) {
      const parts = path.split("/node_modules/")
      const candidates = [...parts.keys()]
        .reverse()
        .map((index) => `${parts.slice(0, index + 1).join("/node_modules/")}/node_modules/${name}`)
      const target = [...candidates, `node_modules/${name}`].find((candidate) => runtime[candidate])
      if (target) visit(target)
    }
  }
  visit(root)
  const sizes = [...seen].map(
    (path) => bytes(path) - (existsSync(`${path}/node_modules`) ? bytes(`${path}/node_modules`) : 0),
  )
  return { packages: seen.size, bytes: sizes.reduce((sum, value) => sum + value, 0) }
}
const closures = Object.fromEntries(
  ["tokens", "motion", "glass", "react"].map((name) => [name, closure(`node_modules/@liquidify/${name}`)]),
)
const target = "node_modules/style-dictionary"
const installed = existsSync(target)
if (installed) renameSync(target, `${target}-disabled`)
try {
  // Use a fresh real Node resolver and the installed package's exports only.
  execFileSync(process.execPath, [
    "--input-type=module",
    "-e",
    `
    import assert from "node:assert/strict"
    import { readFileSync } from "node:fs"
    import { ptToRem } from "@liquidify/tokens"
    import { liquidifyPreset } from "@liquidify/tokens/tailwind-preset"
    assert.throws(() => import.meta.resolve("style-dictionary"))
    assert.equal(ptToRem("16pt"), "1rem")
    assert.ok(liquidifyPreset.theme)
    for (const name of ["variables.css", "system-color-classes.css", "tokens.json", "metadata.json"]) {
      assert.ok(readFileSync(new URL(import.meta.resolve("@liquidify/tokens/" + name))).length)
    }
  `,
  ])
} finally {
  if (installed) renameSync(`${target}-disabled`, target)
}
save("footprint.json", {
  packages: runtime,
  packageCount: Object.keys(runtime).length,
  // Apparent bytes in regular files, including npm's hidden install lock. Excludes symlinks and directories.
  nodeModulesBytes: bytes("node_modules"),
  styleDictionaryInstalled: installed,
  closuresIncludingInstalledPeers: closures,
  tokensVerifiedWithStyleDictionaryAbsent: true,
})
