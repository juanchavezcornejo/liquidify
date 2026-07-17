import { describe, expect, it } from "vitest"
import { POST } from "./route"

function request(method: string, params: Record<string, unknown> = {}) {
  return new Request("https://liquidify.dev/api/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  })
}

describe("documentation MCP endpoint", () => {
  it("completes a stateless initialize handshake", async () => {
    const response = await POST(request("initialize", { protocolVersion: "2025-06-18" }))
    const payload = await response.json()

    expect(payload.result.protocolVersion).toBe("2025-06-18")
    expect(payload.result.serverInfo.name).toBe("liquidify-docs")
    expect(payload.result.capabilities).toEqual({ resources: {}, tools: {} })
  })

  it("exposes only the documented read-only tools", async () => {
    const response = await POST(request("tools/list"))
    const payload = await response.json()

    expect(payload.result.tools.map((tool: { name: string }) => tool.name)).toEqual([
      "list_components",
      "get_component",
      "get_package",
    ])
  })

  it("returns a generated component contract", async () => {
    const response = await POST(request("tools/call", {
      name: "get_component",
      arguments: { slug: "button" },
    }))
    const payload = await response.json()
    const contract = JSON.parse(payload.result.content[0].text)

    expect(contract.slug).toBe("button")
    expect(contract.props.length).toBeGreaterThan(0)
    expect(contract.importPath).toBe("@liquidify/react/button")
  })
})
