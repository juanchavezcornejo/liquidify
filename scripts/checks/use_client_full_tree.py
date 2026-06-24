"""LQ-70B · B18 · checker: use_client_full_tree.py (ADR-0013, RSC boundary)

Full-tree ``"use client"`` invariant (the L47 class).

``use_client_preserved`` runs at pre-commit over the *staged* set only, so it
proves the directive is present on files a given commit happened to touch — it
is not a whole-tree invariant. A client-feature module that slipped in before
the checker existed (or in a commit that did not stage it) is never re-checked,
yet it would break a React Server Components import of the published package.

This gate re-applies the exact same rule (same predicates, imported from
``use_client_preserved`` so the two cannot drift) across **every**
``packages/@liquidify/*/src`` source file on pre-push — a true tree-wide
invariant. Green at HEAD; it exists so the RSC boundary stays whole.

Note (B18 follow-up): the *shipped* boundary is ultimately guaranteed by the
``add-use-client.mjs`` postbuild stamp on ``dist/**``, not by source directives.
A build-output assertion (does every dist entry that needs it carry the
directive?) is the stronger, ship-broken-catching check and is left as a
flagged follow-up — it needs a built ``dist/`` and so belongs in a CI build job.

Stage: pre-push — a whole-tree invariant, independent of the staged set.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks.use_client_preserved import (
    DIRECTIVE_RE,
    FEATURE_RE,
    TS_EXTS,
    _code_only,
    _in_scope,
    _strip_leading_comments,
)
from scripts.lib.report import Report

SRC_GLOB = "packages/@liquidify/*/src/**/*"


class UseClientFullTree(Checker):
    name = "use_client_full_tree"
    stage = "pre-push"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()
        for path in sorted(cwd.glob(SRC_GLOB)):
            if not path.is_file() or path.suffix.lower() not in TS_EXTS:
                continue
            posix = path.relative_to(cwd).as_posix()
            if not _in_scope(posix):
                continue
            try:
                text = path.read_text(encoding="utf-8")
            except (OSError, UnicodeDecodeError):
                continue
            if not FEATURE_RE.search(_code_only(text)):
                continue
            lines = text.splitlines()
            first = _strip_leading_comments(lines)
            has_directive = first < len(lines) and DIRECTIVE_RE.match(lines[first].strip()) is not None
            if not has_directive:
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            'client module is missing the leading `"use client"` directive '
                            "(full-tree invariant) — it uses a client-only React feature but would "
                            "break a React Server Components import of the published package (L47)."
                        ),
                        file=Path(posix),
                        line=1,
                        fix='Add `"use client"` as the first line, before any import',
                    )
                )
        return reports
