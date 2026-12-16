import { copyFile, readFile, writeFile, chmod } from "node:fs/promises"
const metadata = await Promise.all(
  ["tokens", "motion", "glass", "react"].map(async (name) =>
    JSON.parse(await readFile(new URL(`../../${name}/dist/metadata.json`, import.meta.url), "utf8")),
  ),
)
await writeFile(new URL("../dist/catalog.json", import.meta.url), JSON.stringify(metadata) + "\n")
await chmod(new URL("../dist/cli.js", import.meta.url), 0o755)

await copyFile(
  new URL("../documentation.json", import.meta.url),
  new URL("../dist/documentation.json", import.meta.url),
)
