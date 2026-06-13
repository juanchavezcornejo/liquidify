---
description: Load the full project bible (docs/sNN-*.md) + all ADRs into context
---

## `/load-bible`

Pulls the ENTIRE canon into context before planning — every bible section
(`docs/s01..s24-*.md`) and every ADR (`docs/adr/*.md`), full text, unfiltered.
Use at the start of a planning session that spans the engine, conventions, or
roadmap. Does **not** read Notion tickets — work-in-progress lives there, not
the canon (AGENT_HOOKS.md "Three sources of truth").

### Delegation
Run `pnpm bible` (alias for `python3 scripts/load_bible.py`) and read its full
stdout into context. Agent-agnostic — Claude Code, OpenCode, and Codex invoke
the same script; nothing here is enforcement.
