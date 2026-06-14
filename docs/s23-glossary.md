§23 
## Glossary & cross-reference.
Definitions kept short. Every term either points to the canonical bible section that owns it or, where the term names a code artefact, to the file path that embodies it. The first table covers the vocabulary introduced by ADRs 0001–0003 and the project-tracking sub-section; the second covers the rest. 
### ADR & tracking vocabulary 
| Term | Definition |
| --- | --- |
| ADR-0001 | Hook architecture decision. Locks the agent-agnostic Python git-hook stack. docs/adr/0001-hook-architecture.md. Governs §15. |
| ADR-0002 | Coverage-floor decision. 100% line, 85% branch on components, 90% branch on glass. Mutation probe hook-enforced. docs/adr/0002-coverage-floors.md. Governs §12 floors. |
| ADR-0003 | CSS units & tokens decision. rem-primary, tokens-only, no raw values in component source. docs/adr/0003-css-units-and-tokens.md. Fills a previously-undecided gap. |
| AGENT_HOOKS.md | Repo-root document (~40 lines) explaining the agent-extension contract. The git-hook stack is the source of truth; agent-specific hooks (Claude Code, Codex, OpenCode) may layer on top as a superset, never a substitute. |
| Checker | A Python class under scripts/checks/ implementing the rule for one concern. Each declares name, stage, file_globs, severity, and a check(files) method. See §15.3. |
| commit-msg (hook) | Second git-hook stage. Validates the commit message. Enforces Conventional Commits, the LQ-\d{3} reference, and the Mutation-Probe: trailer when test files are touched. Budget: < 1s. |
| Hook stage | One of three native git events at which deterministic checks fire: pre-commit, commit-msg, pre-push. Each has a time budget and a scope (§15.1). |
| LQ-XXX | Identifier for a user story in Notion. Format: LQ-\d{3} (zero-padded, three digits). Backlinked from branches, commits, TODOs, regression test headers. Never the carrier of state — Notion is the source. §15.6. |
| Mutation probe | A one-line patch to the implementation that should make a new test fail. Recorded as a Mutation-Probe: trailer in the commit body when a test file is touched. Hook-enforced at commit-msg. The load-bearing falsifiability check (§12.3). |
| Notion MCP | The Model Context Protocol connector to Notion declared in .mcp.json. The channel through which agents query and update the kanban board. Credentials sourced from NOTION_API_KEY. |
| no_raw_css_units | The deterministic checker that enforces ADR-0003. Denies px / em / pt, raw colors, inline style attrs, Tailwind utility classes in packages/*/src/**. Suggests the closest available token in its error output. |
| Orchestrator | scripts/check.py. The single entry point for the deterministic check stack. Reads --stage, dispatches to checkers, aggregates results, exit-codes. Invoked by git hooks, by CI, and directly by operators via pnpm run check. |
| pre-commit (hook) | First git-hook stage. Cheap checks on changed files only. Budget: < 5s on a typical commit. The bulk of the deterministic stack lives here. |
| pre-push (hook) | Third git-hook stage. Heavy checks before the branch leaves the developer's machine. Typecheck, full test suite, coverage floors, visual regression on changed components, branch-name format. Budget: < 90s. |
| --strict (flag) | Optional flag to scripts/check.py. Exits on the first error rather than collecting; tight feedback loop for agents and CI. |
| Three durable sources of truth | Code (what the library is and does), Notion (what work is happening), ADRs (why decisions were made). The project's operating principle: every fact belongs to exactly one of the three. |
| Viewport matrix | The Tailwind-aligned set of viewport widths (sm/md/lg/xl/2xl + sub-sm). The library ships a single platform (iOS), so the matrix is viewport-only — no platform axis. Declared per-component in spec § 7; enforced by viewport_matrix.py. §12.5. |

### Core vocabulary 
Brief reminders of the project's core vocabulary. Full definitions live in their owning sections of the bible. 

| Term | One-line reminder | Owning § |
| --- | --- | --- |
| Adversarial review | Cross-model second-pass on a diff before commit. Manual (§15.5). | §09 |
| Amendment protocol | The process for changing a locked decision via ADR. | §22 |
| Bible | This document. Canonical reference; if it's silent on a topic that goes wrong, file an amendment. | §01 |
| `<Theme type>` | Scheme provider — `light · dark · system`, default `light`. Exported from `@liquidify/glass`. | §06 |
| `<Material default>` | Glass-material provider + filter-host mount — default `regular`. | §06 |
| `<Backdrop type>` | Backdrop-volatility / perf scope — `static · low · high`, default `low`. | §04 · §06 |
| Backdrop warp | SVG-displacement refraction of the live backdrop. Chrome only; Safari/FF get frost + the static specular rim, no warp. | §04 |
| Liquid lens | Interaction-driven spring morph on the glass surface (all browsers). | §04 |
| Render mode | idle · lens-only · live — derived from `<Backdrop type>`. | §04 |
| Solid | The unnamed opaque accessible fallback surface — not a `material` value. | §06 |
| Contrast floor | Token defining the minimum tint opacity that guarantees 4.5:1 contrast. | §04 |
| Doc-fetcher | Subagent that fetches and caches HIG pages. Orchestrator never reads raw HIG. | §08, §10 |
| Falsifiable verification | Every status claim names what would have falsified it. No "looks good" prose. | §12.6 |
| Figma extractor | Subagent that pulls design tokens and component anatomy from Figma. | §08, §10 |
| Three layers | L1 SVG refraction · L2 backdrop blur/saturate · L3 tint/specular. CSS/SVG only, no L4. | §04 |
| Glass engine | @liquidify/glass. The three-layer CSS/SVG renderer + `<Material>`/`<Backdrop>` + token resolution. | §04 |
| Locked spec | A spec.md whose hash is recorded in spec_locked.json; immutable for the sprint. | §11 |
| Platform variant | iOS only. iPadOS / macOS token sources archived, not rendered (ADR-0014). | §05 |
| Regression corpus | The tests/regression/RG-*.test.ts archive. One file per fixed bug, forever. | §12.7 |
| Routing matrix | The Haiku/Sonnet/Opus assignment for each task class. 80/15/5 sustained target. | §09 |
| Spec validate | spec_validate.py. Schema check on spec.md; runs at pre-commit. | §11, §15 |
| Spec-writer | Subagent that authors spec.md against the §11 schema. | §08, §10 |
| Sprint freeze | A locked spec is read-only for the sprint duration. Mutation needs an ADR. | §11 |
| Subagent | An isolated worker with its own context window. Seven defined; cap at 60-line system prompts. | §08 |
| Material scale | Per-element glass clarity: `frosted · regular · clear`, plus the solid a11y/perf fallback. | §06 |
| Token economy | The discipline of treating context-window tokens as a budgeted resource. | §14 |

### Cross-reference map 
Where to look first for each category of concern: 

| If you're looking for… | Start at |
| --- | --- |
| What the library does | The component's spec.md, then TSDoc on its export |
| Why a decision was made | docs/adr/ — the locked decisions 0001–0020; see §19 |
| What work is happening | Notion via the MCP connector — never a repo file |
| How a rule is enforced | scripts/checks/<rule>.py — the rule is the checker |
| How to add a token | packages/@liquidify/tokens/README.md + src/raw/ |
| How to write a spec | .claude/skills/spec-authoring/SKILL.md + §11 |
| How to write an ADR | .claude/skills/adr-writer/SKILL.md + §19 template |
| How to extend agent behaviour | AGENT_HOOKS.md at the repo root + §15.5 |

> If the bible is silent on a topic and something goes wrong, that is itself a defect. File an amendment under §22. · Bible · operating principle
