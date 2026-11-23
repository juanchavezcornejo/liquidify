import {
  createMcpHandler,
  hostHeaderValidationResponse,
  McpServer,
  originValidationResponse,
} from "@modelcontextprotocol/server"
import { type Catalog, queryCatalog, resultSchemas, type ToolName, toolSchemas, validateCatalog } from "./catalog.js"

export { loadCatalog } from "./load.js"

const descriptions: Record<ToolName, string> = {
  list_components: "Discover Liquidify components with compact, paginated results.",
  get_component: "Read an installed component contract before composing its props.",
  get_package: "Read package exports, version, and a page of public symbols.",
  get_example: "Retrieve one complete, type-checked example by its identifier.",
  get_tokens: "Find exported design token values by name.",
  search_docs: "Search packaged Liquidify guidance; retrieve full text with get_doc.",
  get_doc: "Retrieve one packaged guidance document by identifier.",
}
export function createLiquidifyMcpServer(input: Catalog) {
  const catalog = validateCatalog(input)
  const server = new McpServer(
    { name: "liquidify", version: "0.0.0" },
    {
      instructions:
        "Read-only Liquidify contracts. Discover first, then fetch precise contracts. Check provenance against installed versions. Specification evidence is intent, not runtime proof.",
    },
  )
  for (const name of Object.keys(toolSchemas) as ToolName[]) {
    server.registerTool(
      name,
      {
        description: descriptions[name],
        inputSchema: toolSchemas[name],
        outputSchema: resultSchemas[name],
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      },
      async (args: unknown) => {
        try {
          const structuredContent = queryCatalog(catalog, name, args)
          return { structuredContent, content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }] }
        } catch (error) {
          return {
            isError: true,
            content: [{ type: "text" as const, text: error instanceof Error ? error.message : "Query failed" }],
          }
        }
      },
    )
  }
  server.registerResource(
    "catalog",
    "liquidify://catalog",
    {
      mimeType: "application/json",
      description: "Package provenance and available examples and guidance; use tools for individual contracts.",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(
            catalog.map((m) => ({
              name: m.package.name,
              version: m.package.version,
              fingerprint: m.fingerprint,
              examples: m.examples.map((e) => e.id),
              documents: m.guidance.map((d) => ({ id: d.id, title: d.title })),
            })),
          ),
        },
      ],
    }),
  )
  return server
}
export function createLiquidifyHttpHandler(
  catalog: Catalog,
  options: { allowedHostnames: string[]; allowedOriginHostnames: string[] },
) {
  const handler = createMcpHandler(() => createLiquidifyMcpServer(catalog), {
    legacy: "stateless",
    maxRequestBodySize: 65536,
  })
  return (request: Request) =>
    hostHeaderValidationResponse(request, options.allowedHostnames) ??
    originValidationResponse(request, options.allowedOriginHostnames) ??
    handler.fetch(request)
}
