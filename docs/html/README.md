# Liquidify Bible — Contents

The canonical reference for the `@liquidify/react` project. Open `index.html` in
a browser to navigate it.

## Layout

```
docs/
├── index.html                 ← start here · menu for all 23 sections
├── styles.css                 ← shared stylesheet · referenced by every section file
│
├── s01-masthead.html          ← version stamps, orientation, three-source-of-truth rule
├── s02-pillars.html           ← the four pillars
├── s03-naming.html            ← naming & identity
├── s04-glass-engine.html      ← four-layer renderer + CSS unit policy (ADR-0003)
├── s05-platform-variants.html ← iOS / iPadOS / macOS contract
├── s06-api-design.html        ← SwiftUI ↔ web prop mapping
├── s07-repo-structure.html    ← shape on disk; no per-directory README contract
├── s08-claude-dir.html        ← the .claude directory
├── s09-model-routing.html     ← Haiku / Sonnet / Opus routing
├── s10-pipeline.html          ← nine-step per-component pipeline
├── s11-spec.html              ← spec as source of truth
├── s12-testing.html           ← testing discipline + coverage floors (ADR-0002)
├── s13-docs-as-code.html      ← TSDoc as load-bearing documentation
├── s14-token-economy.html     ← token economy
├── s15-hooks-and-tracking.html← agent-agnostic git-hook stack (ADR-0001) + Notion tracking
├── s16-multidev.html          ← multi-developer workflow
├── s17-roadmap.html           ← roadmap & sprints
├── s18-risk-register.html     ← risk register
├── s19-adrs.html              ← open decisions / ADRs
├── s20-out-of-scope.html      ← out of scope
├── s21-bootstrap.html         ← bootstrap checklist (five workstreams)
├── s22-amendment.html         ← amendment protocol
├── s23-glossary.html          ← glossary & cross-reference
│
└── adr/
    ├── 0001-hook-architecture.md
    ├── 0002-coverage-floors.md
    └── 0003-css-units-and-tokens.md
```

There is no build step — the sections are static HTML sharing `styles.css`. To
read a section's prose without markup: `sed -e 's/<[^>]*>//g' s04-glass-engine.html`.

## The three sources of truth

| Source | Owns | Lives in |
|---|---|---|
| **Code** | What the library is and does | `packages/`, TSDoc, `scripts/checks/`, `spec.md` files |
| **Notion** | What work is happening | Kanban, `LQ-XXX` identifiers, accessed via the Notion MCP |
| **ADRs** | Why decisions were made | `docs/adr/NNNN-*.md` — three locked |

## Seeding Notion tickets

§21 (Bootstrap checklist) maps the work surface to five workstreams. A workable
default for ticket granularity:

- **Workstream 1 (Foundation):** ~6 tickets
- **Workstream 2 (Hook stack):** ~30 tickets (one per checker + orchestrator + shims)
- **Workstream 3 (Tokens):** ~8 tickets (one per token category + build + README)
- **Workstream 4 (Glass + Button):** ~15 tickets (engine layers + 9 pipeline steps)
- **Workstream 5 (Agent wiring):** ~12 tickets (subagents, commands, skills, MCP)

Total: ~70 tickets at project start.

## Amending the bible

Follow the §22 protocol. Structural changes (a rule changes) require a new ADR
(`docs/adr/0004-*.md`) first, then edits only to the affected section file(s).
Editorial and clarifying changes bump the patch / minor version with no ADR.
