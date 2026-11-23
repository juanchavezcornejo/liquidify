# Liquidify MCP

Read-only developer tooling for Liquidify. Requires Node 22 or later.

After installing a metadata-enabled Liquidify package set and this package, run `liquidify-mcp --project /absolute/path/to/app`. Use `liquidify-mcp --bundled` only to explore the snapshot shipped with this MCP package. Neither mode installs dependencies, executes consumer modules, calls a model, or modifies the project.

Configure MCP clients to launch that command over stdio. Install the packaged `skills/liquidify-builder` directory using the client's skill installation mechanism. The skill is provider-neutral; it does not modify client configuration automatically.

## Contract

Seven tools: list_components, get_component, get_package, get_example, get_tokens, search_docs, get_doc. List/search tools use offset and limit (default 10, maximum 50). Read liquidify://catalog to discover document and example identifiers. Results have schemaVersion 2, provenance, and data; old tool names/arguments remain supported, but consumers of the former website response shape must read the data field. Component maturity is independent of editorial documentation status.

`@liquidify/mcp/catalog` exports schema validation and queries without transport dependencies. `@liquidify/mcp/server` exports createLiquidifyMcpServer, createLiquidifyHttpHandler, and loadCatalog. HTTP hosts and origins must be supplied explicitly. The SDK supports modern 2026-07-28 and legacy 2025 requests; client-version claims require the recorded release evaluations.

Publication and hosted deployment are separate release actions. See the repository AI integration release checklist for acceptance evidence.
