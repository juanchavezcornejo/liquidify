import { globSync, readFileSync, statSync } from "node:fs"
import { isAbsolute, relative, resolve } from "node:path"

import { validatePackageDescription } from "../check-package-description.mjs"

export function validatePackedTargets(root, manifest) {
  validatePackageDescription(manifest)
  const targets = []
  const collect = (value) => {
    if (typeof value === "string") targets.push(value)
    else if (value && typeof value === "object") Object.values(value).forEach(collect)
  }
  collect(manifest.exports)
  const binaries = Object.values(typeof manifest.bin === "string" ? { default: manifest.bin } : (manifest.bin ?? {}))
  for (const target of [...targets, ...binaries]) {
    const file = resolve(root, target)
    const rel = relative(root, file)
    if (rel.startsWith("..") || isAbsolute(rel)) throw new Error(`Packed target escapes package: ${target}`)
    if (target.includes("*")) {
      const matches = globSync(target, { cwd: root })
      if (!matches.length) throw new Error(`Packed wildcard export has no targets: ${target}`)
      for (const match of matches)
        if (!statSync(resolve(root, match)).isFile()) throw new Error(`Packed wildcard target is not a file: ${match}`)
      continue
    }
    if (!statSync(file).isFile()) throw new Error(`Packed target is not a file: ${target}`)
    if (binaries.includes(target)) {
      if (!(statSync(file).mode & 0o111)) throw new Error(`Packed executable lacks executable permission: ${target}`)
      if (!readFileSync(file, "utf8").startsWith("#!/usr/bin/env node"))
        throw new Error(`Packed executable lacks a Node shebang: ${target}`)
    }
  }
}
