// LQ-516 · codemod harness unit tests (node:test, dependency-free).
// Run: node --test scripts/codemods/
import assert from "node:assert/strict"
import { test } from "node:test"
import { codemods } from "./codemods.mjs"

const migrate = codemods["glassroot-to-material"]

test("registry exposes named codemods as pure functions", () => {
  assert.equal(typeof migrate, "function")
})

test("renames GlassRoot -> Material in imports and JSX", () => {
  const out = migrate('import { GlassRoot } from "@liquidify/glass"\nconst x = <GlassRoot><b/></GlassRoot>\n')
  assert.match(out, /import \{ Material \} from "@liquidify\/glass"/)
  assert.match(out, /<Material><b\/><\/Material>/)
  assert.doesNotMatch(out, /GlassRoot/)
})

test('rewrites the dropped material="interactive" value to frosted', () => {
  assert.match(migrate('<Button material="interactive" />'), /material="frosted"/)
})

test("leaves unrelated identifiers (GlassRootProps, Material) untouched", () => {
  const src = 'type GlassRootProps = {}\nconst m = "Material"\n'
  assert.equal(migrate(src), src)
})

test("is idempotent — re-running changes nothing", () => {
  const once = migrate('<GlassRoot material="interactive"/>')
  assert.equal(migrate(once), once)
})
