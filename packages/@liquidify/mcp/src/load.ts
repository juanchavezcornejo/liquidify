import { createHash } from "node:crypto"
import { readFile, realpath } from "node:fs/promises"
import { createRequire } from "node:module"
import { dirname, isAbsolute, relative, resolve } from "node:path"
import { type Catalog, validateCatalog, verifyFingerprint } from "./catalog.js"

const names = ["tokens", "motion", "glass", "react"] as const

export { verifyFingerprint } from "./catalog.js"
export async function loadCatalog(options: { project?: string; bundled?: boolean }): Promise<Catalog> {
  if (Boolean(options.project) === Boolean(options.bundled))
    throw new Error("Choose exactly one of --project <directory> or --bundled")
  if (options.bundled) {
    const input = JSON.parse(await readFile(new URL("../dist/catalog.json", import.meta.url), "utf8"))
    for (const value of input) verifyFingerprint(value)
    return validateCatalog(input)
  }
  let projectManifest: {
    dependencies?: Record<string, string>
    devDependencies?: Record<string, string>
    peerDependencies?: Record<string, string>
  }
  try {
    projectManifest = JSON.parse(await readFile(resolve(options.project ?? "", "package.json"), "utf8"))
  } catch {
    throw new Error("Project package.json is unavailable; choose an installed project or --bundled")
  }
  const require = createRequire(resolve(options.project ?? "", "package.json"))
  const metadata = []
  for (const name of names) {
    let file: string
    try {
      file = require.resolve(`@liquidify/${name}/metadata.json`)
    } catch {
      try {
        const packageName = `@liquidify/${name}`
        if (
          packageName in
          { ...projectManifest.dependencies, ...projectManifest.devDependencies, ...projectManifest.peerDependencies }
        )
          throw new Error("Declared package metadata is unavailable")
        // pnpm keeps React's transitive dependencies beside its physical package.
        // Resolve from that installed package only; never use bundled fallbacks.
        const fromReact = createRequire(require.resolve("@liquidify/react/metadata.json"))
        file = fromReact.resolve(`${packageName}/metadata.json`)
      } catch {
        throw new Error(
          `@liquidify/${name}/metadata.json is unavailable in ${options.project}; install a metadata-enabled package set, or use --bundled explicitly`,
        )
      }
    }
    const actual = await realpath(file)
    const root = dirname(dirname(actual))
    const manifest = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"))
    const value = JSON.parse(await readFile(actual, "utf8"))
    verifyFingerprint(value)
    if (manifest.name !== `@liquidify/${name}` || manifest.version !== value.package.version)
      throw new Error(`Package identity mismatch: ${name}`)
    for (const [path, expected] of Object.entries(value.artifacts as Record<string, string>)) {
      const target = await realpath(resolve(root, path))
      const rel = relative(root, target)
      if (rel.startsWith("..") || isAbsolute(rel)) throw new Error("Metadata artifact escapes package directory")
      if (
        createHash("sha256")
          .update(await readFile(target))
          .digest("hex") !== expected
      )
        throw new Error(`Stale installed artifact: ${name}/${path}`)
    }
    metadata.push(value)
  }
  return validateCatalog(metadata)
}
