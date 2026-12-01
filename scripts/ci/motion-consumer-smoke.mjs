// Validate the actual motion tarball outside the workspace dependency graph.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const source = join(repo, "packages/@liquidify/motion")
const scratch = mkdtempSync(join(tmpdir(), "liquidify-motion-consumer-"))
try {
  execFileSync("pnpm", ["pack", "--pack-destination", scratch], { cwd: source, stdio: "pipe" })
  const tarball = readdirSync(scratch).find((name) => name.endsWith(".tgz"))
  assert.ok(tarball, "motion tarball was not created")
  const installed = join(scratch, "node_modules/@liquidify/motion")
  mkdirSync(installed, { recursive: true })
  execFileSync("tar", ["-xzf", join(scratch, tarball), "--strip-components=1", "-C", installed])
  const manifest = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"))
  assert.deepEqual(manifest.dependencies ?? {}, {}, "motion must not depend on glass, components, or tokens")
  const checkTargets = (value) => {
    if (typeof value === "string") assert.ok(existsSync(join(installed, value)), `Missing export: ${value}`)
    else for (const target of Object.values(value)) checkTargets(target)
  }
  checkTargets(manifest.exports)
  assert.ok(!readFileSync(join(installed, "dist/index.js"), "utf8").startsWith('"use client"'))
  assert.ok(!readFileSync(join(installed, "dist/react.js"), "utf8").startsWith('"use client"'))
  assert.ok(readFileSync(join(installed, "dist/GlassEffectContainer.js"), "utf8").startsWith('"use client"'))
  // No React or other Liquidify package is installed at this point.
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import assert from "node:assert/strict"
    import { getSharedScheduler, stepSpring } from "@liquidify/motion"
    assert.equal(typeof stepSpring, "function")
    assert.equal(getSharedScheduler(), getSharedScheduler())
  `,
    ],
    { cwd: scratch, stdio: "inherit" },
  )
  // Only the React runtime is available to the optional React entry.
  for (const name of ["react", "react-dom"]) {
    symlinkSync(realpathSync(join(source, "node_modules", name)), join(scratch, "node_modules", name), "dir")
  }
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import assert from "node:assert/strict"
    import { createElement as h } from "react"
    import { renderToString } from "react-dom/server"
    import { GlassEffectContainer, GlassMorphBoundary, useGlassMorphSurface } from "@liquidify/motion/react"
    function Action() {
      const ref = useGlassMorphSurface()
      return h("button", { ref, type: "button" }, h(GlassMorphBoundary, null, "Independent action"))
    }
    const html = renderToString(h(GlassEffectContainer, null, h(GlassEffectContainer.Item, { morphId: "one" }, h(Action))))
    assert.ok(html.includes("Independent action"))
    assert.ok(html.includes('data-morph-material="regular"'))
    assert.ok(html.includes("<clipPath"))
    assert.ok(import.meta.resolve("@liquidify/motion/morph.css").endsWith("/dist/morph.css"))
  `,
    ],
    { cwd: scratch, stdio: "inherit" },
  )
  console.log(
    "Motion tarball: core without React, standalone React rendering, CSS exports, and client boundaries pass.",
  )
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
