import {
  createMcpHandler,
  hostHeaderValidationResponse,
  McpServer,
  originValidationResponse,
} from "@modelcontextprotocol/server"
import { version } from "../package.json"
import {
  type Catalog,
  createDocumentation,
  type Documentation,
  queryCatalog,
  resultSchemas,
  type ToolName,
  toolSchemas,
  validateCatalog,
} from "./catalog.js"

export { loadCatalog } from "./load.js"

const descriptions: Record<ToolName, string> = {
  list_components: "Discover Liquidify components with compact, paginated results.",
  get_component: "Read an installed component contract before composing its props.",
  get_package: "Read package exports, version, and a page of public symbols.",
  get_example: "Retrieve one complete, type-checked example by its identifier.",
  get_tokens: "Find exported design token values by name.",
  search_docs: "Search localized guides and sections by keyword or path. Pass the same locale to get_doc.",
  get_doc: "Retrieve a guide section by exact search result ID. Check locale and fallback.",
}
export function createLiquidifyMcpServer(input: Catalog, documentation: Documentation = createDocumentation(input)) {
  return createServer(validateCatalog(input), documentation)
}
function createServer(catalog: Catalog, documentation: Documentation) {
  const server = new McpServer(
    { name: "liquidify", version },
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
          const structuredContent = queryCatalog(catalog, name, args, documentation)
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
              capabilities: {
                components: m.components.length,
                tokens: m.tokens != null,
                examples: m.examples.length,
                documents: m.guidance.length,
              },
              guidance: {
                status: documentation.status,
                revision: documentation.revision,
                total: documentation.total,
                discover: "search_docs",
                locales: ["en", "es", "fr", "pt", "zh", "ja"],
              },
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
  options: {
    allowedHostnames: string[]
    allowedOriginHostnames: string[]
    documentation?: Documentation
    requestsPerMinute?: number
  },
) {
  const checked = validateCatalog(catalog)
  const documentation = options.documentation ?? createDocumentation(checked)
  const handler = createMcpHandler(() => createServer(checked, documentation), {
    legacy: "stateless",
    maxRequestBodySize: 65536,
  })
  const limit = options.requestsPerMinute
  if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1)) throw new Error("Invalid MCP request limit")
  // A per-handler ceiling protects each instance without trusting forwarded client headers.
  let resetAt = 0
  let used = 0
  return (request: Request) => {
    const rejected =
      hostHeaderValidationResponse(request, options.allowedHostnames) ??
      originValidationResponse(request, options.allowedOriginHostnames)
    if (rejected) return rejected
    if (limit !== undefined) {
      const now = Date.now()
      if (now >= resetAt) {
        resetAt = now + 60000
        used = 0
      }
      if (++used > limit)
        return new Response("MCP request limit reached. Retry after the indicated delay.", {
          status: 429,
          headers: { "Retry-After": String(Math.ceil((resetAt - now) / 1000)), "Cache-Control": "no-store" },
        })
    }
    return handler.fetch(request)
  }
}
