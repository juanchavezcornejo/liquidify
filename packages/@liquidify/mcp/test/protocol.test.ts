import { readFileSync } from "node:fs"
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client"
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio"
import { describe, expect, it, vi } from "vitest"
import { createDocumentation, queryCatalog, type ToolName, validateCatalog } from "../src/catalog.js"
import { createLiquidifyHttpHandler, createLiquidifyMcpServer } from "../src/server.js"

const catalog = validateCatalog(
  ["tokens", "motion", "glass", "react"].map((n) =>
    JSON.parse(readFileSync(new URL(`../../${n}/dist/metadata.json`, import.meta.url), "utf8")),
  ),
)
const documentation = createDocumentation(
  catalog,
  JSON.parse(readFileSync(new URL("../documentation.json", import.meta.url), "utf8")),
)
const handler = createLiquidifyHttpHandler(catalog, {
  documentation,
  allowedHostnames: ["localhost"],
  allowedOriginHostnames: ["localhost"],
})
async function verifyTools(client: Client) {
  const resource = (await client.readResource({ uri: "liquidify://catalog" })).contents[0]
  if (!resource || !("text" in resource)) throw new Error("Catalog must be JSON")
  const inventory = JSON.parse(resource.text)
  const react = inventory.find((m: { name: string }) => m.name === "@liquidify/react")
  expect(react.guidance.status).toBe("matched")
  const cases = {
    list_components: { limit: 1, offset: 1 },
    get_component: { slug: "button" },
    get_package: { name: react.name },
    get_example: { id: react.examples[0] },
    get_tokens: { query: "color.accent", limit: 1 },
    search_docs: { query: "安装", locale: "zh" },
    get_doc: { id: "/docs/quickstart/installation", locale: "pt" },
  }
  for (const [name, args] of Object.entries(cases)) {
    const response = await client.callTool({ name, arguments: args })
    expect(response.isError, name).not.toBe(true)
    expect(response.structuredContent, name).toEqual(queryCatalog(catalog, name as ToolName, args, documentation))
  }
  for (const args of [{ limit: 51 }, { offset: -1 }, { unexpected: true }]) {
    try {
      const result = await client.callTool({ name: "list_components", arguments: args })
      expect(result.isError).toBe(true)
    } catch (error) {
      expect(error).toMatchObject({ code: -32602 })
    }
  }
}
describe("real MCP transports", () => {
  it.each(["2025-06-18", "2026-07-28"])(
    "exercises stdio at %s",
    async (version) => {
      const client = new Client(
        { name: "liquidify-test", version: "1.0.0" },
        {
          supportedProtocolVersions: [version],
          versionNegotiation: { mode: version === "2026-07-28" ? { pin: version } : "legacy" },
        },
      )
      const transport = new StdioClientTransport({
        command: process.execPath,
        args: [new URL("../dist/cli.js", import.meta.url).pathname, "--bundled"],
        stderr: "pipe",
      })
      try {
        await client.connect(transport)
        await verifyTools(client)
        expect((await client.listTools()).tools).toHaveLength(7)
        expect((await client.callTool({ name: "get_component", arguments: { slug: "button" } })).isError).not.toBe(true)
        expect((await client.callTool({ name: "get_component", arguments: { slug: "invented" } })).isError).toBe(true)
        expect((await client.readResource({ uri: "liquidify://catalog" })).contents).toHaveLength(1)
      } finally {
        await client.close()
      }
    },
    20000,
  )
  it.each(["2025-06-18", "2026-07-28"])("connects an HTTP client at %s", async (version) => {
    const client = new Client(
      { name: "http-test", version: "1.0.0" },
      {
        supportedProtocolVersions: [version],
        versionNegotiation: { mode: version === "2026-07-28" ? { pin: version } : "legacy" },
      },
    )
    const transport = new StreamableHTTPClientTransport(new URL("http://localhost/api/mcp"), {
      fetch: async (url, init) => {
        const request = new Request(url, init)
        request.headers.set("host", "localhost")
        return handler(request)
      },
    })
    try {
      await client.connect(transport)
      await verifyTools(client)
      expect((await client.listTools()).tools).toHaveLength(7)
      const result = await client.callTool({ name: "get_tokens", arguments: { limit: 1 } })
      expect(result.isError).not.toBe(true)
      expect((await client.callTool({ name: "get_component", arguments: { slug: "absent" } })).isError).toBe(true)
      expect((await client.readResource({ uri: "liquidify://catalog" })).contents).toHaveLength(1)
    } finally {
      await client.close()
    }
  })
  it("rejects hostile hosts and origins before dispatch", async () => {
    expect(
      (await handler(new Request("http://evil.invalid/api/mcp", { headers: { host: "evil.invalid" } }))).status,
    ).toBe(403)
    expect(
      (
        await handler(
          new Request("http://localhost/api/mcp", { headers: { host: "localhost", origin: "http://evil.invalid" } }),
        )
      ).status,
    ).toBe(403)
  })
  it("rejects an unsupported HTTP protocol revision without echoing it", async () => {
    const response = await handler(
      new Request("http://localhost/api/mcp", {
        method: "POST",
        headers: {
          host: "localhost",
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          "mcp-protocol-version": "2099-01-01",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      }),
    )
    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(response.headers.get("mcp-protocol-version")).not.toBe("2099-01-01")
  })
  it("rejects malformed JSON and oversized requests", async () => {
    for (const body of ["{", "x".repeat(65537)]) {
      const r = await handler(
        new Request("http://localhost/api/mcp", {
          method: "POST",
          headers: {
            host: "localhost",
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
          },
          body,
        }),
      )
      expect(r.status).toBeGreaterThanOrEqual(400)
    }
  })
})

it("limits valid requests per instance and permits recovery after a minute", async () => {
  const limited = createLiquidifyHttpHandler(catalog, {
    allowedHostnames: ["localhost"],
    allowedOriginHostnames: ["localhost"],
    requestsPerMinute: 1,
  })
  const request = (host = "localhost") => new Request("http://localhost/api/mcp", { headers: { host } })
  const now = vi.spyOn(Date, "now").mockReturnValue(100)
  try {
    expect((await limited(request("unknown.example"))).status).toBe(403)
    expect((await limited(request())).status).not.toBe(429)
    const retry = await limited(request())
    expect(retry.status).toBe(429)
    expect(retry.headers.get("retry-after")).toBe("60")
    now.mockReturnValue(60100)
    expect((await limited(request())).status).not.toBe(429)
  } finally {
    now.mockRestore()
  }
})

it("starts the programmatic server and rejects invalid rate limits", async () => {
  const server = createLiquidifyMcpServer(catalog)
  await server.close()
  expect(() =>
    createLiquidifyHttpHandler(catalog, {
      allowedHostnames: ["localhost"],
      allowedOriginHostnames: [],
      requestsPerMinute: 0,
    }),
  ).toThrow(/limit/)
})
