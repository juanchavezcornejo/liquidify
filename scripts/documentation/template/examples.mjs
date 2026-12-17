import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import { build } from "esbuild"
import ts from "typescript-classic"
import { hash, json } from "../build.mjs"
import { prepareTemplate } from "./build.mjs"

export async function compileTemplateExamples(ctx, component, page) {
  const prepared = await prepareTemplate(ctx, component, page)
  const { root } = ctx,
    { dir, examples, evidence } = prepared
  page = prepared.page
  const reactRoot = resolve(root, "packages/@liquidify/react")
  // Examples may compose public providers (for example Material) with a
  // component. Resolve every matching runtime package from its actual exports,
  // rather than relying on a root node_modules workspace link that pnpm omits.
  const exportedTypes = {}
  for (const name of ["tokens", "motion", "glass", "react"]) {
    const packageRoot = resolve(root, "packages/@liquidify", name)
    const manifest = JSON.parse(await readFile(resolve(packageRoot, "package.json"), "utf8"))
    for (const [subpath, target] of Object.entries(manifest.exports)) {
      if (typeof target !== "object" || !target.types) continue
      exportedTypes[subpath === "." ? manifest.name : `${manifest.name}/${subpath.slice(2)}`] = [
        resolve(packageRoot, target.types),
      ]
    }
  }
  const options = {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    allowImportingTsExtensions: true,
    resolveJsonModule: true,
    allowJs: true,
    checkJs: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    types: [],
    baseUrl: root,
    paths: {
      ...exportedTypes,
      react: ["packages/@liquidify/react/node_modules/@types/react/index.d.ts"],
      "react/*": ["packages/@liquidify/react/node_modules/@types/react/*"],
      "react-dom": ["packages/@liquidify/react/node_modules/@types/react-dom/index.d.ts"],
      "react-dom/*": ["packages/@liquidify/react/node_modules/@types/react-dom/*"],
    },
  }
  // Validate the actual render contract, not only each module in isolation.
  // A module can type-check yet export a number or a component requiring props.
  const entry = resolve(dir, "__liquidify_template_examples__.tsx")
  const source = page.examples
    .map(
      (example, index) =>
        `import Example${index} from ${JSON.stringify(`./${example.source}`)};\nconst rendered${index} = <Example${index}/>;`,
    )
    .join("\n")
  const host = ts.createCompilerHost(options)
  const getSourceFile = host.getSourceFile.bind(host)
  host.getSourceFile = (file, languageVersion, onError, shouldCreateNewSourceFile) =>
    file === entry
      ? ts.createSourceFile(file, source, languageVersion, true, ts.ScriptKind.TSX)
      : getSourceFile(file, languageVersion, onError, shouldCreateNewSourceFile)
  const program = ts.createProgram([...page.examples.map((e) => resolve(dir, e.source)), entry], options, host)
  const errors = ts.getPreEmitDiagnostics(program)
  if (errors.length)
    throw new Error(
      ts.formatDiagnosticsWithColorAndContext(errors, {
        getCurrentDirectory: () => root,
        getCanonicalFileName: (f) => f,
        getNewLine: () => "\n",
      }),
    )
  for (const example of page.examples) {
    const out = resolve(root, ".cache/documentation-templates", page.slug, example.id)
    await rm(out, { recursive: true, force: true })
    await mkdir(out, { recursive: true })
    const result = await build({
      absWorkingDir: root,
      stdin: {
        contents: `import React from 'react';import {createRoot} from 'react-dom/client';import App from ${JSON.stringify(resolve(dir, example.source))};import '@liquidify/react/styles.css';createRoot(document.getElementById('root')).render(<App/>);`,
        resolveDir: reactRoot,
        loader: "tsx",
      },
      bundle: true,
      write: false,
      outfile: resolve(out, "app.js"),
      format: "esm",
      platform: "browser",
      jsx: "automatic",
      nodePaths: [resolve(reactRoot, "node_modules"), resolve(root, "node_modules")],
      plugins: [
        {
          name: "matching-liquidify-exports",
          setup(builder) {
            builder.onResolve({ filter: /^@liquidify\/react(?:\/.*)?$/ }, async ({ path }) => {
              const manifest = JSON.parse(await readFile(resolve(reactRoot, "package.json"), "utf8"))
              const entry =
                manifest.exports[path === "@liquidify/react" ? "." : `.${path.slice("@liquidify/react".length)}`]
              if (!entry) throw new Error(`Unknown public export: ${path}`)
              return { path: resolve(reactRoot, typeof entry === "string" ? entry : entry.import) }
            })
          },
        },
      ],
      define: { "process.env.NODE_ENV": '"production"' },
      logLevel: "silent",
    })
    const files = {}
    for (const output of result.outputFiles) {
      const name = output.path.split("/").at(-1)
      // esbuild can leave indentation on empty lines in multiline CSS values.
      const contents = name.endsWith(".css") ? output.text.replace(/^[ \t]+(?=\r?$)/gm, "") : output.contents
      await writeFile(resolve(out, name), contents)
      files[name] = hash(contents)
    }
    const title = `${component.name}: ${example.title}`
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
    const html = `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><link rel="stylesheet" href="./app.css"><script>document.documentElement.dataset.theme=new URLSearchParams(location.search).get('theme')==='dark'?'dark':'light';</script></head><body><div id="root"></div><script type="module" src="./app.js"></script></body></html>`
    await writeFile(resolve(out, "index.html"), html)
    files["index.html"] = hash(html)
    await writeFile(
      resolve(out, "receipt.json"),
      json({
        format: "liquidify-template-example",
        schemaVersion: 1,
        evidence: evidence.fingerprint,
        source: examples[example.id].sha256,
        files,
      }),
    )
  }
  return prepared
}
