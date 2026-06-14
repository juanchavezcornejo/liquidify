§21 
## Bootstrap checklist.
The work to get from empty repo to first green Button, organised around five thematic workstreams that match how Notion tickets cluster naturally. Each workstream is independently testable and produces a usable artefact even if the next workstream slips. 
### The five workstreams 
| # | Workstream | Done-when signal | Depends on |
| --- | --- | --- | --- |
| 1 | Foundation | Empty pnpm monorepo typechecks & one-line test passes per package | Nothing. Unblocks 2–5. |
| 2 | Hook stack | A deliberately-bad commit is rejected; pnpm run check --stage pre-push exits clean on a clean tree | (1) |
| 3 | Tokens package | pnpm --filter @liquidify/tokens build emits CSS variables; no_raw_css_units can suggest tokens | (1), (2 partial — needs the unit checker last) |
| 4 | Glass engine + first component | Button passes the full 9-step pipeline; visual snapshots green on iOS & macOS variants | (2), (3) |
| 5 | Agent & MCP wiring | A Claude Code session opens with CLAUDE.md sub-80 lines; .mcp.json exposes Notion + Figma; AGENT_HOOKS.md documents extension contract | (1). Can run in parallel with 2–4. |

### Workstream 1 — Foundation 
  * pnpm monorepo skeleton · workspaces + Turborepo · root `tsconfig.base.json`.
  * Three empty packages (`tokens`, `glass`, `react`) and two empty apps (`playground`, `docs`).
  * Biome installed at a pinned version; `biome.json` with a11y rules, import sorting, no-default-export, no-unused-vars.
  * Node 22 LTS pinned in `.nvmrc` and `package.json#engines`; pnpm 9 pinned via `packageManager` (Corepack-enforced).
  * Vitest installed in each package; Playwright installed at a pinned version.
  * One-line `hello.test.ts` per package.

**Done when:** `pnpm -w typecheck && pnpm -w test` passes from a fresh clone after `pnpm install --frozen-lockfile`. 
### Workstream 2 — Hook stack 
#### Orchestrator & library
  * `scripts/check.py` — accepts `--stage`; reads changed files; dispatches; aggregates; exit-codes.
  * `scripts/lib/git.py`, `scripts/lib/report.py`, `scripts/lib/ts_parse.py`.
  * `scripts/checks/_base.py` · checker base class.
  * `scripts/checks/_tsdoc_parse.ts` · Node wrapper around `@microsoft/tsdoc`.
  * `.githooks/pre-commit`, `.githooks/commit-msg`, `.githooks/pre-push` · POSIX shims.
  * `pnpm run setup` · installs `.githooks/*` into `.git/hooks/`.

#### Checkers · land in this order so each can be smoke-tested
  1. `biome_format_lint.py` · proves the orchestrator wiring works.
  2. `conventional_commit.py` \+ `mutation_probe.py` · commit-msg path.
  3. `branch_protection.py` · early; cheap.
  4. `loc_limits.py`, `no_default_export.py`, `no_raster.py`, `no_debug_statements.py`, `todo_format.py`, `lockfile_drift.py`, `generated_dirs.py`, `env_files.py`.
  5. `tsdoc_presence.py`, `tsdoc_syntax.py`.
  6. `spec_validate.py`, `spec_lock.py`, `component_files.py`.
  7. `no_raw_css_units.py`, `token_refs_exist.py`, `package_boundaries.py`, `no_circular_imports.py` — needs the tokens build to be useful, so co-land with Workstream 3.
  8. `viewport_matrix.py`, `waapi_present.py` — needs a real spec to validate against, so land just before Workstream 4 starts.
  9. `branch_name.py`, `force_push_denial.py`, `secrets.py`.
  10. `coverage_floor.py`, `typecheck.py`, `unit_tests.py`, `visual_regression.py` · pre-push tier; lands last.

