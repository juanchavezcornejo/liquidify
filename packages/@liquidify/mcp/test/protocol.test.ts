import { describe, it, expect } from "vitest"
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client"
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio"
import { readFileSync } from "node:fs"
import { createLiquidifyHttpHandler } from "../src/server.js"
import { validateCatalog } from "../src/catalog.js"
const catalog = validateCatalog(
  ["tokens", "motion", "glass", "react"].map((n) =>
    JSON.parse(readFileSync(new URL(`../../${n}/dist/metadata.json`, import.meta.url), "utf8")),
  ),
)
const handler = createLiquidifyHttpHandler(catalog, {
  allowedHostnames: ["localhost"],
  allowedOriginHostnames: ["localhost"],
})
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
