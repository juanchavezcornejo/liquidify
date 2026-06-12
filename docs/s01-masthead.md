§01 
## Masthead & orientation.
This is the canonical reference for the project. It is built around three locked decisions (ADR-0001/0002/0003) and the rule that every fact lives in exactly one of three durable sources. The structure, vocabulary, and operating philosophy stated here are the project's stable baseline. 
### The three durable sources of truth 
Every fact about the project lives in exactly one of three places. If a fact lives in two of them, they will drift, and reconciliation costs more than the duplication saved. The project's discipline enforces this rule throughout. 

| Source | Owns | Format · enforcement |
| --- | --- | --- |
| Code | What the library is and does. TSDoc on entry points, spec.md per component, the deterministic checkers under scripts/checks/, the design tokens. | TypeScript · Python · Style Dictionary JSON. Behaviour is enforced mechanically by the git-hook stack (§15). |
| Notion | What work is happening, what is planned, what is done. Every user story identified as LQ-\d{3}. | Kanban board accessed by agents via the Notion MCP connector. The repository carries the identifier as a backlink — never the title, status, or assignee. |
| ADRs | Why a non-obvious decision was made. Append-only history. | Minimal markdown under docs/adr/. Three foundational records are locked: 0001 (hook architecture), 0002 (coverage floors), 0003 (CSS units & tokens). The era-two charter (§24) adds ADR-0011–0015 and amends 0004/0006/0007 (0010 retired). |

### The locked decisions 
The project's discipline rests on four clusters of decisions: 

| Cluster | Sections | What it locks |
| --- | --- | --- |
| Hook architecture | §02 · §15 | Enforcement is agent-agnostic, Python-based, and git-hook-first. Locked under ADR-0001. Three stages: pre-commit, commit-msg, pre-push. A single orchestrator dispatches to per-rule checkers. |
| Coverage discipline | §12 | Component floors are 100% line + 85% branch. Glass engine is 100% line + 90% branch. The mutation probe is hook-enforced via a commit-message trailer. Locked under ADR-0002. |
| Unit & token policy | §04 · §13 | rem is the primary CSS unit. Raw values (px, em, pt, hex, rgb, hsl, oklch), inline style attributes, and Tailwind utility classes are denied in packages/*/src/**. Style Dictionary is the only source of numerical values. Locked under ADR-0003. |
| Doc-as-code | §07 · §08 · §13 · §15 · §19 · §21 · §23 | No per-directory README contract. .claude/skills/ holds three entries; there is no .claude/rules/. TSDoc on package entry points is load-bearing. Project tracking lives in Notion, per the sub-section under §15. |
| Era-two engine (§24) | §24 · §04 · §05 · §06 | The Liquid Glass component-library charter. CSS/SVG-only engine — no WebGL, no capture (D1/D2); `material` scale `frosted · regular · clear` (D6); the `<Theme>` · `<Material>` · `<Backdrop>` providers + `asChild` (D4/D7); glass obligatory with a solid a11y/perf floor (D3); pure npm distribution (D5). Locked under ADR-0011/0012/0013/0014/0015; ADR-0004/0006/0007 amended, ADR-0010 retired. |

### How to use this document 
The bible is delivered as one section per Markdown file. This is intentional: regenerating sections from memory invites silent drift, and the bible itself warns against this in §11 and §22. The twenty-three sections together form the full canonical reference. 
  *   **Casual read.** Start at [the index](<index.md>) and follow the sections in order.
  *   **Looking for a specific rule.** Use the index card grid; cards carry tags for ADR-locked sections.
  *   **Searching across sections.** Use `rg` or `grep` — all sections are plain Markdown.

> **ADR** — ADR pointersBible · normative — Every section governed by an ADR is stamped with it. ADRs live at docs/adr/0001-hook-architecture.md, docs/adr/0002-coverage-floors.md, and docs/adr/0003-css-units-and-tokens.md. When this bible and an ADR disagree, the ADR wins— and that is itself an amendment per §22.
> Code is the single source of truth for behaviour. Notion is the single source of truth for progress. ADRs record the why. Everything else is overhead. · Bible · operating principle
