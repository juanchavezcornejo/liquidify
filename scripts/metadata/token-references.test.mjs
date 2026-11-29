import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"
import { declaredTokenNames, tokensFromSpec } from "./token-references.mjs"

// Mutation-Probe: revert to accepting all token-like prose; removed/wildcard assertions fail.
test("token inventory requires real declarations and rejects commented or prefix names", () => {
  const css = ":root {--lq-space-20:1.25rem; --lq-real:var(--lq-reference-only)} /* --lq-commented: red; */"
  assert.deepEqual([...declaredTokenNames([css])].sort(), ["--lq-real", "--lq-space-20"])
  const spec =
    "## Tokens\nUse `--lq-real` and `--lq-space-*`. No `--lq-removed`, `--lq-reference-only` or `--lq-commented` exists.\n## Other\n--lq-space-20"
  assert.deepEqual(tokensFromSpec(spec, declaredTokenNames([css])), ["--lq-real"])
})
test("GroupBox exposes only declared token names, including its real geometry", async () => {
  const base = "packages/@liquidify/"
  const spec = await readFile(`${base}react/src/components/group-box/spec.md`, "utf8")
  const css = await Promise.all(
    [`${base}react/src/styles.css`, `${base}glass/src/glass.css`, `${base}tokens/build/web/ios/variables.css`].map(
      (p) => readFile(p, "utf8"),
    ),
  )
  const tokens = tokensFromSpec(spec, declaredTokenNames(css))
  for (const name of ["--lq-group-box-pad", "--lq-group-box-label-gap", "--lq-radius-14"])
    assert.ok(tokens.includes(name), name)
  for (const name of ["--lq-group-box-track-h", "--lq-space-", "--lq-glass-", "--lq-color-label-"])
    assert.ok(!tokens.includes(name), name)
})
