// Mutation-Probe: case-sensitive target checks or a missing children role break packed browser/metadata assertions.

import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { once } from "node:events"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { after, before, test } from "node:test"
import { fileURLToPath } from "node:url"
import { chromium } from "@playwright/test"
import { build } from "esbuild"
import ts from "typescript-classic"
import { copyCiPack, packDirectory } from "./ci-packs.mjs"

const repository = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
// biome-ignore lint/suspicious/noUndeclaredEnvVars: retain a caller-owned fixture for production browser verification.
const retained = process.env.LIQUIDIFY_SIDEBAR_FIXTURE
const fixture = retained ? resolve(retained) : mkdtempSync(join(tmpdir(), "liquidify-sidebar-packed-"))
const command = (args, cwd) => {
  try {
    return execFileSync("corepack", ["pnpm", ...args], { cwd, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 })
  } catch (error) {
    process.stderr.write(error.stdout ?? "")
    process.stderr.write(error.stderr ?? "")
    throw new Error(`pnpm ${args.join(" ")} failed (exit ${error.status})`)
  }
}

before(() => {
  // Build only the repository running this test. Audit/remediation runs invoke
  // it from their disposable snapshot, never from the original checkout.
  if (!packDirectory) command(["exec", "turbo", "run", "build", "--filter=@liquidify/react..."], repository)
  mkdirSync(join(fixture, "vendor"), { recursive: true })
  const dependencies = { react: "19.2.8", "react-dom": "19.2.8" }
  const overrides = {}
  for (const name of ["tokens", "motion", "glass", "react"]) {
    const directory = join(repository, "packages/@liquidify", name)
    if (packDirectory) copyCiPack(directory, join(fixture, "vendor"))
    else
      execFileSync("corepack", ["pnpm", "pack", "--pack-destination", join(fixture, "vendor")], {
        cwd: directory,
        encoding: "utf8",
        maxBuffer: 32 * 1024 * 1024,
        // The matching dependency-ordered build above already ran.
        env: { ...process.env, npm_config_ignore_scripts: "true" },
      })
    const manifest = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"))
    const tarball = `file:./vendor/liquidify-${name}-${manifest.version}.tgz`
    dependencies[`@liquidify/${name}`] = tarball
    if (name !== "react") overrides[`@liquidify/${name}`] = tarball
  }
  writeFileSync(
    join(fixture, "package.json"),
    JSON.stringify(
      {
        name: "sidebar-packed-regression",
        private: true,
        type: "module",
        packageManager: "pnpm@9.15.9",
        dependencies,
        devDependencies: { "@types/react": "19.2.17", "@types/react-dom": "19.2.3" },
        pnpm: { overrides },
      },
      null,
      2,
    ),
  )
  command(["install", "--ignore-workspace", "--ignore-scripts", "--no-frozen-lockfile"], fixture)
})

after(() => {
  if (!retained) rmSync(fixture, { recursive: true, force: true })
})

test("the packed public Sidebar stylesheet bundles its visual dependencies", async () => {
  writeFileSync(
    join(fixture, "resolve-css.mjs"),
    'console.log(import.meta.resolve("@liquidify/react/sidebar/styles.css"))\n',
  )
  const cssUrl = execFileSync(process.execPath, [join(fixture, "resolve-css.mjs")], {
    cwd: fixture,
    encoding: "utf8",
  }).trim()
  assert.ok(readFileSync(new URL(cssUrl), "utf8").includes(".lq-sidebar"))
  const result = await build({
    stdin: {
      contents: 'import "@liquidify/react/sidebar/styles.css"',
      resolveDir: fixture,
      sourcefile: "sidebar-consumer.js",
    },
    bundle: true,
    minify: true,
    outdir: join(fixture, "bundled"),
    write: false,
  })
  const css = result.outputFiles.find((file) => file.path.endsWith(".css"))?.text
  assert.ok(css, "The public import must produce a stylesheet")
  for (const selector of [".lq-sidebar", ".lq-button", ".lq-icon", ".lq-text", ".lq-sidebar-group-content[hidden]"])
    assert.ok(css.includes(selector), `Missing composed dependency: ${selector}`)
})

test("the real Sidebar JSDoc example compiles against packed declarations and unnamed selection items fail", () => {
  const file = join(repository, "packages/@liquidify/react/src/components/sidebar/sidebar.tsx")
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const declaration = source.statements.find(
    (statement) =>
      ts.isVariableStatement(statement) &&
      statement.declarationList.declarations.some((item) => item.name.getText(source) === "Sidebar"),
  )
  assert.ok(declaration, "Sidebar export must exist")
  const example = ts.getJSDocTags(declaration).find((tag) => tag.tagName.text === "example")
  assert.equal(typeof example?.comment, "string", "The public Sidebar example must be extractable")
  const snippet = example.comment.match(/```tsx\s*([\s\S]*?)```/)?.[1]
  assert.ok(snippet, "The JSDoc example must contain a TSX block")
  const positive = join(fixture, "jsdoc-example.tsx")
  const negative = join(fixture, "unnamed-selection.tsx")
  writeFileSync(positive, `import {Sidebar} from "@liquidify/react"\nconst Example = () => (\n${snippet}\n)\n`)
  writeFileSync(
    negative,
    'import {Sidebar} from "@liquidify/react/sidebar"\nconst Invalid = <Sidebar.Item value="all">All items</Sidebar.Item>\n',
  )
  const options = {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    types: ["react"],
    typeRoots: [join(fixture, "node_modules/@types")],
  }
  const diagnostics = (path) => ts.getPreEmitDiagnostics(ts.createProgram([path], options))
  const valid = diagnostics(positive)
  assert.deepEqual(
    valid.map((item) => ts.flattenDiagnosticMessageText(item.messageText, "\n")),
    [],
  )
  const invalid = diagnostics(negative)
  assert.equal(invalid.length, 1)
  assert.equal(invalid[0].code, 2322)
  assert.match(ts.flattenDiagnosticMessageText(invalid[0].messageText, "\n"), /aria-label/)
})

