#!/usr/bin/env node
/**
 * LQ-70B · B4 — validate each publishable package's REAL tarball.
 *
 * The static `publishable_artifact` checker asserts the manifest shape; this is
 * the dynamic confirmation CI runs (L162): `pnpm pack` each publishable package
 * (triggering its `prepack` build), extract the tarball, and assert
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
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const PACKAGES = ["@liquidify/react", "@liquidify/glass", "@liquidify/tokens", "@liquidify/motion"]

function exportTargets(exports) {
  const out = []
  const walk = (n) => {
    if (typeof n === "string") out.push(n)
    else if (n && typeof n === "object") for (const v of Object.values(n)) walk(v)
  }
  walk(exports)
  return out
}

let failed = 0
for (const pkg of PACKAGES) {
  const dir = mkdtempSync(join(tmpdir(), "lqpack-"))
  try {
    // `pnpm pack` is not a recursive command, so `--filter` (which injects
    // --recursive) is rejected — run it from the package directory instead.
    const pkgDir = join("packages/@liquidify", pkg.split("/")[1])
    execFileSync("pnpm", ["pack", "--pack-destination", dir], { cwd: pkgDir, stdio: "inherit" })
    const tgz = readdirSync(dir).find((f) => f.endsWith(".tgz"))
    if (!tgz) {
      console.error(`✗ ${pkg}: no tarball produced`)
      failed = 1
      continue
    }
    execFileSync("tar", ["-xzf", join(dir, tgz), "-C", dir])
    const root = join(dir, "package")
    const packed = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))

    for (const target of exportTargets(packed.exports ?? {})) {
      const rel = target.replace(/^\.\//, "")
      if (!existsSync(join(root, rel))) {
        console.error(`✗ ${pkg}: exports target '${target}' is absent from the packed tarball (L133)`)
        failed = 1
      }
    }

    const deps = JSON.stringify({ ...packed.dependencies, ...packed.peerDependencies, ...packed.optionalDependencies })
    if (deps.includes("workspace:")) {
      console.error(`✗ ${pkg}: packed manifest still carries a 'workspace:' dependency — install would 404 (L19)`)
      failed = 1
    }

    if (!failed) console.log(`✓ ${pkg} packs cleanly (exports resolve, no workspace: leak)`)
  } catch (e) {
    console.error(`✗ ${pkg}: pack failed — ${e.message}`)
    failed = 1
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

process.exit(failed)
