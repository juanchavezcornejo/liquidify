import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, resolve } from "node:path"
import { test } from "node:test"
import { componentTokens, cssRules } from "./template/tokens.mjs"

test("row-bound helper imports define private runtime counts without hiding unknown tokens", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "liquidify-row-token-usage-"))
  const sourcePath = "packages/@liquidify/react/src/components/demo/demo.tsx"
  const put = async (path, text) => {
    await mkdir(dirname(resolve(root, path)), { recursive: true })
    await writeFile(resolve(root, path), text)
  }
  try {
    await put("packages/@liquidify/react/src/shared/use-row-bounds.ts", "export function useRowBounds() {}")
    await put(
      sourcePath,
      'import {useRowBounds as rows} from "../../shared/use-row-bounds"; export const Demo=()=>{rows(null,"--lq-demo-rows",{});return <div className="lq-demo"/>}',
    )
    await put(
      "packages/@liquidify/react/src/styles/components/demo.css",
      ".lq-demo {min-height:var(--lq-demo-rows-min);max-height:var(--lq-demo-rows-max);gap:var(--lq-gap);color:var(--lq-unknown)}",
    )
    const tokens = new Map([["--lq-gap", { ":root": "1rem" }]])
    const usage = await componentTokens(root, { sourcePath }, tokens)
    assert.deepEqual(usage.names, ["--lq-gap"])
    assert.equal(usage.diagnostics.length, 1)
    assert.match(usage.diagnostics[0], /--lq-unknown/)
    await put(
      sourcePath,
      'function useRowBounds(){};export const Demo=()=>{useRowBounds(null,"--lq-demo-rows",{});return <div className="lq-demo"/>}',
    )
    const unrelated = await componentTokens(root, { sourcePath }, tokens)
    assert.ok(unrelated.diagnostics.some((d) => d.includes("--lq-demo-rows-min")))
    assert.ok(unrelated.diagnostics.some((d) => d.includes("--lq-demo-rows-max")))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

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

test("root-only declaration exports resolve source maps and shared implementation tokens", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "liquidify-root-token-usage-"))
  const declaration = "packages/@liquidify/react/dist/components/form/form.d.ts"
  const implementation = "packages/@liquidify/react/src/components/form/form.tsx"
  const mapPath = `${declaration}.map`
  const put = async (path, text) => {
    await mkdir(dirname(resolve(root, path)), { recursive: true })
    await writeFile(resolve(root, path), text)
  }
  try {
    await put(declaration, "export declare const Section: () => unknown;")
    await put(
      mapPath,
      JSON.stringify({ version: 3, sourceRoot: "", sources: ["../../../src/components/form/form.tsx"] }),
    )
    await put(
      implementation,
      'import {Card} from "../../shared/card"; export const Section=()=> <Card className="lq-section"/>',
    )
    await put("packages/@liquidify/react/src/shared/card.tsx", 'export const Card=()=> <div className="lq-card"/>')
    await put(
      "packages/@liquidify/react/src/styles/components/form.css",
      '@import "../shared.css";.lq-section{padding:var(--lq-space-8)}',
    )
    await put(
      "packages/@liquidify/react/src/styles/shared.css",
      ".lq-card{background:var(--lq-card-fill)}.lq-other{color:var(--lq-unrelated)}",
    )
    const tokens = new Map([
      ["--lq-space-8", { ":root": "0.5rem" }],
      ["--lq-card-fill", { ":root": "white" }],
      ["--lq-unrelated", { ":root": "red" }],
    ])
    const usage = await componentTokens(root, { sourcePath: declaration }, tokens)
    assert.deepEqual(usage.names, ["--lq-card-fill", "--lq-space-8"])
    assert.deepEqual(usage.diagnostics, [])
    assert.ok(usage.sources[declaration])
    assert.ok(usage.sources[mapPath])
    assert.ok(usage.sources[implementation])
    const css = "packages/@liquidify/react/src/styles/shared.css"
    await put(css, ".lq-card{background:var(--lq-card-fill);margin:var(--lq-space-8)}")
    const changed = await componentTokens(root, { sourcePath: declaration }, tokens)
    assert.notEqual(changed.sources[css], usage.sources[css])
    await put(mapPath, JSON.stringify({ version: 3, sources: ["../../../../../../../../outside.tsx"] }))
    const escaped = await componentTokens(root, { sourcePath: declaration }, tokens)
    assert.ok(escaped.diagnostics.some((d) => d.includes("declaration source")))
    assert.deepEqual(escaped.names, [])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
