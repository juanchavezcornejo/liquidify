import { createHash } from "node:crypto"
import { lstat, readFile, realpath } from "node:fs/promises"
import { dirname, isAbsolute, relative, resolve, sep } from "node:path"
import { type Catalog, metadataSchema, type PackageMetadata, validateCatalog, verifyFingerprint } from "./catalog.js"

const names = ["tokens", "motion", "glass", "react"] as const

export { verifyFingerprint } from "./catalog.js"

// Start at the actual project or dependency. Never use NODE_PATH or the CLI's
// own dependencies. Only declared packages may be hoisted above the project.
async function findPackage(from: string, name: string, hoisted: boolean) {
  for (let dir = from; ; dir = dirname(dir)) {
    const path = resolve(dir, "node_modules", "@liquidify", name)
    try {
      await lstat(path)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
      if (!hoisted || dirname(dir) === dir) return
      continue
    }
    return realpath(path)
  }
}

async function readPackageFile(root: string, path: string) {
  const file = await realpath(resolve(root, path))
  const rel = relative(root, file)
  if (rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel))
    throw new Error("Metadata or artifact escapes package directory")
  return readFile(file)
}

async function readMetadata(root: string, name: string): Promise<PackageMetadata> {
  const manifest = JSON.parse((await readPackageFile(root, "package.json")).toString())
  const file = manifest.exports?.["./metadata.json"]
  if (typeof file !== "string" || !file.startsWith("./"))
    throw new Error(`@liquidify/${name}/metadata.json is unavailable. Install a metadata-enabled version.`)
  const value = JSON.parse((await readPackageFile(root, file)).toString())
  verifyFingerprint(value)
  const checked = metadataSchema.parse(value)
  if (
    manifest.name !== `@liquidify/${name}` ||
    manifest.name !== checked.package.name ||
    manifest.version !== checked.package.version
  )
    throw new Error(`Package identity mismatch: ${name}`)
  for (const [path, expected] of Object.entries(checked.artifacts)) {
    if (
      createHash("sha256")
        .update(await readPackageFile(root, path))
        .digest("hex") !== expected
    )
      throw new Error(`Stale installed artifact: ${name}/${path}`)
  }
  return value
}

export async function loadCatalog(options: { project?: string; bundled?: boolean }): Promise<Catalog> {
  if (Boolean(options.project) === Boolean(options.bundled))
    throw new Error("Choose exactly one of --project <directory> or --bundled")
  if (options.bundled)
    return validateCatalog(JSON.parse(await readFile(new URL("../dist/catalog.json", import.meta.url), "utf8")))

  let project: string
  const declared = new Map<string, "required" | "optional">()
  try {
    project = await realpath(options.project ?? "")
    const manifest = JSON.parse(await readFile(resolve(project, "package.json"), "utf8"))
    for (const name of names) {
      const key = `@liquidify/${name}`
      const optional = Object.hasOwn(manifest.optionalDependencies ?? {}, key)
      const peer = Object.hasOwn(manifest.peerDependencies ?? {}, key)
      // optionalDependencies overrides a duplicate dependencies entry. An
      // optional peer alone cannot weaken a separate required dependency.
      const required =
        (Object.hasOwn(manifest.dependencies ?? {}, key) && !optional) ||
        Object.hasOwn(manifest.devDependencies ?? {}, key) ||
        (peer && manifest.peerDependenciesMeta?.[key]?.optional !== true)
      if (required) declared.set(name, "required")
      else if (optional || peer) declared.set(name, "optional")
    }
  } catch {
    throw new Error("Project package.json is unavailable; choose an installed project or --bundled")
  }
  const visited = new Set<string>()
  const packages = new Map<string, PackageMetadata>()
  async function visit(from: string, name: string, mode: "required" | "optional" | "local") {
    const root = await findPackage(from, name, mode !== "local")
    if (!root) {
      if (mode === "required")
        throw new Error(`@liquidify/${name}/metadata.json is unavailable in ${from}. Install the matching package.`)
      return
    }
    const key = `${name}:${root}`
    if (visited.has(key)) return
    visited.add(key)
    const item = await readMetadata(root, name)
    const existing = packages.get(name)
    if (existing) {
      if (existing.fingerprint !== item.fingerprint) throw new Error(`Incompatible @liquidify/${name} installations`)
      return
    }
    packages.set(name, item)
    for (const dependency of names) {
      if (dependency === name) continue
      const needed = Object.hasOwn(item.dependencies, `@liquidify/${dependency}`)
      if (needed) await visit(root, dependency, "required")
      else if (name === "react" && !packages.has(dependency)) await visit(root, dependency, "local")
    }
  }
  for (const name of names) await visit(project, name, declared.get(name) ?? "local")
  if (!packages.size)
    throw new Error(
      "No Liquidify runtime packages found. Install @liquidify/react or @liquidify/tokens, or choose --bundled explicitly.",
    )
  return validateCatalog(names.flatMap((name) => packages.get(name) ?? []))
}
