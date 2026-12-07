import assert from "node:assert/strict"
import { existsSync, writeFileSync } from "node:fs"
import { build } from "vite"
import { json, manifest, metrics, save, totals } from "./metrics.mjs"

const vendor = /\/node_modules\/(?:react|react-dom|scheduler)\//
const shiki = /\/node_modules\/(?:shiki|@shikijs)\//
const react = "@liquidify/react"
const probes = []
const add = (name, entry, symbol, css) => probes.push({ name, entry, symbol, css })
const exports = manifest("react").exports
const aggregate = `${react}/styles.css`
for (const [entry, config] of Object.entries(exports)) {
  if (!config.import?.startsWith("./dist/entries/")) continue
  const name = entry.slice(2)
  const symbol = name
    .split("-")
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join("")
  add(name, `${react}/${name}`, symbol, name === "app-bar" ? undefined : aggregate)
}
for (const symbol of ["Button", "Section", "Theme", "AdaptiveLayoutProvider"]) {
  add(`root-${symbol}`, react, symbol, aggregate)
}
add("root-Button-bare", react, "Button")
add("button-bare", `${react}/button`, "Button")
for (const name of ["glass", "motion", "tokens", "react"]) {
  for (const key of Object.keys(manifest(name).exports).filter((key) => key.endsWith(".css"))) {
    add(`css-${name}-${key.slice(2).replaceAll("/", "-")}`, null, null, `@liquidify/${name}/${key.slice(2)}`)
  }
}
add("glass-material", "@liquidify/glass", "Material", "@liquidify/glass/glass.css")
add("motion", "@liquidify/motion", "stepSpring")
add("motion-react", "@liquidify/motion/react", "GlassEffectContainer", "@liquidify/motion/morph.css")
add("tokens", "@liquidify/tokens", "ptToRem")
add("tokens-tailwind", "@liquidify/tokens/tailwind-preset", "liquidifyPreset")
add("react-control", null, null)

// Before the public stylesheet export exists, measure the identical shipped file
// directly for the prospective budget. Mark this internal baseline in the report.
if (!exports["./button/styles.css"]) {
  add("css-react-button-styles.css", null, null, "./node_modules/@liquidify/react/dist/styles/components/button.css")
}
const results = {}
for (const { name, entry, symbol, css } of probes) {
  const contents = [
    'import { createRoot } from "react-dom/client"',
    entry && `import { ${symbol} } from ${JSON.stringify(entry)}`,
    css && `import ${JSON.stringify(css)}`,
    'const root = createRoot(document.getElementById("root"));',
    // Consume the named export without depending on different component prop contracts.
    symbol ? `globalThis.probe = { root, value: ${symbol} }` : "globalThis.probe = { root }",
  ]
    .filter(Boolean)
    .join("\n")
  writeFileSync("probe.js", contents)
  const { output } = await build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      target: "es2022",
      minify: "esbuild",
      reportCompressedSize: false,
      rollupOptions: {
        input: "probe.js",
        output: {
          entryFileNames: "entry.js",
          chunkFileNames: "[name].js",
          assetFileNames: "[name][extname]",
          manualChunks: (id) => (vendor.test(id) ? "react-vendor" : undefined),
        },
      },
    },
  })
  const assets = output.map((item) => {
    if (item.type === "chunk") {
      const modules = Object.entries(item.modules)
        .filter(([, info]) => info.renderedLength > 0)
        .map(([id]) => id.replace(`${process.cwd()}/`, ""))
        .sort()
      const kind = item.name === "react-vendor" ? "vendor" : "js"
      const packagePath = (id) => `/${id.replace(/^\0/, "")}`
      assert.equal(
        modules.some((id) => vendor.test(packagePath(id))),
        kind === "vendor",
        name,
      )
      if (kind === "vendor")
        assert.ok(
          modules.every((id) => vendor.test(packagePath(id))),
          `${name} mixed vendor`,
        )
      assert.ok(!modules.some((id) => shiki.test(`/${id}`)), `${name} includes optional Shiki`)
      return { file: item.fileName, kind, modules, ...metrics(item.code) }
    }
    assert.ok(item.fileName.endsWith(".css"))
    return { file: item.fileName, kind: "css", ...metrics(item.source) }
  })
  const size = (kind) => totals(assets.filter((asset) => asset.kind === kind))
  assert.ok(size("vendor").bytes > 0)
  if (css || name === "app-bar") assert.ok(size("css").bytes > 0, `${name} lost CSS`)
  if (name.endsWith("-bare")) assert.equal(size("css").bytes, 0, `${name} CSS contract changed`)
  results[name] = { entry, symbol, css, assets, js: size("js"), cssBytes: size("css"), vendor: size("vendor") }
}
const reactButton = (probe) => results[probe].assets.flatMap((a) => a.modules ?? [])
for (const name of ["button", "root-Button"]) {
  assert.ok(
    !reactButton(name).some((id) => id.endsWith("/icon-reviewed.js") || id.endsWith("/components/dialog/dialog.js")),
  )
}
save("sizes.json", results)
if (process.argv[2] === "--budgets") {
  assert.ok(!manifest("tokens").dependencies?.["style-dictionary"], "Style Dictionary is a build dependency")
  assert.ok(!existsSync("node_modules/style-dictionary"), "Build-only dependency present in consumer")
  assert.ok(exports["./button/styles.css"], "Button scoped stylesheet export missing")
  const limits = json(process.argv[3])
  assert.deepEqual(Object.keys(results).sort(), Object.keys(limits).sort(), "Measured entry set changed")
  for (const [name, { js, cssBytes }] of Object.entries(results)) {
    assert.ok(js.gzip <= limits[name].js, `${name} exceeds JS gzip limit: ${js.gzip}`)
    assert.ok(cssBytes.gzip <= limits[name].css, `${name} exceeds CSS gzip limit: ${cssBytes.gzip}`)
  }
}
