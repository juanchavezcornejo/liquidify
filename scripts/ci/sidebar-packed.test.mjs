// Mutation-Probe: removing the scoped CSS export or the JSDoc Item name breaks a real packed consumer.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { after, before, test } from "node:test"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"
import ts from "typescript-classic"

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
  command(["--filter", "@liquidify/react...", "build"], repository)
  mkdirSync(join(fixture, "vendor"), { recursive: true })
  const dependencies = { react: "19.2.8", "react-dom": "19.2.8" }
  const overrides = {}
  for (const name of ["tokens", "motion", "glass", "react"]) {
    const directory = join(repository, "packages/@liquidify", name)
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
