#!/usr/bin/env python3
"""LQ-626 · agent-agnostic bible-context loader.

Reads the ENTIRE project bible — every numbered section under ``docs/`` (``s01``
through ``s23``) plus every ADR (``docs/adr/*.md``) — and writes them to stdout
so any agent (Claude Code, OpenCode, Codex) can pull the full canon into context
for planning. Full content verbatim, not filtered or summarised. It reads only
``docs/`` files; it never fetches Notion tickets (work-in-progress lives there,
not the canon — see AGENT_HOOKS.md "Three sources of truth").

Usage: ``python3 scripts/load_bible.py``  (or ``pnpm bible``)
"""

from __future__ import annotations

import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DOCS = REPO_ROOT / "docs"


def bible_files() -> list[Path]:
    """Numbered bible sections (``docs/sNN-*.md``) then every ADR, both sorted."""
    sections = sorted(DOCS.glob("s[0-9][0-9]-*.md"))
    adrs = sorted((DOCS / "adr").glob("*.md"))
    return sections + adrs


def render() -> str:
    """Concatenate every bible file, each preceded by a ``===== path =====`` marker."""
    parts: list[str] = []
    for f in bible_files():
        rel = f.relative_to(REPO_ROOT).as_posix()
        parts.append(f"\n\n===== {rel} =====\n\n")
        parts.append(f.read_text(encoding="utf-8"))
    return "".join(parts)


def main() -> int:
    if not bible_files():
        print("[load_bible] no bible files found under docs/", file=sys.stderr)
        return 1
    sys.stdout.write(render())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
