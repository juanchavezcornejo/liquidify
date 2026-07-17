import {
  catalog,
  getCatalogComponent,
  getCatalogPackage,
} from "@/lib/catalog"

const PROTOCOL_VERSION = "2025-06-18"

type JsonRpcId = string | number | null

interface JsonRpcRequest {
  readonly jsonrpc?: string
  readonly id?: JsonRpcId
  readonly method?: string
  readonly params?: Record<string, unknown>
}

function result(id: JsonRpcId, value: unknown) {
  return Response.json({ jsonrpc: "2.0", id, result: value })
}

function error(id: JsonRpcId, code: number, message: string) {
  return Response.json({
    jsonrpc: "2.0",
    id,
    error: { code, message },
  })
}

function textContent(value: unknown) {
  return [{ type: "text", text: JSON.stringify(value, null, 2) }]
}

export async function POST(request: Request) {
  let message: JsonRpcRequest

  try {
    message = (await request.json()) as JsonRpcRequest
  } catch {
    return error(null, -32700, "Parse error")
  }

  if (message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return error(message.id ?? null, -32600, "Invalid Request")
  }

  const id = message.id ?? null

  if (message.method === "notifications/initialized") {
    return new Response(null, { status: 202 })
  }

  if (message.method === "initialize") {
    return result(id, {
      protocolVersion:
        typeof message.params?.protocolVersion === "string"
          ? message.params.protocolVersion
          : PROTOCOL_VERSION,
      capabilities: { resources: {}, tools: {} },
      serverInfo: { name: "liquidify-docs", version: "1.0.0" },
      instructions:
        "Read-only access to Liquidify packages, exported React components, API metadata, and documentation URLs.",
    })
  }

  if (message.method === "ping") return result(id, {})

  if (message.method === "tools/list") {
    return result(id, {
      tools: [
        {
          name: "list_components",
          description: "List exported Liquidify React components.",
          inputSchema: {
            type: "object",
            properties: {
              maturity: {
                type: "string",
                enum: ["stable", "experimental"],
              },
            },
            additionalProperties: false,
          },
        },
        {
          name: "get_component",
          description: "Get the generated API contract for one component.",
          inputSchema: {
            type: "object",
            properties: { slug: { type: "string" } },
            required: ["slug"],
            additionalProperties: false,
          },
        },
        {
          name: "get_package",
          description: "Get metadata and exports for one Liquidify package.",
          inputSchema: {
            type: "object",
            properties: { name: { type: "string" } },
            required: ["name"],
            additionalProperties: false,
          },
        },
      ],
    })
  }

  if (message.method === "tools/call") {
    const name = message.params?.name
    const args = (message.params?.arguments ?? {}) as Record<string, unknown>

    if (name === "list_components") {
      const maturity = args.maturity
      const components = catalog.components.filter(
        (component) => !maturity || component.maturity === maturity,
      )
      return result(id, {
        content: textContent(
          components.map(({ slug, name, summary, maturity, importPath }) => ({
            slug,
            name,
            summary,
            maturity,
            importPath,
            docsUrl: `https://liquidify.dev/docs/components/${slug}`,
          })),
        ),
      })
    }

    if (name === "get_component" && typeof args.slug === "string") {
      const component = getCatalogComponent(args.slug)
      return component
        ? result(id, { content: textContent(component) })
        : result(id, {
            isError: true,
            content: [{ type: "text", text: `Unknown component: ${args.slug}` }],
          })
    }

    if (name === "get_package" && typeof args.name === "string") {
      const packageInfo = getCatalogPackage(args.name)
      return packageInfo
        ? result(id, { content: textContent(packageInfo) })
        : result(id, {
            isError: true,
            content: [{ type: "text", text: `Unknown package: ${args.name}` }],
          })
    }

    return error(id, -32602, "Invalid tool name or arguments")
  }

  if (message.method === "resources/list") {
    return result(id, {
      resources: [
        {
          uri: "liquidify://catalog",
          name: "Liquidify component catalog",
          description: "Generated package and React component metadata.",
          mimeType: "application/json",
        },
      ],
    })
  }

  if (message.method === "resources/read") {
    if (message.params?.uri !== "liquidify://catalog") {
      return error(id, -32002, "Resource not found")
    }
    return result(id, {
      contents: [
        {
          uri: "liquidify://catalog",
          mimeType: "application/json",
          text: JSON.stringify(catalog),
        },
      ],
    })
  }

  return error(id, -32601, "Method not found")
}

export function GET() {
  return Response.json(
    {
      name: "Liquidify documentation MCP server",
      transport: "streamable HTTP (stateless JSON responses)",
      endpoint: "https://liquidify.dev/api/mcp",
      readOnly: true,
    },
    { headers: { Allow: "POST" } },
  )
}
