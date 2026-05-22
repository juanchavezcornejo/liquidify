# Liquidify Bible — Contents

The canonical reference for the `@liquidify/react` project. The bible lives as
Markdown in `docs/`. The HTML versions in this directory are a
browser-friendly rendering — the `.md` files are the source of truth.

## Layout

```
docs/
├── index.md                   ← start here · menu for all 23 sections
│
├── s01-masthead.md            ← version stamps, orientation, three-source-of-truth rule
├── s02-pillars.md             ← the four pillars
├── s03-naming.md              ← naming & identity
├── s04-glass-engine.md        ← four-layer renderer + CSS unit policy (ADR-0003)
├── s05-platform-variants.md   ← iOS / iPadOS / macOS contract
├── s06-api-design.md          ← SwiftUI ↔ web prop mapping
├── s07-repo-structure.md      ← shape on disk; no per-directory README contract
├── s08-claude-dir.md          ← the .claude directory
├── s09-model-routing.md       ← Haiku / Sonnet / Opus routing
├── s10-pipeline.md            ← nine-step per-component pipeline
├── s11-spec.md                ← spec as source of truth
├── s12-testing.md             ← testing discipline + coverage floors (ADR-0002)
├── s13-docs-as-code.md        ← TSDoc as load-bearing documentation
├── s14-token-economy.md       ← token economy
├── s15-hooks-and-tracking.md  ← agent-agnostic git-hook stack (ADR-0001) + Notion tracking
├── s16-multidev.md            ← multi-developer workflow
├── s17-roadmap.md             ← roadmap & sprints
├── s18-risk-register.md       ← risk register
├── s19-adrs.md                ← open decisions / ADRs
├── s20-out-of-scope.md        ← out of scope
├── s21-bootstrap.md           ← bootstrap checklist (five workstreams)
├── s22-amendment.md           ← amendment protocol
├── s23-glossary.md            ← glossary & cross-reference
│
└── adr/
    ├── 0001-hook-architecture.md
    ├── 0002-coverage-floors.md
    └── 0003-css-units-and-tokens.md
```

The `.md` files are plain Markdown — no build step required. The `html/`
directory contains a browser-friendly rendering derived from them.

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