test("packed declarations and metadata retain the Sidebar.Item children role", () => {
  const reactPackage = join(fixture, "node_modules/@liquidify/react")
  const declaration = readFileSync(join(reactPackage, "dist/components/sidebar/sidebar.d.ts"), "utf8")
  assert.match(declaration, /children role: `label`/)
  const metadata = JSON.parse(readFileSync(join(reactPackage, "dist/metadata.json"), "utf8"))
  const item = metadata.components
    .find((component) => component.name === "Sidebar")
    .linkedComponents.find((member) => member.member === "Item")
  assert.ok(item, "Sidebar.Item must remain a public callable member")
  assert.match(
    item.props.find((prop) => prop.name === "children")?.description ?? "",
    /visible item label and its accessible name/,
  )
  const documentation = JSON.parse(
    readFileSync(join(reactPackage, "dist/documentation/templates/sidebar.json"), "utf8"),
  )
  assert.match(
    documentation.linkedComponents
      .find((member) => member.member === "Item")
      .props.find((prop) => prop.name === "children")?.description ?? "",
    /visible item label and its accessible name/,
  )
})

test("packed Sidebar.Item links preserve native target navigation, selection and relations", async () => {
  const outputDirectory = join(fixture, "browser")
  const targets = ["_self", "_SELF", "_SeLf", "_blank", "_BLANK", "_BlAnK", "Reports", "reports", "_blanK"]
  await build({
    stdin: {
      contents: `
        import {createElement as h,useState} from "react";
        import {createRoot} from "react-dom/client";
        import {Sidebar} from "@liquidify/react";
        import "@liquidify/react/sidebar/styles.css";
        const targets=${JSON.stringify(targets)};
        window.selectionRequests=[];
        function App(){
          const [value,setValue]=useState("initial");
          return h(Sidebar,{"aria-label":"Packed navigation",value,onChange:next=>{window.selectionRequests.push(next);setValue(next)}},
            ...targets.map((target,index)=>h(Sidebar.Item,{key:target,value:String(index),href:"#destination-"+index,target,rel:"external author","data-testid":"target-"+index},target)),
            h(Sidebar.Item,{value:"disabled",href:"#disabled",target:"_SELF",disabled:true,"data-testid":"disabled"},"Disabled"));
        }
        createRoot(document.getElementById("root")).render(h(App));
      `,
      resolveDir: fixture,
      sourcefile: "sidebar-targets.js",
    },
    bundle: true,
    minify: true,
    format: "esm",
    outdir: outputDirectory,
    entryNames: "consumer",
    define: { "process.env.NODE_ENV": '"production"' },
  })
  const files = new Map([
    [
      "/",
      [
        "text/html",
        Buffer.from(
          '<!doctype html><html lang="en"><title>Sidebar targets</title><link rel="stylesheet" href="/consumer.css"><div id="root"></div><script type="module" src="/consumer.js"></script></html>',
        ),
      ],
    ],
    ["/consumer.js", ["text/javascript", readFileSync(join(outputDirectory, "consumer.js"))]],
    ["/consumer.css", ["text/css", readFileSync(join(outputDirectory, "consumer.css"))]],
  ])
  const server = createServer((request, response) => {
    const file = files.get(new URL(request.url, "http://localhost").pathname)
    if (!file) return response.writeHead(404).end()
    response.writeHead(200, { "Content-Type": file[0] }).end(file[1])
  })
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  let browser
  try {
    browser = await chromium.launch()
    const page = await browser.newPage()
    const errors = []
    page.on("pageerror", (error) => errors.push(error.message))
    const url = `http://127.0.0.1:${server.address().port}/`
    for (const [index, target] of targets.entries()) {
      await page.goto(url)
      const link = page.getByTestId(`target-${index}`)
      await link.waitFor()
      assert.equal(await link.getAttribute("target"), target)
      if (index < 3) {
        await link.focus()
        await page.keyboard.press("Enter")
        await page.waitForURL(`${url}#destination-${index}`)
        assert.deepEqual(await page.evaluate(() => window.selectionRequests), [String(index)])
        assert.equal(await link.getAttribute("aria-current"), "page")
        await link.click()
        assert.deepEqual(await page.evaluate(() => window.selectionRequests), [String(index)])
      } else if (index < 6) {
        assert.equal(await link.getAttribute("rel"), "external author noopener noreferrer")
        const [popup] = await Promise.all([page.waitForEvent("popup"), link.click()])
        await popup.waitForLoadState("domcontentloaded")
        assert.equal(new URL(popup.url()).hash, `#destination-${index}`)
        assert.deepEqual(await page.evaluate(() => window.selectionRequests), [])
        assert.equal(await link.getAttribute("aria-current"), null)
        await popup.close()
      } else {
        assert.equal(await link.getAttribute("rel"), "external author")
      }
    }
    await page.goto(url)
    const disabled = page.getByTestId("disabled")
    await disabled.focus()
    await page.keyboard.press("Enter")
    assert.equal(page.url(), url)
    assert.deepEqual(await page.evaluate(() => window.selectionRequests), [])
    assert.ok(await page.getByTestId("target-0").evaluate((node) => getComputedStyle(node).display !== "inline"))
    assert.deepEqual(errors, [])
  } finally {
    await browser?.close()
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  }
})
