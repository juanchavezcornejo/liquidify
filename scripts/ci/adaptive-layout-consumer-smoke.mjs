// Exercise the public layout from real tarballs, including mixed-entry context.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const source = join(repo, "packages/@liquidify/react")
const scratch = mkdtempSync(join(tmpdir(), "liquidify-adaptive-consumer-"))
const require = createRequire(realpathSync(join(repo, "node_modules/tsup/package.json")))
try {
  for (const name of ["tokens", "motion", "glass", "react"]) {
    const packDir = join(scratch, name)
    mkdirSync(packDir)
    execFileSync("pnpm", ["pack", "--pack-destination", packDir], {
      cwd: join(repo, "packages/@liquidify", name),
      stdio: "pipe",
    })
    const tarball = readdirSync(packDir).find((file) => file.endsWith(".tgz"))
    assert.ok(tarball)
    const installed = join(scratch, "node_modules/@liquidify", name)
    mkdirSync(installed, { recursive: true })
    execFileSync("tar", ["-xzf", join(packDir, tarball), "--strip-components=1", "-C", installed])
  }
  for (const name of ["react", "react-dom", "@types/react", "@types/react-dom", "@types/node", "@floating-ui/dom"]) {
    mkdirSync(dirname(join(scratch, "node_modules", name)), { recursive: true })
    symlinkSync(realpathSync(join(source, "node_modules", name)), join(scratch, "node_modules", name), "dir")
  }
  const installed = join(scratch, "node_modules/@liquidify/react")
  const manifest = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"))
  assert.equal(manifest.exports["./bar-layout/styles.css"], "./dist/styles/components/bar-layout.css")
  // Import the actual tarballs directly in Node, before a bundler can strip CSS.
  // A root re-export must not make Button evaluate an unrelated stylesheet.
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
      import assert from "node:assert/strict"
      import { createElement } from "react"
      import { renderToString } from "react-dom/server"
      for (const entry of ["@liquidify/react", "@liquidify/react/button"]) {
        const { Button } = await import(entry)
        const html = renderToString(createElement(Button, { "aria-label": "Save document" }, "Save document"))
        assert.match(html, /aria-label="Save document"/)
        assert.match(html, /type="button"/)
      }
      for (const entry of ["@liquidify/react", "@liquidify/react/bar-layout"]) {
        const { BarLayout } = await import(entry)
        assert.match(renderToString(createElement(BarLayout, { center: "Packed layout" })), /Packed layout/)
      }
    `,
    ],
    { cwd: scratch, stdio: "inherit" },
  )
  writeFileSync(
    join(scratch, "bar-browser.tsx"),
    `
    import { createElement } from "react"
    import { createRoot } from "react-dom/client"
    import { BarLayout } from "@liquidify/react/bar-layout"
    import "@liquidify/react/bar-layout/styles.css"
    createRoot(document.getElementById("root")).render(createElement(BarLayout, { center: "Scoped CSS" }))
  `,
  )
  const browserBuild = await require("esbuild").build({
    entryPoints: [join(scratch, "bar-browser.tsx")],
    outdir: join(scratch, "browser"),
    bundle: true,
    platform: "browser",
    format: "esm",
    metafile: true,
  })
  const stylesheet = Object.keys(browserBuild.metafile.outputs).find((file) => file.endsWith(".css"))
  assert.ok(stylesheet, "Explicit public stylesheet must reach the browser bundle")
  assert.match(readFileSync(resolve(stylesheet), "utf8"), /\.lq-bar-layout\s*\{/)
  const familyBuild = await require("esbuild").build({
    stdin: {
      contents:
        'import {AppBar} from "@liquidify/react/app-bar"; console.log(AppBar.MinimizableRegion, AppBar.ExpandableRegion)',
      resolveDir: scratch,
    },
    outdir: join(scratch, "app-bar-browser"),
    bundle: true,
    platform: "browser",
    format: "esm",
    metafile: true,
  })
  const familyStylesheet = Object.keys(familyBuild.metafile.outputs).find((file) => file.endsWith(".css"))
  assert.ok(familyStylesheet, "AppBar subpath must load its family stylesheet")
  const familyCss = readFileSync(resolve(familyStylesheet), "utf8")
  for (const selector of [
    ".lq-adaptive-bar",
    ".lq-bar-layout",
    ".lq-adaptive-morph",
    ".lq-expandable-bar-region",
    ".lq-glass-morph-group",
  ])
    assert.ok(familyCss.includes(selector), selector)
  for (const name of ["navigation-split-view", "app-bar", "bar-layout"]) {
    const entry = manifest.exports[`./${name}`]
    assert.ok(entry, name)
    assert.ok(!readFileSync(join(installed, entry.import), "utf8").startsWith('"use client"'))
    assert.ok(readFileSync(join(installed, "dist/components", name, `${name}.js`), "utf8").startsWith('"use client"'))
    assert.ok(readFileSync(join(installed, "dist/styles/components", `${name}.css`), "utf8").length > 0)
  }
  writeFileSync(
    join(scratch, "consumer.tsx"),
    `
import assert from "node:assert/strict"
import { createElement as h, useRef } from "react"
import { renderToString } from "react-dom/server"
import { AdaptiveLayoutProvider, NavigationSplitView, useNavigationSplitView, Button } from "@liquidify/react"
import { useAdaptiveLayoutContext } from "@liquidify/react/navigation-split-view"
import { AppBar } from "@liquidify/react/app-bar"
import { AppBar as RootAppBar } from "@liquidify/react"
function ReadContext() {
  const layout = useAdaptiveLayoutContext()
  assert.equal(layout?.topBarState, "minimized")
  return <AppBar placement="top" slots={{ center: <AppBar.MinimizableRegion expandLabel="Restore" items={[{ id: "edit", content: <Button aria-label="Edit">Edit</Button> }]} /> }} />
}
function Mixed() {
  const rootRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLElement>(null)
  const controller = useNavigationSplitView({ rootRef, scrollRef, topBar: { defaultState: "minimized" } })
  return <AdaptiveLayoutProvider controller={controller}><ReadContext /></AdaptiveLayoutProvider>
}
assert.match(renderToString(<Mixed />), /data-minimized="true"/)
assert.match(renderToString(<NavigationSplitView skipLinkLabel="Skip to content" topBar={null} bottomBar={null}>Content</NavigationSplitView>), /Content/)
assert.match(renderToString(<AppBar.ExpandableRegion label="Actions" actionLabels={{expand:"Expand actions",close:"Close actions"}} defaultOpen items={[]} />), /data-open="true"/)
const validProps = { label: "Packed actions", actionLabels: {expand: "Expand actions", close: "Close actions"}, items: [{ id: "draft", content: <input aria-label="Draft" defaultValue="seed" /> }] } as const
const nativeRoot = <AppBar.ExpandableRegion {...validProps} className="token-class" id="packed-root" onClick={(event) => { const element: HTMLDivElement = event.currentTarget; void element }} />
const rootEntry = <RootAppBar.ExpandableRegion {...validProps} ref={(node) => { if (node) { const element: HTMLDivElement = node; void element } return () => {} }} />
// @ts-expect-error Raw inline style is not a supported component prop.
const rejectedSubpathStyle = <AppBar.ExpandableRegion {...validProps} style={{ backgroundColor: "red" }} />
// @ts-expect-error Root and subpath exports share the same style prohibition.
const rejectedRootStyle = <RootAppBar.ExpandableRegion {...validProps} style={{ backgroundColor: "red" }} />
// @ts-expect-error Multi-element composition does not support asChild.
const rejectedSlot = <AppBar.ExpandableRegion {...validProps} asChild />
void [nativeRoot, rootEntry, rejectedSubpathStyle, rejectedRootStyle, rejectedSlot]
for (const Component of [AppBar.ExpandableRegion, RootAppBar.ExpandableRegion]) {
  const html = renderToString(h(Component, { ...validProps, style: { backgroundColor: "red" } } as any))
  assert.doesNotMatch(html, /background-color:red/)
}

console.log("Packed adaptive layout: imports, CSS, SSR, and mixed-entry context passed")
`,
  )
  writeFileSync(join(scratch, "package.json"), JSON.stringify({ type: "module" }))
  execFileSync(
    process.execPath,
    [
      join(repo, "node_modules/typescript/bin/tsc"),
      "--noEmit",
      "--skipLibCheck",
      "--module",
      "nodenext",
      "--moduleResolution",
      "nodenext",
      "--jsx",
      "react-jsx",
      "--target",
      "es2022",
      "--types",
      "node,react",
      "--typeRoots",
      join(scratch, "node_modules/@types"),
      join(scratch, "consumer.tsx"),
    ],
    { cwd: scratch, stdio: "inherit" },
  )
  await require("esbuild").build({
    entryPoints: [join(scratch, "consumer.tsx")],
    outfile: join(scratch, "consumer.mjs"),
    bundle: true,
    format: "esm",
    platform: "node",
    jsx: "automatic",
    loader: { ".css": "empty" },
    external: ["react", "react-dom", "node:assert/strict"],
  })
  execFileSync(process.execPath, [join(scratch, "consumer.mjs")], { cwd: scratch, stdio: "inherit" })
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
