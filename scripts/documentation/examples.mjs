import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { build } from "esbuild"
import ts from "typescript-classic"
import { evidenceFor, hash, json, pageDirectory, readJson } from "./build.mjs"

export function checkExampleSource(root, code) {
  const file = resolve(root, ".cache/documentation/isolated-example.tsx")
  const options = {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    types: [],
    baseUrl: root,
    paths: {
      "@liquidify/react": ["packages/@liquidify/react/dist/index.d.ts"],
      react: ["packages/@liquidify/react/node_modules/@types/react/index.d.ts"],
      "react/*": ["packages/@liquidify/react/node_modules/@types/react/*"],
    },
  }
  const host = ts.createCompilerHost(options),
    original = host.getSourceFile.bind(host)
  host.getSourceFile = (path, languageVersion, ...rest) =>
    path === file
      ? ts.createSourceFile(file, code, languageVersion, true, ts.ScriptKind.TSX)
      : original(path, languageVersion, ...rest)
  const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram([file], options, host))
  if (diagnostics.length)
    throw new Error(
      ts.formatDiagnostics(diagnostics, {
        getCurrentDirectory: () => root,
        getCanonicalFileName: (f) => f,
        getNewLine: () => "\n",
      }),
    )
}
export async function compileExamples(root, payload, component, page) {
  const dir = pageDirectory(root, page.slug),
    reactRoot = resolve(root, "packages/@liquidify/react")
  const evidence = await evidenceFor(root, payload, component, page)
  const options = {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
    types: [],
    baseUrl: root,
    paths: {
      "@liquidify/react": ["packages/@liquidify/react/dist/index.d.ts"],
      "@liquidify/react/*": ["packages/@liquidify/react/dist/*.d.ts"],
      react: ["packages/@liquidify/react/node_modules/@types/react/index.d.ts"],
      "react/*": ["packages/@liquidify/react/node_modules/@types/react/*"],
      "react-dom/*": ["packages/@liquidify/react/node_modules/@types/react-dom/*"],
    },
  }
  const claimFile = resolve(root, ".cache/documentation", page.slug, "claims.ts")
  await mkdir(dirname(claimFile), { recursive: true })
  const claims = page.examples.flatMap((e) =>
    (e.claims ?? []).map(
      (claim, i) =>
        `const ${e.id.replaceAll("-", "_")}_${i}: NonNullable<React.ComponentProps<typeof ${component.name}>[${JSON.stringify(claim.prop)}]> = ${JSON.stringify(claim.value)};`,
    ),
  )
  await writeFile(
    claimFile,
    `import type * as React from 'react';\nimport { ${component.name} } from '@liquidify/react';\n${claims.join("\n")}\n`,
  )
  const program = ts.createProgram([...page.examples.map((e) => resolve(dir, e.source)), claimFile], options)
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
    const out = resolve(root, ".cache/documentation", page.slug, example.id)
    await rm(out, { recursive: true, force: true })
    await mkdir(out, { recursive: true })
    const source = resolve(dir, example.source),
      code = await readFile(source, "utf8")
    const result = await build({
      stdin: {
        contents: `import React from 'react';import {createRoot} from 'react-dom/client';import App from ${JSON.stringify(source)};import '@liquidify/react/styles.css';import ${JSON.stringify(resolve(root, "docs/component-documentation/preview.css"))};createRoot(document.getElementById('root')).render(<App/>);`,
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
          name: "liquidify-exports",
          setup(build) {
            build.onResolve({ filter: /^@liquidify\/react(?:\/.*)?$/ }, async ({ path }) => {
              const manifest = await readJson(resolve(reactRoot, "package.json"))
              const entry =
                manifest.exports[path === "@liquidify/react" ? "." : `.${path.slice("@liquidify/react".length)}`]
              if (!entry) throw new Error(`Unknown public export ${path}`)
              return { path: resolve(reactRoot, typeof entry === "string" ? entry : entry.import) }
            })
          },
        },
      ],
      define: { "process.env.NODE_ENV": '"production"' },
      logLevel: "silent",
    })
    const files = {}
    for (const file of result.outputFiles) {
      const name = file.path.split("/").at(-1)
      await writeFile(resolve(out, name), file.contents)
      files[name] = hash(file.contents)
    }
    const html = `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${page.title}: ${example.title}</title><link rel="stylesheet" href="./app.css"><script>const p=new URLSearchParams(location.search);document.documentElement.dataset.theme=p.get('theme')==='dark'?'dark':'light';document.documentElement.dataset.backdrop=p.get('backdrop')==='checkerboard'?'checkerboard':'plain';</script></head><body><div id="root"></div><script type="module" src="./app.js"></script></body></html>`
    await writeFile(resolve(out, "index.html"), html)
    files["index.html"] = hash(html)
    await writeFile(
      resolve(out, "receipt.json"),
      json({ schemaVersion: 1, evidence: evidence.fingerprint, source: hash(code), files }),
    )
  }
}
