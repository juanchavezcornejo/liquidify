#!/usr/bin/env node
import { readFile } from "node:fs/promises"
import { serveStdio } from "@modelcontextprotocol/server/stdio"
import { createDocumentation } from "./catalog.js"
import { loadCatalog } from "./load.js"
import { createLiquidifyMcpServer } from "./server.js"

const args = process.argv.slice(2)
try {
  if (args.length === 1 && args[0] === "--help")
    process.stdout.write(
      "liquidify-mcp --project <directory> | --bundled\nProject mode reads installed Liquidify packages, including partial installs. Bundled mode explores an offline snapshot. No network or project writes.\n",
    )
  else {
    const options =
      args.length === 1 && args[0] === "--bundled"
        ? { bundled: true }
        : args.length === 2 && args[0] === "--project"
          ? { project: args[1] }
          : null
    if (!options) throw new Error("Usage: liquidify-mcp --project <directory> | --bundled")
    const catalog = await loadCatalog(options)
    const snapshot = JSON.parse(await readFile(new URL("../dist/documentation.json", import.meta.url), "utf8"))
    const documentation = createDocumentation(catalog, snapshot)
    serveStdio(() => createLiquidifyMcpServer(catalog, documentation))
  }
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
}
