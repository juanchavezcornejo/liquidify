import { copyFileSync, readFileSync } from "node:fs"
import { join } from "node:path"

// biome-ignore lint/suspicious/noUndeclaredEnvVars: CI downloads current-run packs outside the workspace.
export const packDirectory = process.env.LQ_CI_PACKS

export function copyCiPack(packageRoot, destination) {
  const { name, version } = JSON.parse(readFileSync(join(packageRoot, "package.json")))
  const file = `${name.slice(1).replace("/", "-")}-${version}.tgz`
  copyFileSync(join(packDirectory, file), join(destination, file))
}
