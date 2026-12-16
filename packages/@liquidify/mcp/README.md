# Liquidify MCP

Use a local stdio server to inspect installed Liquidify packages, or explore the offline catalog bundled with this package. Node.js 22 or later is required. The server reads data without importing application modules, installing packages, contacting a model or changing your project.

## Install

Once the release is available in your registry, run one command in the folder containing your app’s `package.json`.

| Manager | Development dependency | Verify |
| --- | --- | --- |
| pnpm | `pnpm add -D @liquidify/mcp` | `pnpm exec liquidify-mcp --help` |
| npm | `npm install -D @liquidify/mcp` | `npm exec -- liquidify-mcp --help` |
| Yarn Classic | `yarn add -D @liquidify/mcp` | `yarn run liquidify-mcp --help` |
| Bun | `bun add -d @liquidify/mcp` | `bun run liquidify-mcp --help` |

Use Bun for installation and Node for execution. Local setup assumes a `node_modules` installation.

## Connect a client

From a POSIX shell in your project, register [Codex](https://developers.openai.com/codex/mcp/) with `codex mcp add liquidify -- "$PWD/node_modules/.bin/liquidify-mcp" --project "$PWD"` and verify with `codex mcp get liquidify`. For [Claude Code](https://code.claude.com/docs/en/mcp), use `claude mcp add --transport stdio liquidify -- "$PWD/node_modules/.bin/liquidify-mcp" --project "$PWD"`.

In [Cursor](https://cursor.com/docs/context/mcp), merge the following entry into `.cursor/mcp.json`. In Windsurf versions with a Cascade MCP configuration editor, use the same entry in `mcp_config.json`. Replace both paths in `{"mcpServers":{"liquidify":{"command":"/absolute/path/to/app/node_modules/.bin/liquidify-mcp","args":["--project","/absolute/path/to/app"]}}}`.

For [VS Code with GitHub Copilot](https://code.visualstudio.com/docs/agents/reference/mcp-configuration), merge the following into `~/.copilot/mcp-config.json` or `$COPILOT_HOME/mcp-config.json` if customized. For a trusted workspace, use the same format in `.mcp.json`. Replace both paths in `{"mcpServers":{"liquidify":{"type":"stdio","command":"/absolute/path/to/app/node_modules/.bin/liquidify-mcp","args":["--project","/absolute/path/to/app"],"tools":["*"]}}}`.

Restart the connection and list tools. Read `liquidify://catalog` to check package identities, capabilities and guidance availability. In a React app, request `get_component` with `{"slug":"button"}`; in a tokens-only project, request `get_tokens` with `{"query":"color.accent"}`.

`--project /absolute/path/to/app` loads installed runtime packages and their dependencies. Optional dependencies and peers can be absent; installed packages must have valid metadata and matching artifacts. Correct missing required packages, stale files or incompatible versions in the project. An empty project needs at least one runtime package. `--bundled` loads the release snapshot instead; replace the entire argument list when switching modes, since bundled APIs can differ. For remote exploration, use `https://liquidify.dev/api/mcp` in an HTTP-capable client once hosting is confirmed, and check catalog fingerprints.

## Documentation and tools

Seven tools return `schemaVersion` 3, `provenance` and `data`; list and search accept `offset` and `limit` (default 10, maximum 50). Follow `nextOffset` until null. Discover with `list_components` and use `get_component`, `get_package`, `get_example` and `get_tokens` for exact contracts, exports, examples and values.

Call `search_docs` with `{"query":"安装","locale":"zh"}` and send the result ID and locale to `get_doc`. Section IDs such as `/docs/components/button#accessibility` work across `en` (default), `es`, `fr`, `pt`, `zh` and `ja`. Responses report requested and returned languages, English fallback, version and revision. If the documentation snapshot is incompatible, only installed guidance is available. Component maturity and documentation status are independent: `available` means a matching snapshot contains a guide without asserting editorial maturity. `missing` means the installed metadata has no documented status and does not prove that an external guide is absent. A guide does not establish that a component is installed.

The `@liquidify/mcp/catalog` export provides transport-free validation and queries. Pass `createDocumentation(catalog, snapshot)` as the fourth argument to `queryCatalog` for localized search; import the snapshot from `@liquidify/mcp/documentation.json`. The `@liquidify/mcp/server` export provides `loadCatalog`, `createLiquidifyMcpServer` and `createLiquidifyHttpHandler`. HTTP requires explicit host and origin lists and accepts an optional documentation index and per-instance `requestsPerMinute` limit.

## Install the builder skill

Copy the entire `node_modules/@liquidify/mcp/skills/liquidify-builder` directory into your client’s skill directory. For Codex, use `.agents/skills/liquidify-builder` in your project. Keep `SKILL.md` and `references/composition.md` together, and review local changes before refreshing after an upgrade. Server registration is separate.

Ask the agent to build a settings form. Verify that it checks package capabilities, reads contracts before using props and tests keyboard behavior; an unrelated writing request should leave the skill inactive. If discovery fails, check the skill directory and server registration separately. Client examples describe configuration; see the repository’s AI integration checklist for tested versions and release evidence.

**License** — Liquidify is distributed under the Apache License 2.0 with the Commons Clause v1.0. Read the [full terms](./LICENSE), including the restriction on selling the software.
