§ How the bible is organised 
## Twenty-four sections.
The canonical reference for the project, one section per file. Front matter sets orientation; the architecture, repository, pipeline, and operations sections define the build; the reference sections record scope, risks, and decisions. Sections with an ADR badge are governed by a locked decision in `docs/adr/`. 
Front matter
[ §01  Masthead & orientation Version stamps, audience, the locked decisions, and the three-source-of-truth rule. ](<s01-masthead.md>) [ §02  The four pillars Pillar 2 ("CLAUDE.md is intent, hooks are enforcement") · agent-agnostic git-hook enforcement. ](<s02-pillars.md>) [ §03  Naming & identity The `@liquidify/react` scope and the trademark-risk rationale. ](<s03-naming.md>)
Architecture
[ §04 ADR-0003 ADR-0009  Glass engine Three-layer CSS/SVG renderer — no capture, no WebGL — plus the backdrop-volatility, perf, shape, and animation models. CSS unit policy locked under ADR-0003 — `rem`-primary, tokens-only. ](<s04-glass-engine.md>) [ §05 ADR-0014  Platform variant iOS only. The iOS values are the single `:root` baseline; no `data-platform`, no platform provider. ](<s05-platform-variants.md>) [ §06 ADR-0010 ADR-0011  API design The `<Theme>` · `<Material>` · `<Backdrop>` providers, the `frosted · regular · clear` material scale, the a11y contract, and the SwiftUI ↔ web prop mapping. ](<s06-api-design.md>)
Repository & agents
[ §07  Repository structure No per-directory README contract. TSDoc is load-bearing. Only four READMEs. ](<s07-repo-structure.md>) [ §08  The .claude directory Three skills. Hooks live in `.githooks/`, not `.claude`. Two MCP servers. ](<s08-claude-dir.md>) [ §09  Model routing 80/15/5 Haiku/Sonnet/Opus tier-share. The routing matrix and verification protocol. ](<s09-model-routing.md>)
Pipeline & verification
[ §10  Vertical sprint pipeline Nine-step per-component pipeline. ](<s10-pipeline.md>) [ §11  Spec as source of truth The eleven-section spec schema, validator, and sprint-freeze rule. ](<s11-spec.md>) [ §12 ADR-0002  Testing discipline Coverage floors: 100% line / 85% branch on components, 90% branch on glass. Mutation probe hook-enforced. ](<s12-testing.md>) [ §13  Documentation as code TSDoc on package entry points is load-bearing. No per-directory READMEs. Code _is_ the doc. ](<s13-docs-as-code.md>) [ §25  Component-build playbook The six-phase flow, the patterns that worked, and the friction to design out. (s24 left free.) ](<s25-component-build-playbook.md>)
Operations
[ §14  Token economy Compounding token mechanisms and prompt-cache protection. ](<s14-token-economy.md>) [ §15 ADR-0001  Hooks & project tracking Agent-agnostic git-hook stack. Python orchestrator, three stages. Notion + LQ-XXX identifiers. ](<s15-hooks-and-tracking.md>) [ §16  Multi-developer workflow Tool-pinning matrix, worktrees, and parallel session policy. ](<s16-multidev.md>)
Roadmap & records
[ §17  Roadmap & sprints The P0–P4 phase sequence; active sprint state lives in Notion (see §15). ](<s17-roadmap.md>) [ §18  Risk register Risks with triggers, mitigations, and owners. ](<s18-risk-register.md>) [ §19  Decisions / ADRs Twenty ADRs locked, contiguous from 0001. ](<s19-adrs.md>)
Reference
[ §20  Out of scope Web Components, CI/CD, telemetry, marketing — deferred. ](<s20-out-of-scope.md>) [ §21  Bootstrap checklist Milestones aligned to the five workstreams: foundation, hook stack, tokens, glass engine + Button, agent wiring. ](<s21-bootstrap.md>) [ §22  Amendment protocol How locked decisions are overridden via ADR. ](<s22-amendment.md>) [ §23  Glossary & cross-reference Terms: LQ-XXX, hook stages, ADR-0001/0002/0003, plus the core vocabulary. ](<s23-glossary.md>)
¶The three durable sources of truth 
## Code · Notion · ADRs.
Every fact about the project lives in exactly one of three places. If it lives in two, they will drift, and reconciliation costs more than the duplication saved. 

| Source | Owns | Format · enforcement |
| --- | --- | --- |
| Code | What the library is and does. TSDoc, spec.md, scripts/checks/, tokens. | TypeScript, Python, Style Dictionary JSON. Enforced by the deterministic hook stack (§15). |
| Notion | What work is happening, what is planned, what is done. User stories keyed by LQ-\d{3}. | Kanban board accessed via the Notion MCP connector. No mirror in the repo. Backlinks via commits, branches, regression test headers. |
| ADRs | Why a decision was made. Append-only history. | Minimal markdown under docs/adr/. Twenty locked records, contiguous from 0001 (hook architecture), 0002 (coverage floors), 0003 (CSS units & tokens) onward. |

> HeuristicBible · operating principle — If you're about to write Markdown, ask which of the three this fact belongs to. If the answer is "none of them," the fact probably isn't worth writing down at all. If the answer is "two of them," pick one and link from the other. The MD-hell pattern is the failure mode this rule is built to avoid.
[§01 · Masthead ](<s01-masthead.md>)
