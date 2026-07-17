#!/usr/bin/env node

import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const outputPath = resolve(repositoryRoot, "apps/site/lib/generated/sandpack-button.json")

async function read(relativePath) {
  return readFile(resolve(repositoryRoot, relativePath), "utf8")
}

const [button, glass, motion, styles] = await Promise.all([
  read("packages/@liquidify/react/dist/entries/button.js"),
  read("packages/@liquidify/glass/dist/index.js"),
  read("packages/@liquidify/motion/dist/index.js"),
  read("packages/@liquidify/react/dist/index.css"),
])

const files = {
  "/node_modules/@liquidify/react/package.json": JSON.stringify({
    name: "@liquidify/react",
    type: "module",
    exports: { ".": "./index.js", "./styles.css": "./styles.css" },
  }),
  "/node_modules/@liquidify/react/index.js": button,
  "/node_modules/@liquidify/react/styles.css": styles,
  "/node_modules/@liquidify/glass/package.json": JSON.stringify({
    name: "@liquidify/glass",
    type: "module",
    exports: { ".": "./index.js" },
  }),
  "/node_modules/@liquidify/glass/index.js": glass,
  "/node_modules/@liquidify/motion/package.json": JSON.stringify({
    name: "@liquidify/motion",
    type: "module",
    exports: { ".": "./index.js" },
  }),
  "/node_modules/@liquidify/motion/index.js": motion,
}

await mkdir(dirname(outputPath), { recursive: true })
await writeFile(outputPath, `${JSON.stringify(files, null, 2)}\n`, "utf8")
console.log(`Generated workspace-backed Sandpack dependency (${Object.keys(files).length} files).`)
