#!/usr/bin/env node
/**
 * LQ-70B · B4 — validate each publishable package's REAL tarball.
 *
 * The static `publishable_artifact` checker asserts the manifest shape; this is
 * the dynamic confirmation CI runs (L162): `pnpm pack` each publishable package
 * locally or consume matching CI packs. Extract the tarball, and assert
 *
 *   1. every `exports` target actually exists inside the tarball (no 404-on-
 *      resolve in the published package — L133), and
 *   2. the packed manifest carries no `workspace:` protocol (pnpm must have
 *      rewritten `workspace:*` to a real version, else the install 404s — L19).
 *
 * Exits non-zero with a precise message on any miss. Run AFTER a full build
 * (`turbo run build`) so the prepack rebuild has its workspace deps present.
 */
import { execFileSync } from "node:child_process"
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { validateCatalog } from "../../packages/@liquidify/mcp/dist/catalog.js"
import { checkDocumentationExports } from "../documentation/check-exports.mjs"
import { copyCiPack, packDirectory } from "./ci-packs.mjs"
import { validatePackedTargets } from "./pack-contract.mjs"

const PACKAGES = readdirSync("packages/@liquidify")
  .map((name) => JSON.parse(readFileSync(join("packages/@liquidify", name, "package.json"), "utf8")))
  .filter((pkg) => !pkg.private)
  .map((pkg) => pkg.name)

let failed = 0
const output = process.argv[2]
const metadata = []
let bundled
for (const pkg of PACKAGES) {
  const dir = mkdtempSync(join(tmpdir(), "lqpack-"))
  try {
    // `pnpm pack` is not a recursive command, so `--filter` (which injects
    // --recursive) is rejected — run it from the package directory instead.
    const pkgDir = join("packages/@liquidify", pkg.split("/")[1])
    if (packDirectory) copyCiPack(pkgDir, dir)
    else execFileSync("pnpm", ["pack", "--pack-destination", dir], { cwd: pkgDir, stdio: "inherit" })
    const tgz = readdirSync(dir).find((f) => f.endsWith(".tgz"))
    if (!tgz) {
      console.error(`✗ ${pkg}: no tarball produced`)
      failed = 1
      continue
    }
    execFileSync("tar", ["-xzf", join(dir, tgz), "-C", dir])
    const root = join(dir, "package")
    const packed = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))

    validatePackedTargets(root, packed)
    if (packed.exports?.["./metadata.json"]) {
      metadata.push(JSON.parse(readFileSync(join(root, packed.exports["./metadata.json"]), "utf8")))
    }
    if (pkg === "@liquidify/mcp") bundled = JSON.parse(readFileSync(join(root, "dist/catalog.json"), "utf8"))
    if (pkg === "@liquidify/react") {
      for (const name of ["tokens", "motion", "glass"]) {
        mkdirSync(join(dir, name), { recursive: true })
        cpSync(join("packages/@liquidify", name), join(dir, name), {
          recursive: true,
          filter: (path) => !path.includes("node_modules"),
        })
      }
      // The extracted React package is /package; dependencies are sibling package roots.
      const result = await checkDocumentationExports({ packageRoot: root })
      if (!result.valid) throw new Error(JSON.stringify(result.diagnostics.filter((d) => d.severity === "error")))
    }

    const deps = JSON.stringify({ ...packed.dependencies, ...packed.peerDependencies, ...packed.optionalDependencies })
    if (deps.includes("workspace:")) {
      console.error(`✗ ${pkg}: packed manifest still carries a 'workspace:' dependency — install would 404 (L19)`)
      failed = 1
    }

    // Let the consumer budget job install the exact artifact validated above.
    if (output) {
      mkdirSync(output, { recursive: true })
      copyFileSync(join(dir, tgz), join(output, tgz))
    }
    console.log(`✓ ${pkg} packs cleanly (exports resolve, no workspace: leak)`)
  } catch (e) {
    console.error(`✗ ${pkg}: pack failed — ${e.message}`)
    failed = 1
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

if (!failed) {
  const fingerprints = (catalog) =>
    validateCatalog(catalog)
      .map((item) => item.fingerprint)
      .sort()
  if (JSON.stringify(fingerprints(metadata)) !== JSON.stringify(fingerprints(bundled)))
    throw new Error("Packed MCP catalog differs from the packed runtime metadata")
  console.log("✓ packed MCP catalog matches the runtime packages")
}
process.exit(failed)
