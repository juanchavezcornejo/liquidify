import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"

export function validatePackageDescription(manifest) {
  if (/\bADR[\s_-]*\d+\b/i.test(manifest.description ?? "")) {
    throw new Error(`${manifest.name}: remove internal ADR references from the public npm description`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const manifest = JSON.parse(readFileSync("package.json", "utf8"))
  validatePackageDescription(manifest)
}
