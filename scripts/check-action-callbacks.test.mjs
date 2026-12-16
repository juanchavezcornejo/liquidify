import assert from "node:assert/strict"
import { test } from "node:test"
import { auditReferences, inspectReferenceText } from "./check-action-callbacks.mjs"

const inspect = (file, value) => inspectReferenceText(file, typeof value === "string" ? value : JSON.stringify(value))
test("historical prose, examples and renamed component contracts are not exempt", () => {
  for (const file of ["docs/archive.md", "content/translations/drafts/button.es.mdx", "components/site-settings.tsx"])
    assert.equal(inspect(file, "onPress").length, 1)
  assert.equal(
    inspect("content/releases/docs/button.json", { slug: "button", overview: { code: "<Button onPress={save}/>" } })
      .length,
    1,
  )
  assert.equal(inspect("dist/documentation/dialog.json", { slug: "dialog", props: [{ name: "onPress" }] }).length, 1)
  assert.equal(inspect("content/component-pages/banner.json", { closesOnPress: true }).length, 1)
})
test("only the actual Button property entry can retain documentation references", () => {
  assert.deepEqual(
    inspect("dist/documentation/templates/button.json", {
      slug: "button",
      props: [{ name: "onPress", type: "(pressed: boolean) => void" }],
    }),
    [],
  )
  assert.equal(
    inspect("dist/documentation/templates/button.json", { slug: "button", behavior: "Use onPress for actions" }).length,
    1,
  )
  assert.equal(
    inspect("dist/documentation/templates/button.json", { slug: "button", behavior: { onPress: "obsolete action" } })
      .length,
    1,
  )
  assert.deepEqual(
    inspect("content/docs/building-blocks/components/button.mdx", "| `onPress` | `function` | Reports held state. |"),
    [],
  )
  assert.equal(inspect("content/docs/building-blocks/components/button.mdx", "Use onPress for actions.").length, 1)
})
test("localized Button guides may document the state observer only in its property row", () => {
  const row = "| `onPress` | `function` | Pressed state |"
  for (const locale of ["es", "fr", "pt", "zh", "ja"]) {
    const file = `content/docs/components/button.${locale}.mdx`
    assert.deepEqual(inspect(file, row), [])
    assert.equal(inspect(file, "Use onPress for actions.").length, 1)
    assert.equal(inspect(file.replace("button.", "link."), row).length, 1)
  }
  assert.equal(inspect("content/translations/drafts/button.es.mdx", row).length, 1)
})
test("executable output permits state observers and rejects obsolete action signatures", () => {
  assert.deepEqual(inspect("dist/button.js", "latest.current.onPress?.(value)"), [])
  assert.equal(inspect("dist/dialog.js", "action.onPress?.()").length, 1)
  assert.equal(inspect("apps/playground/storybook-static/assets/dialog.js", "action.onPress?.()").length, 1)
  assert.equal(inspect("dist/entries/link.d.ts", "onPress?: () => void").length, 1)
  assert.equal(inspect("dist/entries/link.d.ts", "onPress?: (event: MouseEvent) => void").length, 1)
  assert.equal(inspect("dist/dialog.js", "action.onPress?.(event)").length, 1)
  assert.equal(
    inspect("dist/index.js.map", { sources: ["../src/dialog.tsx"], sourcesContent: ["action.onPress?.(event)"] })
      .length,
    1,
  )
})

