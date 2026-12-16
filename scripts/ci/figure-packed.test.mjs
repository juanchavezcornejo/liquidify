// Mutation-Probe: catches retained root-only registries/components and broken mixed-entry contexts/static members.

import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { after, before, test } from "node:test"
import { fileURLToPath } from "node:url"
import { gzipSync } from "node:zlib"
import { build } from "esbuild"
import { copyCiPack, packDirectory } from "./ci-packs.mjs"

const repository = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
// biome-ignore lint/suspicious/noUndeclaredEnvVars: optional caller-owned directory retains packed evidence for browser probes.
const retained = process.env.LIQUIDIFY_FIGURE_FIXTURE
const fixture = retained ? resolve(retained) : mkdtempSync(join(tmpdir(), "liquidify-figure-packed-"))
const packages = ["tokens", "motion", "glass", "react"]
const command = (args, cwd) =>
  execFileSync("pnpm", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, npm_config_ignore_scripts: "true" },
  })

before(() => {
  mkdirSync(join(fixture, "vendor"), { recursive: true })
  const dependencies = { react: "19.2.8", "react-dom": "19.2.8" }
  const overrides = {}
  for (const name of packages) {
    if (packDirectory) copyCiPack(join(repository, "packages/@liquidify", name), join(fixture, "vendor"))
    else command(["pack", "--pack-destination", join(fixture, "vendor")], join(repository, "packages/@liquidify", name))
    const manifest = JSON.parse(readFileSync(join(repository, "packages/@liquidify", name, "package.json")))
    const tarball = `file:./vendor/liquidify-${name}-${manifest.version}.tgz`
    dependencies[`@liquidify/${name}`] = tarball
    if (name !== "react") overrides[`@liquidify/${name}`] = tarball
  }
  writeFileSync(
    join(fixture, "package.json"),
    JSON.stringify(
      { name: "figure-packed-regression", private: true, type: "module", dependencies, pnpm: { overrides } },
      null,
      2,
    ),
  )
  command(["install", "--ignore-workspace", "--ignore-scripts", "--no-frozen-lockfile"], fixture)
})

after(() => {
  if (!retained) rmSync(fixture, { recursive: true, force: true })
})

test("a packed Figure root import drops unrelated runtime code", async () => {
  const measurements = []
  for (const arm of ["baseline", "root", "subpath"]) {
    const code =
      arm === "baseline"
        ? 'import {createElement} from "react";export const Example=()=>createElement("figure",null,"Media")'
        : `import {createElement} from "react";import {Figure} from "@liquidify/react${arm === "subpath" ? "/figure" : ""}";export const Example=()=>createElement(Figure,{caption:"Caption"},"Media")`
    const result = await build({
      stdin: { contents: code, resolveDir: fixture, sourcefile: `${arm}.js` },
      bundle: true,
      minify: true,
      format: "esm",
      platform: "browser",
      external: ["react", "react-dom", "react/jsx-runtime"],
      write: false,
      metafile: true,
    })
    const output = result.outputFiles[0]
    const included = Object.values(result.metafile.outputs).flatMap((entry) =>
      Object.entries(entry.inputs)
        .filter(([, data]) => data.bytesInOutput > 0)
        .map(([path]) => path),
    )
    assert.equal(
      included.some((path) => /floating-ui|shiki/.test(path)),
      false,
      `${arm} retained an unrelated dependency`,
    )
    for (const marker of [
      "@liquidify/react/presentation-layers",
      "@liquidify/react/overlay-depth",
      "@liquidify/react/modal-isolation",
      "@liquidify/react/control-group-context",
      "@liquidify/react/adaptive-layout-context",
      "lq-popup",
      "lq-modal",
      "lq-sidebar",
      "lq-tabs",
    ]) {
      assert.equal(output.text.includes(marker), false, `${arm} retained ${marker}`)
    }
    if (arm !== "baseline") assert.match(output.text, /lq-figure/)
    measurements.push({ arm, bytes: output.contents.length, gzipBytes: gzipSync(output.contents).length, included })
  }
  writeFileSync(
    join(fixture, "bundle-measurements.json"),
    JSON.stringify(
      { bundler: "esbuild", reactExternal: true, gzip: "node:zlib gzipSync defaults", measurements },
      null,
      2,
    ),
  )
})

test("packed entries preserve static members, display names, contexts and Figure semantics", () => {
  writeFileSync(
    join(fixture, "contracts.mjs"),
    `
import assert from "node:assert/strict";
import {createElement as h,useRef} from "react";
import {renderToString} from "react-dom/server";
import * as root from "@liquidify/react";
import {Figure} from "@liquidify/react/figure";
import {ControlGroup} from "@liquidify/react/control-group";
import {Button} from "@liquidify/react/button";
import {AdaptiveLayoutProvider,useAdaptiveLayoutContext} from "@liquidify/react/navigation-split-view";
import {readFileSync} from "node:fs";
for (const [name,slots] of Object.entries({Form:["Section","Body","Header","Footer"],List:["Section","Item"],SegmentedControl:["Item"],Sidebar:["Header","Footer","Section","Group","Item"],Tabs:["Item"]})) {
  assert.equal(typeof root[name],"function"); for(const slot of slots)assert.equal(typeof root[name][slot],"function",name+"."+slot);
}
assert.equal(root.Form.displayName,"Form");assert.equal(root.Form.Body.displayName,"Form.Body");assert.equal(root.List.Item.displayName,"List.Item");assert.equal(root.Tabs.Item.displayName,"Tabs.Item");
for(const [Group,Child]of [[root.ControlGroup,Button],[ControlGroup,root.Button]])assert.match(renderToString(h(Group,{size:"small"},h(Child,{"aria-label":"Action"},"Action"))),/data-size="small"/);
function MixedProvider({Provider,Reader}) {
  const rootRef=useRef(null);
  const scrollRef=useRef(null);
  const layout=root.useNavigationSplitView({rootRef,scrollRef,topBar:{defaultState:"minimized"}});
  return h(Provider,layout,h(Reader,{expand:layout.expand}));
}
function RootReader({expand}){const layout=root.useAdaptiveLayoutContext();assert.equal(layout.topBarState,"minimized");assert.equal(layout.expand,expand);return h("span",null,"Root context")}
function SubReader({expand}){const layout=useAdaptiveLayoutContext();assert.equal(layout.topBarState,"minimized");assert.equal(layout.expand,expand);return h("span",null,"Subpath context")}
renderToString(h(MixedProvider,{Provider:root.AdaptiveLayoutProvider,Reader:SubReader}));renderToString(h(MixedProvider,{Provider:AdaptiveLayoutProvider,Reader:RootReader}));
for(const Component of [root.Figure,Figure]) {const html=renderToString(h(Component,{caption:"Caption"},"Media"));assert.match(html,/data-color="primary"/);assert.match(html,/data-wrap="breakWord"/);assert.match(html,/<figcaption/)}
const template=JSON.parse(readFileSync(new URL(import.meta.resolve("@liquidify/react/documentation/figure.json"))));assert.equal(template.schemaVersion,5);assert.equal(template.page.slug,"figure");assert.equal(template.page.status,"ready");assert.deepEqual(template.diagnostics,[]);
console.log("Packed static, context, Figure and documentation contracts passed");
`,
  )
  execFileSync(process.execPath, [join(fixture, "contracts.mjs")], { cwd: fixture, stdio: "pipe" })
})