**Done when:** a deliberately bad commit is rejected with a precise error message; a deliberately bad push is rejected; `pnpm run check --stage pre-push` on a clean tree exits zero. 
### Workstream 3 — Tokens package 
  * Style Dictionary config with the 13 categories declared in §04.
  * Seed values for macOS variant first (most permissive type ramp).
  * Transform: HIG `pt` source → `rem` emitted output.
  * Output targets: CSS variables file + TS export file + JSON manifest.
  * `packages/@liquidify/tokens/README.md` · ~25 lines · unit policy summary + category list.
  * Entry-point TSDoc on `src/index.ts` · the canonical narrative for the package.
  * Seed iOS and iPadOS variants once macOS is validated end-to-end.

**Done when:** `pnpm --filter @liquidify/tokens build` emits a CSS file consumed by an example HTML page; `no_raw_css_units` with the build output can suggest a specific token in its error message. 
### Workstream 4 — Glass engine + Button 
#### Glass engine
  * `@liquidify/glass` package skeleton. *(Era-two note: the glass-engine bullets below are re-keyed to §24.3; the original bootstrap shipped the era-one four-layer engine, since superseded by the §24.14 P0 cut.)*
  * `<Material>` · shared SVG filter-host mount, auto-mounted by the first glass surface (was `<GlassRoot>`).
  * L1 SVG filter · L2 backdrop-filter wrapper · L3 tint & specular compositor — three CSS/SVG layers, no L4 (§24.3).
  * `useGlass` hook · `<Backdrop>` perf/volatility scope (no tier-negotiation, no WebGL — §24 D2).
  * TSDoc on every entry-point export · these blocks carry the §04 / §24.3 layer rules and the `data-platform` document-root contract — they are the canonical statements.

#### Button (Sprint 0 component)
  * Step 01 · `/spec button` · authored, validated, locked.
  * Step 02 · `/fetch-components-documentation button` · cached.
  * Step 03 · `/fetch-{ios-ipados,macos}-design button`.
  * Step 04 · `/scaffold button` · the 5-file folder.
  * Step 05 · `/create-component-unit-test button` · tests fail.
  * Step 06 · `/create-component button` · iterate to green.
  * Step 07 · `/create-examples button` · Storybook stories.
  * Step 08 · `/create-component-integration-test button` · Playwright.
  * Step 09 · `/check-component button` · visual review.

**Done when:** Button visual snapshots green for all declared platform×viewport cells (§12.5); the spec is locked; the mutation probe is recorded in each test commit. 
### Workstream 5 — Agent & MCP wiring 
  * `.mcp.json` · Notion + Figma connectors · environment-variable credentials.
  * `AGENT_HOOKS.md` at the repo root · ~40 lines.
  * The CLAUDE.md template (sub-80 lines · §13 template).
  * Seven subagent prompts under `.claude/agents/` · model fields per §09.
  * Three skills under `.claude/skills/` (`spec-authoring`, `adr-writer`, `verification-guardrail`).
  * Thirteen slash commands under `.claude/commands/` · thin delegators.

**Done when:** a fresh Claude Code session opens, reads CLAUDE.md, invokes `/spec button`, the `spec-writer` subagent produces a valid `spec.md` on the first try. 
### How this maps to Notion 
> Suggested ticket-family shape — The five workstreams cluster naturally into five Notion sections or labels. Within each, item granularity is operator's choice— but a workable default is one ticket per checker in Workstream 2 (each checker is independently testable), one ticket per category in Workstream 3, one ticket per layer + nine per pipeline step in Workstream 4, and one ticket per agent file in Workstream 5. This produces roughly 60–80 LQ tickets at project start— coarse enough to track meaningfully, fine enough to ship one at a time.
The repo never holds this mapping. It lives in Notion. The repo simply references the resulting tickets by their `LQ-XXX` identifier in branches, commits, and TODOs — backlinks, never duplicated state (§15.6).
