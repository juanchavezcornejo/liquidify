import { copyFile, mkdir } from "node:fs/promises"
import { resolve } from "node:path"

const repositoryRoot = resolve(import.meta.dirname, "../..")
const packageRoot = resolve(repositoryRoot, "packages/@liquidify/glass")
const outputDirectory = resolve(packageRoot, "dist")

await mkdir(outputDirectory, { recursive: true })
await Promise.all([
  copyFile(resolve(packageRoot, "src/glass.css"), resolve(outputDirectory, "glass.css")),
  copyFile(
    resolve(packageRoot, "src/layers/generated/material-tokens.generated.css"),
    resolve(outputDirectory, "material-tokens.css"),
  ),
])
