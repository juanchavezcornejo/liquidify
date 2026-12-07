import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { manifest, metrics, save, totals } from "./metrics.mjs"

writeFileSync("next.config.mjs", 'export default {output:"export", experimental:{cpus:1}}\n')
mkdirSync("app", { recursive: true })
writeFileSync(
  "app/layout.jsx",
  "export default function Layout({children}) { return <html><body>{children}</body></html> }",
)
const routes = {
  control: [null, null, null, "<button>probe</button>"],
  root: ["@liquidify/react", "Button", "styles.css", '<Button aria-label="probe">probe</Button>'],
  subpath: ["@liquidify/react/button", "Button", "styles.css", '<Button aria-label="probe">probe</Button>'],
  bare: ["@liquidify/react/button", "Button", null, '<Button aria-label="probe">probe</Button>'],
  icon: ["@liquidify/react/icon", "Icon", "styles.css", '<Icon name="checkmark" aria-label="probe"/>'],
  sidebar: ["@liquidify/react/sidebar", "Sidebar", "sidebar/styles.css", '<Sidebar aria-label="probe">probe</Sidebar>'],
}
const optional = process.argv.includes("--shiki")
if (optional) {
  routes.highlight = [
    "@liquidify/react/highlighting/shiki",
    "highlightCode",
    null,
    '<code>{highlightCode("const x = 2", "ts").map((token) => token.content).join("")}</code>',
  ]
}
const scopedExport = Boolean(manifest("react").exports["./button/styles.css"])
routes.scoped = [
  "@liquidify/react/button",
  "Button",
  scopedExport ? "button/styles.css" : "styles.css",
  '<Button aria-label="probe">probe</Button>',
]
for (const [name, [entry, symbol, css, markup]] of Object.entries(routes)) {
  const dir = join("app", name)
  mkdirSync(dir, { recursive: true })
  writeFileSync(
    join(dir, "page.jsx"),
    [
      '"use client"',
      entry && `import { ${symbol} } from "${entry}"`,
      css && `import "@liquidify/react/${css}"`,
      `export default function Page() { return <main data-probe="${name}">${markup}</main> }`,
    ]
      .filter(Boolean)
      .join("\n"),
  )
}
execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { stdio: "inherit" })
const routesOutput = {}
const assets = {}
for (const name of Object.keys(routes)) {
  const html = readFileSync(`out/${name}.html`, "utf8")
  assert.ok(html.includes(`data-probe="${name}"`))
  const tags = [...html.matchAll(/<(?:script|link)\b[^>]*>/gi)].map(([tag]) => tag)
  const paths = [
    ...new Set(
      tags
        .filter((tag) => !/\bnomodule\b/i.test(tag))
        .flatMap((tag) => [...tag.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+\.(?:css|js))"/g)].map((m) => m[1])),
    ),
  ]
  assert.ok(paths.some((p) => p.endsWith(".js")))
  const css = paths.filter((p) => p.endsWith(".css"))
  if (routes[name][2]) assert.ok(css.length)
  if (["bare", "control", "highlight"].includes(name)) assert.equal(css.length, 0, name)
  const js = paths
    .filter((p) => p.endsWith(".js"))
    .map((p) => readFileSync(`out${p}`, "utf8"))
    .join("")
  // Calibrated on the positive Icon/highlighter routes built in this same graph.
  if (["root", "subpath", "bare", "scoped", "icon"].includes(name)) {
    for (const sentinel of ["lq-icon-wave", "checkmark-circle"])
      assert.equal(js.includes(sentinel), name === "icon", name)
  }
  if (optional) assert.equal(js.includes("liquidify-code-tokens"), name === "highlight", name)
  const styles = css.map((p) => readFileSync(`out${p}`, "utf8")).join("")
  if (name === "root" || name === "subpath" || name === "scoped") {
    assert.ok(html.includes('aria-label="probe"') && html.includes("lq-button"))
    assert.ok(
      styles.includes(".lq-button") &&
        styles.includes("--lq-hit-target-touch:") &&
        styles.includes(":focus-visible") &&
        styles.includes(".lq-button-content"),
    )
  }
  if (name === "scoped" && scopedExport) assert.ok(!styles.includes(".lq-sidebar-item"))
  if (name === "icon") assert.ok(html.includes('data-icon="checkmark"'))
  routesOutput[name] = paths
  for (const path of paths) assets[path] ??= metrics(readFileSync(`out${path}`))
}
const routesByAsset = Object.fromEntries(
  Object.keys(assets).map((path) => [path, Object.keys(routes).filter((name) => routesOutput[name].includes(path))]),
)
const report = {}
for (const [name, paths] of Object.entries(routesOutput)) {
  const group = (predicate) => totals(paths.filter(predicate).map((path) => assets[path]))
  const js = (path) => path.endsWith(".js")
  report[name] = {
    paths,
    css: group((p) => !js(p)),
    js: group(js),
    frameworkControlShared: group((p) => js(p) && routesOutput.control.includes(p)),
    sharedOutsideControl: group((p) => js(p) && !routesOutput.control.includes(p) && routesByAsset[p].length > 1),
    routeOnlyOutsideControl: group((p) => js(p) && !routesOutput.control.includes(p) && routesByAsset[p].length === 1),
  }
}
save(optional ? "next-shiki.json" : "sizes.json", { routes: report, assets, routesByAsset })
