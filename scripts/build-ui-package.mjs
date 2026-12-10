import { cp, mkdir, readdir, readFile, rm } from "node:fs/promises"
import { dirname, extname, join, relative, resolve } from "node:path"
import { build } from "esbuild"
import { assertUiEntryBoundaries } from "./ui-entry-classification.mjs"

// Preserve the module graph: a server facade must import, rather than inline,
// client references. One emitted module also keeps contexts and descriptor
// components identical when consumers mix aggregate and subpath imports.
const root = process.cwd()
const source = resolve(root, "src")
const output = resolve(root, "dist")
await assertUiEntryBoundaries(root)
async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  return (
    await Promise.all(
      entries.map(async (entry) => {
        if (["__tests__", "__snapshots__", "story-kit", "test-utils"].includes(entry.name)) return []
        const path = join(directory, entry.name)
        return entry.isDirectory() ? files(path) : [path]
      }),
    )
  ).flat()
}
const runtime = (await files(source)).filter(
  (path) => !/\.(?:test|spec|stories|e2e)\.[cm]?[jt]sx?$/.test(path) && !path.endsWith(".d.ts"),
)
const entries = runtime.filter((path) => /\.[cm]?[jt]sx?$/.test(path))
const known = new Set(entries)
await rm(output, { recursive: true, force: true })
await build({
  entryPoints: entries,
  outbase: source,
  outdir: output,
  bundle: false,
  format: "esm",
  target: "es2022",
  jsx: "automatic",
  sourcemap: true,
  plugins: [
    {
      name: "explicit-runtime-extensions",
      setup(builder) {
        builder.onLoad({ filter: /\.[cm]?[jt]sx?$/ }, async ({ path }) => {
          let contents = (await readFile(path, "utf8")).replace(
            /((?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["'])(\.\.?\/[^"']+)(["'])/g,
            (match, before, specifier, after) => {
              if (extname(specifier)) return match
              const base = resolve(dirname(path), specifier)
              const suffix = [".ts", ".tsx", "/index.ts", "/index.tsx"].find((value) => known.has(base + value))
              return suffix ? `${before}${specifier}${suffix.startsWith("/") ? "/index.js" : ".js"}${after}` : match
            },
          )
          // Existing entries expose styles through explicit CSS imports, as the
          // previous bundler did. AppBar additionally loads its complete family
          // stylesheet when imported through its dedicated composition subpath.
          if (relative(source, path) !== "entries/app-bar.ts")
            contents = contents.replace(/^import\s*["'][^"']+\.css["'];?\s*$/gm, "")
          return { contents, loader: path.endsWith("x") ? "tsx" : "ts" }
        })
      },
    },
  ],
})
for (const path of runtime.filter((path) => path.endsWith(".css") || path === resolve(source, "icon-provenance.tsv"))) {
  const destination = resolve(output, relative(source, path))
  await mkdir(dirname(destination), { recursive: true })
  await cp(path, destination)
}
console.log(`Built ${entries.length} shared runtime modules with source client boundaries`)
