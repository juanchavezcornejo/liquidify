"""LQ-70B · B16 · checker: themed_style.py

Property-blind raw-colour scanner for the story-kit primitives (the L155/L156
class).

``theme_aware_color`` guards only the text ``color:`` property, and
``restricted_colors`` only scans component ``*.tsx`` — so a raw ``rgba()`` on a
``border`` in ``story-kit/primitives.tsx`` slipped through on BOTH the property
and path axes (L156). Bucket A removed that specific literal (commit 7d935d3),
but nothing stops it (or a raw ``background`` / ``box-shadow`` / ``outline``)
coming back.

The story-kit primitives are the one sanctioned inline-styling layer, and their
own TSDoc promises "values are ``--lq-*`` tokens, no scheme-locked literals".
This gate makes that promise enforceable: **no raw colour literal of any kind
may appear in a story-kit ``*.tsx``**, on any property, unless it sits inside a
``light-dark(...)`` expression (where the two scheme-locked stops are
intentional and theme-aware — the same carve-out ``theme_aware_color`` makes).
Every colour must be a ``var(--lq-*)`` token or a ``light-dark()`` wrapping
tokens.

Scope: ``packages/@liquidify/react/src/story-kit/*.tsx`` (excluding tests).
Catalog stories are already literal-free via ``no_story_styling`` (no inline
``style`` / ``className`` at all); lab demos are an intentional system-colour
carve-out and are out of scope here.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

FILE_GLOBS = ("packages/@liquidify/react/src/story-kit/*.tsx",)

# Any raw colour literal: hex (#rgb..#rrggbbaa), rgb()/rgba(), hsl()/hsla(),
# oklch(). Property-blind by design — story-kit may carry NONE of these outside
# a light-dark() stop.
RAW_COLOR_RE = re.compile(r"#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch)\s*\(")


def _skip(path: Path) -> bool:
    return path.as_posix().endswith((".test.tsx", ".test.ts", ".e2e.spec.ts"))


class ThemedStyle(Checker):
    name = "themed_style"
    file_globs = FILE_GLOBS
    stage = "pre-commit"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for fpath in files:
            if _skip(fpath):
                continue
            try:
                content = fpath.read_text(errors="replace")
            except OSError:
                continue
            for lineno, line in enumerate(content.splitlines(), start=1):
                # The two scheme-locked stops inside a light-dark() are
                # intentional and theme-aware (same carve-out as theme_aware_color).
                if "light-dark(" in line:
                    continue
                m = RAW_COLOR_RE.search(line)
                if m:
                    reports.append(
                        Report(
                            checker=self.name,
                            severity="error",
                            message=(
                                f'story-kit carries a raw colour literal "{m.group(0)}…" — '
                                f"primitives must use only var(--lq-*) tokens (or light-dark() "
                                f"wrapping tokens), on every property, not just `color:` (L156)."
                            ),
                            file=fpath,
                            line=lineno,
                            fix="Replace with a var(--lq-color-*) token reference",
                        )
                    )
        return reports
