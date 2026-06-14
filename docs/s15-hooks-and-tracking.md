§15 ADR-0001 \+ tracking sub 
## Hooks & project tracking.
Enforcement is agent-agnostic, deterministic, Python-based, and git-hook-first — never tied to one agent's hook events. The same checks run from git, from CI when it arrives, and from any agent that wants to verify before claiming done. Project tracking lives in Notion under `LQ-XXX` identifiers; the repo holds only backlinks to those tickets — never their status or content. 
### §15.1 — Architecture 
Three git-hook stages. One Python orchestrator. Per-rule checker classes. The hook scripts under `.githooks/` are POSIX-safe shims that invoke `scripts/check.py` with the appropriate `--stage` flag. Everything that produces a verdict is Python. 

| Stage | Budget | Scope | What it does |
| --- | --- | --- | --- |
| pre-commit | < 5s | Changed files only | Biome format + lint, TSDoc presence + syntax, max LOC, no rasters, no raw CSS units, token-ref existence, spec validate, locked-spec hash, 5-files-per-component, viewport matrix declaration, WAAPI assertions, no debug statements, no default exports, package boundaries, no circular imports, lockfile drift, no generated-dir edits, no commits to main, no secrets, no .env*, TODO format. |
| commit-msg | < 1s | Commit message | Conventional Commits format. Required LQ-\d{3} reference on feat: / fix: / refactor:. Required Mutation-Probe: trailer when a test file is touched. |
| pre-push | < 90s | Branch under push | Branch-name format (LQ-XXX-<slug> · adr-NNNN-<slug> · rg-<id>-<slug>), pnpm -w typecheck, pnpm -w test, coverage floors (ADR-0002), visual regression on changed components, refuse --force / forced-update refs. |

### §15.2 — The orchestrator 
`scripts/check.py` is the single entry point. It: 
  1. Reads the stage flag and resolves the changed-file set via `git diff` (cached for `pre-commit`; `origin/main..HEAD` for `pre-push`).
  2. Imports the checkers registered for that stage from `scripts/checks/`.
  3. Filters each checker by its declared `file_globs` against the changed-file set.
  4. Runs the filtered checkers in parallel where independent; sequentially where order matters.
  5. Aggregates results into a `Report`. Exits non-zero if any error fired; zero otherwise.

Same code runs from CI when CI lands. Same code runs when any operator or agent types `pnpm run check --stage pre-push --strict`. The `--strict` flag exits on first error rather than collecting; useful for tight feedback loops. 
### §15.3 — Checkers 
Each checker is a Python class under `scripts/checks/` with a single responsibility. The base class declares `name`, `stage`, `file_globs`, `severity`, and a `check(files)` method returning a list of findings. 
#### Code structure & documentation
| Checker | Stage | Enforces |
| --- | --- | --- |
| biome_format_lint.py | pre-commit | Wraps pnpm exec biome ci on changed files. Format + lint in one pass. |
| loc_limits.py | pre-commit | Warn at 300 lines, fail at 500 in packages/*/src/**. Exempts tests, stories, generated. |
| no_default_export.py | pre-commit | Named exports only in packages/*/src/**. |
| no_raster.py | pre-commit | Denies *.png · *.jpg · *.jpeg · *.webp · *.gif in source. Allow-list: apps/*/public, tests/**/__fixtures__, __screenshots__. |
| tsdoc_presence.py | pre-commit | Every export from packages/*/src/index.ts has a leading /** */ block. |
| tsdoc_syntax.py | pre-commit | TSDoc blocks parse cleanly via @microsoft/tsdoc (invoked from _tsdoc_parse.ts through pnpm exec tsx). |
| no_debug_statements.py | pre-commit | No console.log, debugger, .only, .skip in source. .skip warns in tests. |
| todo_format.py | pre-commit | TODO(LQ-XXX): <text>. Bare TODO warns; TODO without LQ-XXX fails. |

