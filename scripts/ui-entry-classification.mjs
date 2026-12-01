import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { componentFamilies } from "./metadata/component-families.mjs"

/** Public entry barrels/facades stay neutral; stateful family modules are explicit clients. */
export async function assertUiEntryBoundaries(packageRoot) {
  const manifest = JSON.parse(await readFile(resolve(packageRoot, "package.json"), "utf8"))
  const classified = new Map()
  for (const target of Object.values(manifest.exports)) {
    const runtime = typeof target === "object" ? target.import : undefined
    if (runtime?.endsWith(".js")) classified.set(runtime.replace("./dist/", "src/").replace(/\.js$/, ".ts"), "server")
  }
  for (const family of componentFamilies.filter((item) => item.packageName === manifest.name)) {
    const implementation =
      family.sourcePath ?? `packages/${manifest.name}/src/components/${family.slug}/${family.slug}.tsx`
    const source = implementation.split(`${manifest.name}/`)[1]
    classified.set(source, "client")
    for (const member of family.members) classified.set(member.sourcePath.split(`${manifest.name}/`)[1], "client")
    if (manifest.name === "@liquidify/react" && family.slug !== "app-bar")
      classified.set(`src/families/client/${family.slug}.ts`, "client")
  }
  for (const [path, expected] of classified) {
    const source = await readFile(resolve(packageRoot, path), "utf8")
    const actual = /^\s*["']use client["']/.test(source) ? "client" : "server"
    if (actual !== expected) throw new Error(`${manifest.name}/${path}: expected ${expected} boundary, found ${actual}`)
  }
}
