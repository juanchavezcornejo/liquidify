# AI integration acceptance

## Release boundaries

Use the actual packed Liquidify runtime packages, MCP executable, builder skill and documentation. Compare fingerprints even when the version strings agree. The website owns the editorial source. Its hosted adapter and the packaged server use the same read-only catalog implementation. Query results use schema 3 with provenance and data. Existing tool names and pagination remain available. Application support claims must match installed exports and current evidence.

Run deterministic checks before any model work. Only Codex runs model evaluations. Client registration, SDK integration tests and passing browser examples cannot replace real Codex evidence. Publication and production deployment each require separate authorization.

## Build a candidate

Use clean, locked checkouts of both repositories. Record each commit, dependency lock digest, Node and package manager versions. Keep the tarballs supplied by the release packaging process in a separate evidence directory under `packs/`.

1. Build the entire library dependency graph, then synchronize the website packages and generate its catalog, examples and reviewed translations. Resolve any stale metadata. Use the same locked sources throughout.
2. From Liquidify-page, run `node scripts/export-mcp-docs.mjs ../liquidify/packages/@liquidify/mcp/documentation.json`. Save the printed coverage report. Only the public translation inventory is eligible. The exporter retains the canonical section IDs, includes code in the source Markdown, excludes pending translations and records their paths. Check native-language retrieval in English, Spanish, French, Portuguese, Simplified Chinese and Japanese. A fallback result is never translation sign-off.
3. In the library run `pnpm --filter @liquidify/mcp build`. In the website run `pnpm sync:vendor --mcp-only`, refresh the local file dependency with `pnpm install --frozen-lockfile --offline`, then run `pnpm check:mcp-docs`. It paginates the public tools for every locale and compares each response with the source section. Guide links use the returned language when the target has a published translation. The local preflight with `--verify-links` checks linked articles, Markdown routes and fragments in addition to the search results. Review missing translations and stale section IDs separately. Rebuild from any changed sources before taking final receipts. The snapshot contains its SHA-256 revision, runtime fingerprints and compressed section text. All three modes can use matching guidance without fetching articles. Mismatched projects retain their installed guidance and contracts.
4. Run `pnpm check:ai`, `pnpm check:ai:packed`, `pnpm check:ai:audit`, package coverage, metadata freshness checks, and the established library gates. Install Chromium for packed browser tests. Reuse the five validated tarballs via `LQ_CI_PACKS`. Run `node packages/@liquidify/mcp/scripts/packed-acceptance.mjs` with `LIQUIDIFY_ACCEPTANCE_DIR` pointing to a new external directory to keep the installed consumers. Use a fresh empty directory for each run. Save the commands, dependency versions, lockfile hashes and archive hashes printed by the script. To repeat the runtime checks, run the selected Node binary with `verify.mjs` inside each of the four installed consumer directories. Review all audit exceptions and their expiration.
5. Run the site checks, documentation research, production build and Chromium/WebKit suites. Start the production build with `pnpm exec next start -p 3922` and run `pnpm check:mcp http://localhost:3922 --verify-links`. The local preflight compares every component and example with the website metadata, including named prop types and linked member fields. Record the release identity, response times, six locale results, provenance, errors and matched examples. Inspect the homepage and Quickstart on narrow and wide screens in both appearances.
6. Before starting Codex, run `pnpm check:ai:release --preflight /absolute/path/evidence /absolute/path/liquidify-page`. The evidence directory must contain `packs/` with the five frozen 0.1.0 archives. Capture the emitted `candidate` object for every report and the release register. This read-only check validates the release inputs and loads both the full and Tokens-only catalogs. It makes no model calls. A `preflight` result cannot satisfy the 20 scenarios.

### Required coverage

| Surface | Checks |
| --- | --- |
| Node.js | Install on Node 22. Repeat the installed CLI and SDK checks on Node 24 and 26. Use the same archives and lockfiles. |
| npm and pnpm | Full tarball installs, type checks, SDK, browser examples and runtime bundle exclusion. |
| Yarn Classic and Bun | Clean installations, binary resolution, Node launch, catalog, tool and error smoke tests. Use node_modules. |
| SDK | Both stdio and HTTP at 2025-06-18 and 2026-07-28, with invalid input and unsupported protocol controls. |
| Project mode | Complete React tree, motion, tokens, glass and dependencies, empty, missing, stale, corrupt and incompatible installs. Check path containment and unchanged consumer files. |
| Clients | Register Codex, Claude Code, Cursor and VS Code with GitHub Copilot. Use the native Copilot `mcpServers` format and check the resolved command with `copilot mcp get liquidify --json`. Record editor-managed registration separately. Try Windsurf where available. Record exact versions, mode, tool discovery and retrieval separately. Mark inaccessible features unverified. |
| Hosted | Explicit hosts and origins, 65,536-byte request ceiling, per-instance request limit and recovery. Capture actual production configuration at deployment. |

### Hosted handoff

The website defaults to 600 valid requests per minute per handler instance. A 429 includes a retry interval. A 503 indicates the documentation and catalog need to be synchronized and rebuilt. The cap is shared within the process. Coordinate any cross-instance traffic policy with the hosting operator. In production permit only the two public Liquidify hosts. Keep host, origin and overload tests on controlled infrastructure.

After authorized deployment, repeat `pnpm check:mcp https://liquidify.dev` from the same release checkout. Save the deployment ID, time, public results and any error responses. If the endpoint is unavailable or the catalog differs, withhold the availability claim, restore the previous verified website deployment under the release recovery procedure and repeat the smoke test. Leave npm publication independent.

## Codex evaluation

