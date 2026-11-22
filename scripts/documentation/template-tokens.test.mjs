import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, resolve } from "node:path"
import { test } from "node:test"
import { componentTokens, cssRules } from "./template/tokens.mjs"

test("token usage follows shared aliases, states and themes without importing unrelated catalog entries", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "liquidify-token-usage-"))
  const component = { sourcePath: "packages/@liquidify/react/src/components/demo/demo.tsx" }
  const tokens = new Map([
    ["--lq-space-8", { ":root": "8px" }],
    ["--lq-focus", { ":root": "1px", '[data-theme="dark"]': "2px" }],
    ["--lq-color", { ":root": "var(--lq-base)" }],
    ["--lq-base", { ":root": "red" }],
    ["--lq-unrelated", { ":root": "100px" }],
    ["--lq-motion", { ":root": "100ms" }],
  ])
  const put = async (path, text) => {
    await mkdir(dirname(resolve(root, path)), { recursive: true })
    await writeFile(resolve(root, path), text)
  }
  try {
    await put(
      component.sourcePath,
      'import {Shared} from "../../shared/shared"; export const Demo = () => <Shared className="lq-demo" data-size="small"/>',
    )
    await put(
      "packages/@liquidify/react/src/shared/shared.tsx",
      'export const Shared = () => <span className="lq-shared"/>',
    )
    const cssPath = "packages/@liquidify/react/src/styles/components/demo.css"
    await put(
      cssPath,
      '@import "../shared.css"; .lq-demo {gap:var(--lq-space-8);color:var(--lq-internal);animation:lq-pop var(--lq-motion)} .lq-demo[data-size="small"] {outline-width:var(--lq-focus)} @keyframes lq-pop {from{color:var(--lq-color)}}',
    )
    await put(
      "packages/@liquidify/react/src/styles/shared.css",
      ":root {--lq-internal:var(--lq-color);--lq-unused-alias:var(--lq-unrelated)} .lq-other {width:var(--lq-unrelated)} .lq-shared {margin:var(--lq-space-8)}",
    )
    const usage = await componentTokens(root, component, tokens)
    assert.deepEqual(usage.names, ["--lq-base", "--lq-color", "--lq-focus", "--lq-motion", "--lq-space-8"])
    assert.deepEqual(usage.diagnostics, [])
    assert.equal(usage.names.includes("--lq-internal"), false)
    const before = usage.sources[cssPath]
    await put(cssPath, ".lq-demo{gap:var(--lq-missing)}")
    const changed = await componentTokens(root, component, tokens)
    assert.notEqual(changed.sources[cssPath], before)
    assert.ok(changed.diagnostics.some((d) => d.includes("--lq-missing")))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("CSS rule scanning preserves nesting, selector commas and quoted delimiters", () => {
  const rules = cssRules(
    '/* ignored { } */ @media (hover:hover) {.lq-button:is(:hover,:focus) {content:"}"; gap:var(--lq-space-8)}} @keyframes lq-pop {from {opacity:0} to {opacity:1}}',
  )
  assert.equal(rules.length, 3)
  assert.equal(rules[0].selector, ".lq-button:is(:hover,:focus)")
  assert.equal(rules[1].parent, "@keyframes lq-pop")
})
