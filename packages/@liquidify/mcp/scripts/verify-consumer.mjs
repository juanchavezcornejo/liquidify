// Copied into a standalone packed consumer so all imports resolve there.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { Client } from "@modelcontextprotocol/client"
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio"
import { loadCatalog } from "@liquidify/mcp/server"
import snapshot from "@liquidify/mcp/documentation.json" with { type: "json" }
import { createDocumentation, queryCatalog } from "@liquidify/mcp/catalog"

// Follow the installed server's own dependency tree, including pnpm's nested layout.
function resolvedVersion(name, from) {
  let dir = dirname(createRequire(from).resolve(name))
  while (dirname(dir) !== dir) {
    try {
      const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"))
      if (manifest.name === name) return manifest.version
    } catch (error) {
      if (error.code !== "ENOENT") throw error
    }
    dir = dirname(dir)
  }
  throw new Error("No package identity for " + name)
}
const runtime = import.meta.resolve("@liquidify/mcp/server")
const versions = Object.fromEntries(
  ["@modelcontextprotocol/server", "zod"].map((name) => [name, resolvedVersion(name, runtime)]),
)
for (const name of ["@modelcontextprotocol/client", "react", "react-dom", "typescript", "vite"])
  versions[name] = resolvedVersion(name, import.meta.url)
console.log(JSON.stringify({ node: process.version, versions, documentation: snapshot.revision }))

const catalog = await loadCatalog({ project: process.cwd() })
assert.equal(catalog.length, 4)
const documentation = createDocumentation(catalog, snapshot)
assert.equal(documentation.status, "matched")
const identity = (m) => [m.package.name, m.package.version, m.fingerprint]
assert.deepEqual(catalog.map(identity), (await loadCatalog({ bundled: true })).map(identity))
console.log(JSON.stringify(catalog.map(identity)))
for (const args of [["--bundled"], ["--project", process.cwd()]]) {
  const client = new Client({ name: "packed-consumer", version: "1" })
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["node_modules/@liquidify/mcp/dist/cli.js", ...args],
        stderr: "pipe",
      }),
    )
    const tools = (await client.listTools()).tools
    assert.equal(tools.length, 7)
    assert(tools.every((tool) => tool.annotations.readOnlyHint))
    const inventory = JSON.parse((await client.readResource({ uri: "liquidify://catalog" })).contents[0].text)
    assert.deepEqual(
      inventory.map((m) => [m.name, m.version, m.fingerprint]),
      catalog.map(identity),
    )
    const react = inventory.find((m) => m.name === "@liquidify/react")
    assert(react.capabilities.components > 0)
    const cases = {
      list_components: { limit: 1 },
      get_component: { slug: "button" },
      get_package: { name: react.name },
      get_tokens: { query: "color.accent" },
      get_example: { id: react.examples[0] },
      search_docs: { query: "Liquidify" },
      get_doc: { id: react.documents[0].id },
    }
    for (const [name, input] of Object.entries(cases)) {
      const actual = await client.callTool({ name, arguments: input })
      assert.deepEqual(actual.structuredContent, queryCatalog(catalog, name, input, documentation))
      if (name === "get_tokens")
        assert(actual.structuredContent.data.items.some((item) => item.name === "color.accent"))
    }
    // Compare with installed metadata directly, so an output-schema omission
    // cannot hide behind the same query implementation on both sides.
    for (const component of catalog.flatMap((item) => item.components)) {
      const props = [...component.props, ...(component.linkedComponents ?? []).flatMap((member) => member.props)]
      if (!props.some((prop) => prop.typeReference)) continue
      const response = await client.callTool({ name: "get_component", arguments: { slug: component.slug } })
      assert.deepEqual(response.structuredContent.data.props, component.props)
      assert.deepEqual(response.structuredContent.data.linkedComponents, component.linkedComponents)
    }
    for (const locale of ["en", "es", "fr", "pt", "zh", "ja"]) {
      const input = { id: "/docs/quickstart/installation", locale }
      const result = await client.callTool({ name: "get_doc", arguments: input })
      assert.deepEqual(result.structuredContent, queryCatalog(catalog, "get_doc", input, documentation))
      assert.equal(result.structuredContent.data.locale, locale)
      assert.equal(result.structuredContent.data.fallback, false)
    }
    for (const input of [{ limit: 51 }, { offset: -1 }, { unexpected: true }]) {
      try {
        const result = await client.callTool({ name: "list_components", arguments: input })
        assert.equal(result.isError, true)
      } catch (error) {
        assert.equal(error.code, -32602)
      }
    }
    const invalid = await client.callTool({ name: "get_component", arguments: { slug: "not-a-component" } })
    assert.equal(invalid.isError, true)
    assert.match(invalid.content[0].text, /Unknown component/)
  } finally {
    await client.close()
  }
}
console.log("Both CLI modes, seven SDK tool calls, inventory and errors passed")
