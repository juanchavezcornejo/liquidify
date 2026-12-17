<p align="center">
  <a href="https://liquidify.dev"><img src="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/liquidify.svg" width="72" height="72" alt="Liquidify home"></a>
</p>

<h1 align="center">@liquidify/mcp</h1>

<p align="center">Give your coding assistant the APIs installed in your project.</p>

<p align="center">
  <a href="https://liquidify.dev/docs/developing-and-support/liquidify-mcp"><strong>Package guide</strong></a> ·
  <a href="https://liquidify.dev/docs/quickstart/with-ai">Build with AI</a> ·
  <a href="https://liquidify.dev/docs/developing-and-support/support">Support</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@liquidify/mcp"><img src="https://img.shields.io/npm/v/@liquidify/mcp" alt="@liquidify/mcp npm version"></a>
  <a href="https://www.npmjs.com/package/@liquidify/mcp"><img src="https://img.shields.io/npm/dm/@liquidify/mcp" alt="@liquidify/mcp monthly npm downloads"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0%20%2B%20Commons%20Clause-blue" alt="License: Apache 2.0 with the Commons Clause"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml"><img src="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml/badge.svg?branch=main" alt="Liquidify CI on main"></a>
</p>

<picture>
  <source media="(max-width: 540px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/mcp-mobile-dark.webp">
  <source media="(max-width: 540px)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/mcp-mobile-light.webp">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/mcp-dark.webp">
  <img src="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/mcp-light.webp" width="100%" alt="A sample viewer displaying the Button import path and variants returned by get_component.">
</picture>

The local Model Context Protocol server reads package metadata without running your app. The preview shows the import path and variants returned by `get_component` for Button.

## Installation

Use Node.js 22 or later. Choose how the server should find components before running the Button example.

- **Project mode** reads your installed packages. The Button example requires [`@liquidify/react`](https://liquidify.dev/docs/developing-and-support/react) in the app.
- **Bundled mode** uses the snapshot included with the server. Choose `--bundled` to try the same example without installing React.

Run the commands for your package manager from the project directory. The second command prints the server’s usage.

### npm

```bash
npm install -D @liquidify/mcp
npm exec -- liquidify-mcp --help
```

### pnpm

```bash
pnpm add -D @liquidify/mcp
pnpm exec liquidify-mcp --help
```

### Yarn

```bash
yarn add -D @liquidify/mcp
yarn run liquidify-mcp --help
```

### Bun

```bash
bun add -d @liquidify/mcp
bun run liquidify-mcp --help
```

## Connect a client

The client configurations below use a local `node_modules` directory. With Yarn Plug’n’Play, use the `node-modules` linker for these examples.

The examples use project mode. For bundled mode, replace `--project "$PWD"` with `--bundled` in the shell command or set `"args": ["--bundled"]` in JSON.

For Codex, run the following in a POSIX shell from the project root.

```sh
codex mcp add liquidify -- "$PWD/node_modules/.bin/liquidify-mcp" --project "$PWD"
codex mcp get liquidify
```

For a client that reads `mcpServers`, merge this entry into its configuration and replace both absolute paths.

```json
{
  "mcpServers": {
    "liquidify": {
      "command": "/absolute/path/to/app/node_modules/.bin/liquidify-mcp",
      "args": ["--project", "/absolute/path/to/app"]
    }
  }
}
```

Restart the connection and read `liquidify://catalog`. In project mode, check that the package names and versions match the app. The bundled snapshot can differ from your installed versions.

## Check the connection

Ask your assistant to look up the Button component and list its variants. In the result’s `provenance` array, find the entry named `@liquidify/react`. Check that its `version` matches the same package in `liquidify://catalog`. If the component is missing, check that `--project` points to the app where `@liquidify/react` is installed.

For example, send this input to `get_component`.

```json
{ "slug": "button" }
```

Look for `data.importPath` and `data.variants` in the structured result. The preview above uses those fields from the bundled catalog. Project mode reflects the packages in your app.

## Query the catalog

| Task | Tool | Example input |
| --- | --- | --- |
| Find components | `list_components` | `{"limit":10}` |
| Inspect a component | `get_component` | `{"slug":"button"}` |
| Look up a token | `get_tokens` | `{"query":"color.accent"}` |
| Find translated guidance | `search_docs` | `{"query":"安装","locale":"zh"}` |

Use the returned ID and locale with `get_doc` to read a guide. Check the returned language for English fallback. Follow `nextOffset` to read additional results.

For custom integrations, `@liquidify/mcp/catalog` provides queries without a transport. The `@liquidify/mcp/server` entry provides stdio and HTTP server helpers. Configure explicit host and origin lists for HTTP.

## Install the builder skill

Copy the entire `node_modules/@liquidify/mcp/skills/liquidify-builder` directory into your client’s skill directory. For Codex, use `.agents/skills/liquidify-builder` in your project. Keep `SKILL.md` and `references/composition.md` together, and review local changes before refreshing after an upgrade. Server registration is separate.

Ask your assistant to build a settings form. Check that it inspects the installed component contracts before choosing props. If the skill is missing, verify its directory separately from the server registration.

## Contributing and support

- [Report a bug or suggest a feature](https://liquidify.dev/docs/developing-and-support/support). Include a small reproduction and the affected versions.
- [Contribute a change](https://liquidify.dev/docs/developing-and-support/contributing) or [sponsor development](https://github.com/sponsors/juanchavezcornejo).
- For security issues, [email the maintainer privately](mailto:juanchavezcornejodev@gmail.com). Keep sensitive details out of public issues.

## License

Liquidify is source-available under [Apache 2.0 with the Commons Clause v1.0](https://github.com/juanchavezcornejo/liquidify/blob/main/LICENSE). The Commons Clause restricts selling the software.
