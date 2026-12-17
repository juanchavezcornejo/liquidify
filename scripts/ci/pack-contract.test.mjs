import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { validatePackedTargets } from "./pack-contract.mjs"

test("packed export and executable checks fail closed", () => {
  const root = mkdtempSync(join(tmpdir(), "liquidify-pack-negative-"))
  try {
    const manifest = { exports: { "./server": "./server.js" }, bin: { "liquidify-mcp": "./cli.js" } }
    assert.throws(() => validatePackedTargets(root, manifest), /ENOENT/)
    writeFileSync(join(root, "server.js"), "export {}")
    assert.throws(() => validatePackedTargets(root, manifest), /ENOENT/)
    writeFileSync(join(root, "cli.js"), "#!/usr/bin/env node\n")
    chmodSync(join(root, "cli.js"), 0o644)
    assert.throws(() => validatePackedTargets(root, manifest), /executable permission/)
    chmodSync(join(root, "cli.js"), 0o755)
    validatePackedTargets(root, manifest)
    writeFileSync(join(root, "cli.js"), "console.log('missing shebang')")
    assert.throws(() => validatePackedTargets(root, manifest), /shebang/)
    assert.throws(() => validatePackedTargets(root, { exports: "../escape.js" }), /escapes/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("documentation wildcard exports resolve real files and reject empty patterns", () => {
  const root = mkdtempSync(join(tmpdir(), "liquidify-pack-wildcard-"))
  try {
    writeFileSync(join(root, "button.json"), "{}")
    validatePackedTargets(root, { exports: { "./*.json": "./*.json" } })
    assert.throws(() => validatePackedTargets(root, { exports: { "./missing/*": "./missing/*.json" } }), /no targets/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("public package descriptions reject internal ADR references", () => {
  for (const reference of ["ADR-0003", "ADR-0011", "adr_0011", "ADR 0003"]) {
    assert.throws(
      () =>
        validatePackedTargets(".", {
          name: "@liquidify/example",
          description: `Design tokens (${reference})`,
        }),
      /remove internal ADR references/,
    )
  }
  validatePackedTargets(".", {
    name: "@liquidify/tokens",
    description:
      "Liquidify design tokens for consistent spacing, typography, and corner radii across CSS and Tailwind CSS.",
  })
})

test("prepack description check stops packing on an ADR reference", () => {
  const root = mkdtempSync(join(tmpdir(), "liquidify-description-negative-"))
  try {
    writeFileSync(
      join(root, "package.json"),
      JSON.stringify({
        name: "@liquidify/example",
        description: "Glass effects (ADR-0011)",
      }),
    )
    const result = spawnSync(
      process.execPath,
      [new URL("../check-package-description.mjs", import.meta.url).pathname],
      { cwd: root, encoding: "utf8" },
    )
    assert.equal(result.status, 1)
    assert.match(result.stderr, /remove internal ADR references/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
