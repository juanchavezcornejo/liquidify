#!/usr/bin/env node
// LQ-516 · codemod runner. Usage:
//   pnpm codemod <name> [--write] <file...>
//   node scripts/codemods/run.mjs glassroot-to-material --write src/App.tsx
// Without --write it is a dry run (prints the files that would change).
import { readFileSync, writeFileSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { codemods } from "./codemods.mjs"

function main(argv) {
  const name = argv[0]
  const write = argv.includes("--write")
  const files = argv.slice(1).filter((a) => a !== "--write")

  const fn = codemods[name]
  if (!fn) {
    console.error(`unknown codemod "${name ?? ""}". available: ${Object.keys(codemods).join(", ")}`)
    process.exit(2)
  }

  let changed = 0
  for (const file of files) {
    const before = readFileSync(file, "utf8")
    const after = fn(before)
    if (after === before) continue
    changed++
    if (write) writeFileSync(file, after)
    console.log(`${write ? "rewrote" : "would rewrite"} ${file}`)
  }
  console.log(`${name}: ${changed} file(s) ${write ? "rewritten" : "to change"} (${files.length} scanned)`)
}

// CLI only — never executes when imported (or discovered by the test runner).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2))
}
