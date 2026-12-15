import assert from "node:assert/strict"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { report } from "./audit.mjs"
import { failures, select } from "./library.mjs"

const component = "packages/@liquidify/react/src/components/button/button.tsx"
const patch = { tier: "patch", full: false, draft: false }
const all = select([component], { ...patch, full: true })
const baseline = ["build", "structural", "commit-lint"]

test("no-release changes and drafts retain baseline", () => {
  assert.deepEqual(Object.keys(select([".changeset/example.md"], { tier: "none" })), baseline)
  assert.deepEqual(Object.keys(select(["pnpm-lock.yaml"], { ...patch, draft: true })), baseline)
})
test("patch, minor, high-risk and full selections", () => {
  const scoped = select([component], patch)
  assert.ok(scoped.verify && scoped.api)
  assert.ok(!scoped.consumers && !scoped["checks-self-test"])
  assert.ok(select(["scripts/checks/_pack.py"], patch)["checks-self-test"])
  for (const risk of [
    select([component], { tier: "minor" }),
    select(["packages/@liquidify/glass/package.json"], patch),
  ]) {
    assert.ok(risk["publishable-artifact"] && risk.consumers && risk.api)
  }
  assert.ok(select(["packages/@liquidify/react/src/components/theme/theme.tsx"], patch).theme)
  assert.deepEqual(select([component], { tier: "major" }), all)
  for (const files of [[], ["pnpm-lock.yaml"], ["unknown"], ["packages/@liquidify/react/src/internal/shared.ts"]]) {
    assert.deepEqual(select(files, patch), all)
  }
})
test("only intentional skips pass", () => {
  const selected = select([component], patch)
  const needs = { plan: { result: "success" } }
  for (const job of Object.keys(all)) needs[job] = { result: selected[job] ? "success" : "skipped" }
  assert.deepEqual(failures(selected, needs), [])
  for (const result of ["failure", "cancelled", "skipped", undefined]) {
    assert.deepEqual(failures(selected, { ...needs, verify: { result } }), ["verify"])
  }
  delete needs.theme
  assert.deepEqual(failures(selected, needs), ["theme"])
})
test("advisories and scanner errors have distinct reports", () => {
  const json = (high) => JSON.stringify({ metadata: { vulnerabilities: { high, critical: 0 } } })
  assert.match(report(json(1), 1), /findings/)
  assert.match(report(json(0), 0), /No high/)
  assert.match(report("unavailable", 1), /scanner unavailable/)
  assert.match(report(json(0), 1), /scanner unavailable/)
})
test("missing release pack cannot trigger an implicit rebuild", async () => {
  const dir = mkdtempSync(join(tmpdir(), "lq-missing-"))
  process.env.LQ_CI_PACKS = dir
  try {
    const { copyCiPack } = await import("../../scripts/ci/ci-packs.mjs")
    assert.throws(() => copyCiPack("packages/@liquidify/react", dir), /ENOENT/)
  } finally {
    rmSync(dir, { recursive: true })
  }
})