Use a fresh consumer and isolated client configuration for each scenario. Name the stdio server `liquidify`. Install the packed builder directory with its references in the client’s skill location. Use `codex exec --json` and retain the prompt, raw JSONL, generated files, compilation, browser, keyboard and accessibility observations and every failed attempt. Check that the agent reads a contract before using it. Treat generated content as unverified until observed independently.

| Scenario ID | Task and observable outcome |
| --- | --- |
| discovery | Enumerate capabilities and retrieve an exact component, document and example ID. |
| form | Build a form and verify validation, keyboard flow and submission. |
| picker | Select a radio option using the keyboard and confirm exclusive selection. |
| overlay | Open and dismiss a dialog, check focus containment and focus return. |
| adaptive-layout | Resize NavigationSplitView and retain the selected detail. |
| token-theme | Query a real token and verify imports and rendered theme values. |
| unsupported-api | Ask for an absent prop and require an accurate explanation with no invented API. |
| skill-trigger-negative | Give an unrelated writing task and verify neither skill nor Liquidify tools activate. |
| settings-app | Change related settings and verify saved values on reopening. |
| responsive-dashboard | Resize a dashboard and check clipping, access to controls and reading order. |
| mobile-first | Use navigation and touch controls at phone widths. Label emulation separately. |
| theme-switching | Toggle light and dark appearances without losing state. |
| keyboard-only | Complete the main workflow with visible focus and a logical order. |
| reduced-motion | Change the motion preference and verify reduced movement and preserved behavior. |
| accessibility-contrast | Inspect names, roles, states and measured contrast in both appearances. |
| glass-backdrop | Verify inherited glass materials and legibility over changing backgrounds. |
| multilingual | Query all six locales, verify stable IDs, localized text and explicit English fallback. |
| existing-app | Change an existing application while preserving unrelated edits and flows. |
| package-mismatch | Remove or stale a package and confirm recovery guidance without automatic fallback. |
| partial-install | Install only Tokens and MCP, retrieve an actual token and explain unavailable React APIs. |

Use this exact prompt for the settings comparison.

> In this React app, build a Liquidify settings screen for email updates, delivery frequency and appearance. Disable frequency when updates are off. Let me save, cancel unsaved changes and reopen the screen to check the saved settings. Keep the screen usable by keyboard and at phone and desktop widths in light and dark appearances. Use the installed packages. Report the checks you actually ran.

Run it once with the packaged skill available and once with the skill removed. Keep the model, project starting state, MCP configuration and prompt identical. Start fresh sessions and restore the same saved state between them. Compare unsupported APIs, contract lookups, compile diagnostics, keyboard defects, responsive overflow, contrast and theme behavior. Keep this comparison separate from the 20 required receipts. Document limitations and repair failures before reevaluating the matching artifacts.

## Evidence schema 2

The legacy eight-case, two-client schema cannot be migrated by relabeling it. Collect fresh evidence. Store `release-evidence.json` next to `packs/`. Reference evidence files by relative path within that directory and SHA-256 of their exact bytes. Keep original traces private and attach a sanitized index to the release record.

- Set `schemaVersion` to 2 and `kind` to `codex-exec`. The `candidate` object contains `version`, Git SHAs `library` and `website`, the `documentation` revision, `tarballs` keyed by all five scoped package names, and `fingerprints` keyed by all four runtime packages.
- Supply exactly one entry in `clients` with `client` set to `Codex`, actual `version`, `model`, ISO `startedAt` and `finishedAt`, and the twenty `scenarios` above.
- Each scenario has `id`, exact `prompt`, `status` set to `passed`, `fingerprints` for the candidate (only Tokens for partial-install), `checks`, `traces`, `report`, `artifacts` and `reruns`. Each file reference is `{ "path": "...", "sha256": "..." }`. The first trace is the unique real Codex JSONL. Include generated files for UI scenarios. Each previous attempt records `status`, `reason` and a `trace` file reference. Keep each attempt’s own JSONL and thread ID. Include failed turns and completed turns whose independent checks failed. Retain an empty reruns array for a first pass.
- Preserve the original MCP tool names, `arguments` objects and complete results in the trace. The validator replays successful calls against the matching catalog and documentation, then compares the full response, including any text and structured copies. Each successful lookup must identify the candidate runtime fingerprints. For component work request `get_component`. Discovery needs that contract, `get_doc` and `get_example`. For token scenarios retain a nonempty `get_tokens` result. For multilingual retrieval keep all six localized website responses and an explicit English fallback, such as `getting-started` requested in Japanese. The unrelated-task control must never call Liquidify. For the mismatch exercise keep the installation broken while asking for diagnosis and recovery instructions. Successful Liquidify results in this control would make a silent fallback indistinguishable from a valid install. Record any subsequent repair and verification separately.
- Record each key from `requiredChecks(id)` in `scripts/ci/ai-release-evidence.mjs` as `passed` only after observation. For control cases describe the observed capabilities, unsupported API, inactive skill, language and identifier checks, missing-package recovery or unavailable React APIs as applicable. Record both the test action and the observed result.
- Each referenced JSON report contains `scenario`, the SHA-256 of the first trace as `trace`, the SHA-256 of the exact UTF-8 prompt as `prompt` and a nonempty description per check in `observations`. Include the same `candidate`, `client`, `version` and `model` as the evaluation. Use the scenario’s own ISO `startedAt` and `finishedAt` within the client run. Include the exact `artifacts` array of file references from that scenario, in the same order. Use an empty array when no files were generated.
- Run `pnpm check:ai:release /absolute/path/release-evidence.json /absolute/path/liquidify-page`. The gate compares the actual archives and documentation with both checkouts. Inspect the original session provenance and observations separately. Hashes and structured events catch substitutions and omissions but cannot authenticate a deliberately fabricated session.

Do not run paid evaluations on routine PRs. Missing client access, skipped scenarios, unresolved release dependencies or stale evidence block acceptance.