#### Design-system discipline
| Checker | Stage | Enforces |
| --- | --- | --- |
| no_raw_css_units.py | pre-commit | ADR-0003. Denies px / em / pt, raw colors, inline style attrs, Tailwind utility classes. Suggests the closest available token in the error message. |
| token_refs_exist.py | pre-commit | Every var(--lq-*) in source resolves against tokens/build/web/tokens.json. |
| package_boundaries.py | pre-commit | No deep imports across packages. Imports from @liquidify/glass use only the public entrypoint. |
| no_circular_imports.py | pre-commit | Wraps pnpm dlx dpdm on changed files. Cycle in the dep graph = fail. |

#### Spec & test discipline
| Checker | Stage | Enforces |
| --- | --- | --- |
| spec_validate.py | pre-commit | §11 schema check on touched spec.md files. All 11 sections present, in order. |
| spec_lock.py | pre-commit | If a touched spec.md has a sibling spec_locked.json, the commit must add or modify an ADR file. Otherwise — fail. |
| component_files.py | pre-commit | Every packages/*/src/components/<name>/ directory contains exactly the 5 canonical files; no extras, no missing. |
| viewport_matrix.py | pre-commit | Spec § 7 declares the platform×viewport cells per §12.5. Snapshots exist for declared cells. |
| waapi_present.py | pre-commit | If spec § 3 declares non-zero motion duration, the test file imports getAnimations or references page.clock. |
| mutation_probe.py | commit-msg | ADR-0002. Commits touching *.test.tsx / *.test.ts / *.e2e.spec.ts must include a Mutation-Probe: trailer. |
| coverage_floor.py | pre-push | ADR-0002 numbers. Parses Vitest v8 JSON output. Below floor = block push. |

#### Git hygiene · safety · CI invariants
| Checker | Stage | Enforces |
| --- | --- | --- |
| branch_protection.py | pre-commit | No commits with HEAD == main locally. Must work on a feature branch. |
| branch_name.py | pre-push | Branch name matches LQ-\d{3}-[a-z0-9-]+ or adr-\d{4}-[a-z0-9-]+ or rg-[a-z0-9-]+. |
| conventional_commit.py | commit-msg | Conventional Commits + LQ-\d{3} required on feat: / fix: / refactor: commits. |
| lockfile_drift.py | pre-commit | package.json changes paired with pnpm-lock.yaml changes and vice versa. |
| generated_dirs.py | pre-commit | No edits to **/build/**, **/dist/**, tokens/build/**. |
| force_push_denial.py | pre-push | Refuses --force, +ref forced updates. No exceptions. |
| secrets.py | pre-commit | Wraps pnpm dlx gitleaks protect on the staged diff. |
| env_files.py | pre-commit | No .env, .env.local, .env.* in any commit. |
| typecheck.py | pre-push | pnpm -w typecheck. |
| unit_tests.py | pre-push | pnpm -w test. |
| visual_regression.py | pre-push | Playwright snapshot diff on components whose files changed. |

### §15.4 — Error output shape 
```
FAIL  commit-msg
      Subject line is a feat: but contains no LQ-\d{3} reference.
      Add the originating ticket. Example:
        feat(button): add loading state · LQ-042
      See bible §15 · project tracking.

FAIL  commit-msg
      packages/@liquidify/react/src/components/button/button.test.tsx
      was modified, but the commit body has no Mutation-Probe: trailer.
      Add a one-line patch that would red the new assertion. ADR-0002.
```

### §15.5 — Agent extensions are permitted, never required 
Claude Code, Codex, and OpenCode each have their own session-time hook mechanisms. Operators may layer agent-specific hooks on top of the git-hook stack — for example, a Claude Code `SessionStart` banner, or a Codex pre-tool gate. These layers **must** be a superset of the git-hook checks, never a substitute. The operator-facing summary lives in `AGENT_HOOKS.md` at the repo root (~40 lines). 
> ⚠ Cross-model adversarial review · manualBible · scope note — Adversarial review is not automated from any agent's Stop hook. Model-switching for adversarial review is a manual step: the operator switches models in their agent and runs pnpm run check --strict. This is simpler, agent-portable, and removes the implicit Claude Code dependency.
### §15.6 — Project tracking 
> **ADR** — Notion as single source of truth for progress — Work-in-progress state— what is planned, what is in flight, what is done— lives in Notion, on a kanban board, accessed by agents via the Notion MCP connector declared in.mcp.json. The repo does not mirror this state. There is no ROADMAP.md, no BACKLOG.md, no sprint-status file. "What is the status of LQ-042" is a Notion query, not a repo grep.
#### The LQ identifier
Every user story is identified as `LQ-XXX` where `XXX` is a three-digit zero-padded number (`LQ-001` through `LQ-999`). The format is enforced by `conventional_commit.py` and `branch_name.py` via the regex `LQ-\d{3}`. The lower bound is conservative; if the project crosses 999 stories, an ADR widens the format. 
#### Identifiers are reorderable until a backlink exists
An `LQ-XXX` number is an *ordering handle*, not an immutable key. While a ticket sits in **Backlog** it carries **no repo backlink** (the table below populates only once work starts), so its number MAY be re-sequenced freely during a board reorganisation — a bulk renumber is a sanctioned Notion operation, not a violation of the source-of-truth rule. The number **freezes** the instant the first backlink is created: an `LQ-XXX-<slug>` branch, a commit that references it, a `TODO(LQ-XXX)`, or a `// LQ-XXX` regression-test header. From that moment the id is the stable key the hooks enforce — never reused, never reassigned. (Precedent — 2026-06-09 §04 pivot: the Backlog WS5 block `LQ-513…528` was re-sequenced `→ LQ-613…628` to free a contiguous engine-v2 band; every ticket was Backlog, so no backlink broke.)

#### Where LQ-XXX appears (backlinks · never duplicated state)
| Location | Form | Enforced by |
| --- | --- | --- |
| Branch name | LQ-XXX-<kebab-slug> for feature work · adr-NNNN-<slug> for ADR-only branches · rg-<id>-<slug> for regression-fix branches | branch_name.py at pre-push |
| Commit subject or body | Conventional Commits subject; LQ-XXX reference present for any feat: · fix: · refactor: commit | conventional_commit.py at commit-msg |
| Source TODO comments | TODO(LQ-XXX): <description> | todo_format.py at pre-commit |
| Regression test headers | // LQ-XXX · originating user story | spec_validate.py regression-corpus rules · §12.7 |
| ADR frontmatter (optional) | relates-to: [LQ-XXX, LQ-YYY] | Not hook-enforced — ADRs may stand without a ticket origin |

#### What never appears in the repo
  * The _title_ , _description_ , _status_ , or _assignee_ of any LQ-XXX. The Notion card is the source. The repo carries the identifier only.
  * A list of "open tickets" or "next sprint." Notion answers this.
  * Sprint pointers in CLAUDE.md. Agents query the Notion MCP when they need sprint state — there is no stale file to mislead them.

#### MCP configuration
Two MCP servers are declared in `.mcp.json`: Notion (for project tracking) and Figma (for design-asset extraction during step 03 of the pipeline). Credentials live in environment variables (`NOTION_API_KEY`, `FIGMA_TOKEN`) — never in the repo. The `.mcp.json` field ordering is stable; reordering is a prompt-cache invalidation per §14. 

```
{
  "mcpServers": {
    "notion": {
      "command": "npx",
      "args": ["-y", "@notionhq/notion-mcp-server"],
      "env": { "NOTION_API_KEY": "${NOTION_API_KEY}" }
    },
    "figma": {
      "command": "npx",
      "args": ["-y", "figma-developer-mcp"],
      "env": { "FIGMA_API_KEY": "${FIGMA_TOKEN}" }
    }
  }
}
```

> Why Notion · not the repo — Code answers what does the library do. Notion answers what work is happening. Mixing them invites the failure mode this rule exists to avoid: a ROADMAP.md drifting weeks behind the real backlog, a sprint pointer in CLAUDE.md naming a sprint that closed last month. Notion is the durable home for state-that-changes-faster-than-commits.
