#!/usr/bin/env node
import { serveStdio } from "@modelcontextprotocol/server/stdio"
import { loadCatalog } from "./load.js"
import { createLiquidifyMcpServer } from "./server.js"

const args = process.argv.slice(2)
try {
  if (args.length === 1 && args[0] === "--help")
    process.stdout.write(
      "liquidify-mcp --project <directory> | --bundled\nRead-only Liquidify MCP server. No network or project writes.\n",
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
    serveStdio(() => createLiquidifyMcpServer(catalog))
  }
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
}
