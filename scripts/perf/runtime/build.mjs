import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "../../..")
const out = resolve(process.argv[2])
const packs = resolve(process.argv[3] ?? join(out, "packs"))
const site = join(out, "site")
const modules = join(out, "fixture/node_modules")
const vendors = join(repo, "node_modules/.pnpm/node_modules")
mkdirSync(site, { recursive: true })
mkdirSync(packs, { recursive: true })
const artifacts = {}
for (const name of ["tokens", "motion", "glass", "react"]) {
  const packed = join(packs, `liquidify-${name}-0.0.0.tgz`)
  if (!process.argv[3]) {
    execFileSync("pnpm", ["pack", "--pack-destination", packs], {
      cwd: join(repo, "packages/@liquidify", name),
      env: { ...process.env, npm_config_ignore_scripts: "true" },
      stdio: "inherit",
    })
  }
  const installed = join(modules, "@liquidify", name)
  mkdirSync(installed, { recursive: true })
  execFileSync("tar", ["-xzf", packed, "-C", installed, "--strip-components", "1"])
  artifacts[name] = createHash("sha256").update(readFileSync(packed)).digest("hex")
}
copyFileSync(join(here, "scene.jsx"), join(out, "fixture/scene.jsx"))
for (const mode of ["production", "profiling"]) {
  const result = await build({
    absWorkingDir: join(out, "fixture"),
    entryPoints: ["scene.jsx"],
    outfile: join(site, `${mode}.js`),
    bundle: true,
    minify: true,
    metafile: true,
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    nodePaths: [vendors],
    alias: mode === "profiling" ? { "react-dom/client": "react-dom/profiling" } : {},
    logLevel: "warning",
  })
  for (const name of Object.keys(artifacts)) {
    if (!Object.keys(result.metafile.inputs).some((path) => path.startsWith(`node_modules/@liquidify/${name}/`))) {
      throw new Error(`Missing packed input for ${name}`)
    }
  }
  writeFileSync(join(out, `${mode}-inputs.json`), JSON.stringify(result.metafile.inputs))
  writeFileSync(
    join(site, `${mode}.html`),
    `<!doctype html><meta charset=utf-8><link rel=stylesheet href="/${mode}.css"><main id="app"></main><script src="/${mode}.js"></script>`,
  )
}
writeFileSync(join(out, "artifacts.json"), JSON.stringify(artifacts, null, 2))