// Exercise the packaged CLI without a sibling source checkout.
test("the website gate runs as a standalone vendored tool", async () => {
  const { mkdtemp, mkdir, copyFile, writeFile, rm } = await import("node:fs/promises")
  const { tmpdir } = await import("node:os")
  const { join, dirname } = await import("node:path")
  const { spawnSync } = await import("node:child_process")
  const root = await mkdtemp(join(tmpdir(), "liquidify-callback-gate-"))
  try {
    const target = join(root, "vendor/@liquidify/react/dist/documentation/check-action-callbacks.mjs")
    await mkdir(dirname(target), { recursive: true })
    await copyFile(new URL("./check-action-callbacks.mjs", import.meta.url), target)
    await writeFile(
      join(root, "button.json"),
      JSON.stringify({ slug: "button", props: [{ name: "onPress", type: "(pressed: boolean) => void" }] }),
    )
    const result = spawnSync(process.execPath, [target, "--website-only", "--json"], { cwd: root, encoding: "utf8" })
    assert.equal(result.status, 0, result.stderr)
    const [report] = JSON.parse(result.stdout)
    assert.deepEqual(report.issues, [])
    assert.ok(report.inventory.some((entry) => entry.file === "button.json"))
    await writeFile(join(root, "obsolete.js"), "action.onPress?.()")
    const rejected = spawnSync(process.execPath, [target, "--website-only", "--json"], { cwd: root, encoding: "utf8" })
    assert.equal(rejected.status, 1, rejected.stderr)
    assert.ok(JSON.parse(rejected.stdout)[0].issues.some((issue) => issue.startsWith("obsolete.js:")))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("motion token names are not callback references", () => {
  assert.deepEqual(inspect("packages/@liquidify/tokens/build/tokens.ts", "export const motionPressScale: number;"), [])
})

test("API snapshots permit only the actual Button state declaration and binding", () => {
  const snapshot = {
    "./button": {
      Button: {
        kind: "value",
        signature: "export declare const Button: ({ onClick, onPress, onHover }: ButtonProps) => ReactElement;",
      },
      ButtonProps: {
        kind: "interface",
        signature: "export interface ButtonProps { readonly onPress?: (pressed: boolean) => void; }",
      },
    },
  }
  const file = "packages/@liquidify/react/api-snapshot.json"
  assert.deepEqual(inspect(file, snapshot), [])
  assert.equal(inspect(file, JSON.stringify(snapshot).replace("pressed: boolean", "event: MouseEvent")).length, 1)
  assert.equal(inspect(file, { "./dialog": snapshot["./button"] }).length, 2)
  assert.equal(inspect(file, { ...snapshot, notes: "Use onPress for actions" }).length, 1)
})

test("the actual callback property assertion survives quote and spacing formatting", () => {
  const file = "scripts/documentation/api-types.test.mjs"
  const compact = "for(const name of ['onClick','onPress'])assert.deepEqual(prop(name).displayTypes,['function'])"
  const formatted =
    '  for (const name of ["onClick", "onPress"]) assert.deepEqual(prop(name).displayTypes, ["function"])'
  assert.deepEqual(inspect(file, compact), [])
  assert.deepEqual(inspect(file, formatted), [])
  assert.equal(inspect(file, `${formatted}; action.onPress?.()`).length, 1)
})

test("directory scans inspect generated JavaScript instead of silently skipping it", async () => {
  const { mkdtemp, mkdir, writeFile, rm } = await import("node:fs/promises")
  const { tmpdir } = await import("node:os")
  const { join, dirname } = await import("node:path")
  const root = await mkdtemp(join(tmpdir(), "liquidify-callback-js-"))
  const stale = [
    "public/component-documentation/dialog/examples/basic/app.js",
    "dist/legacy.cjs",
    "public/releases/0.1.0/playground/assets/dialog.js",
    "components/legacy.jsx",
  ]
  try {
    for (const file of stale) {
      await mkdir(dirname(join(root, file)), { recursive: true })
      await writeFile(join(root, file), "action.onPress?.()")
    }
    for (const prefix of ["public", "public/releases/0.1.0"]) {
      const manager = `${prefix}/playground/sb-manager/runtime.js`
      await mkdir(dirname(join(root, manager)), { recursive: true })
      await writeFile(join(root, manager), "thirdParty.onPress()")
    }
    const report = await auditReferences(root)
    assert.equal(report.issues.length, stale.length)
    assert.deepEqual(report.inventory.map((item) => item.file).sort(), stale.sort())
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("compiled Button state observation is permitted without exempting its whole bundle", () => {
  const state =
    's.current.pressed=v,s.current.updateListeners?.(),latest.current.onPress?.(v);const Button=({onClick:c,onPress:p,onHover:h})=>hook({unavailable:d||l,onPress:p,onHover:h});Reflect.deleteProperty(attrs,"onPress")'
  assert.deepEqual(inspect("public/playground/assets/button.js", state), [])
  assert.equal(inspect("public/playground/assets/button.js", `${state};action.onPress?.(event)`).length, 1)
  assert.equal(
    inspect("public/playground/assets/button.js", state.replace("onPress?.(v)", "onPress?.(event)")).length,
    1,
  )
  assert.deepEqual(
    inspect(
      "dist/example.js",
      "const interactions = useButtonInteractions2({ unavailable: disabled || loading, onPress, onHover });",
    ),
    [],
  )
})

test("Button callback story permits only its held-state observer", () => {
  // biome-ignore lint/suspicious/noTemplateCurlyInString: literal observer source under test
  const source = "onPress: (pressed: boolean) => observe(`press:${pressed}`),"
  const file = "packages/@liquidify/react/src/components/button/button.stories.tsx"
  assert.deepEqual(inspect(file, source), [])
  assert.equal(inspect(file, `${source}\naction.onPress?.()`).length, 1)
  // biome-ignore lint/suspicious/noTemplateCurlyInString: literal compiled observer under test
  const compiled = "onPress:t=>x(`press:${t}`)"
  const asset = "public/playground/assets/button.stories-example.js"
  assert.deepEqual(inspect(asset, compiled), [])
  assert.equal(inspect(asset, `${compiled};action.onPress?.(event)`).length, 1)
  assert.equal(inspect("public/playground/assets/dialog.stories-example.js", compiled).length, 1)
  assert.deepEqual(
    inspect(`${asset}.map`, {
      sources: ["../../src/components/button/button.stories.tsx"],
      sourcesContent: [source],
    }),
    [],
  )
})

test("runner caches are excluded while adjacent authored files remain checked", async () => {
  const { mkdtemp, mkdir, writeFile, rm } = await import("node:fs/promises")
  const { tmpdir } = await import("node:os")
  const { join } = await import("node:path")
  const root = await mkdtemp(join(tmpdir(), "liquidify-callback-cache-"))
  try {
    await mkdir(join(root, "packages/react/.vitest/json"), { recursive: true })
    await writeFile(
      join(root, "packages/react/.vitest/json/output.json"),
      JSON.stringify({ title: "old onPress action" }),
    )
    assert.deepEqual((await auditReferences(root)).issues, [])
    await writeFile(join(root, "packages/react/authored.js"), "action.onPress?.()")
    assert.equal((await auditReferences(root)).issues.length, 1)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("archived example runtimes enforce the same state operation rules as current bundles", () => {
  const state = "latest.current.onPress?.(value)"
  const files = { "/node_modules/@liquidify/react/dist/shared/use-button-interactions.js": state }
  for (const [file, data] of [
    ["public/releases/0.1.0/examples.json", { files }],
    ["content/releases/0.1.0/data.json", { templateRuntime: { files } }],
    ["content/releases/0.1.0/data.json", { examples: { files } }],
  ]) {
    assert.deepEqual(inspect(file, JSON.stringify(data)), [])
    assert.equal(inspect(file, JSON.stringify(data).replace(state, "action.onPress?.()")).length, 1)
  }
  assert.equal(inspect("content/releases/0.1.0/data.json", JSON.stringify({ prose: { files } })).length, 1)
})
