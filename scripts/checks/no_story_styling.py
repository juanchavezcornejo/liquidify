"""no_story_styling.py — ADR-0022 enforcement (LQ-534).

Component-catalog stories carry NO bespoke styling: no inline ``style={…}`` and
no ``className=``. Layout and captions come only from the sanctioned
``story-kit`` primitives (Stack/Row/Caption/StorySection), so every catalog page
stays a 1:1, theme-correct view of the real component + engine.

Scope (the catalog only):
  - ``apps/playground/src/stories/components/**/*.stories.tsx``
  - ``packages/@liquidify/react/src/components/**/*.stories.tsx``

The dev-tooling inspectors ``Engine``/``Motion``/``Tokens``
(``apps/playground/src/stories/*.stories.tsx``, top level) are the documented
ADR-0022 carve-out — their bespoke styling is intrinsic — and are not in scope.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

FILE_GLOBS = (
    "apps/playground/src/stories/components/*.stories.tsx",
    "packages/@liquidify/react/src/components/*.stories.tsx",
)

INLINE_STYLE_RE = re.compile(r"\bstyle\s*=\s*\{")
CLASSNAME_RE = re.compile(r"\bclassName\s*=")


class NoStoryStyling(Checker):
    name = "no_story_styling"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for fpath in files:
            try:
                content = fpath.read_text(errors="replace")
            except OSError:
                continue
            for lineno, line in enumerate(content.splitlines(), start=1):
                if INLINE_STYLE_RE.search(line):
                    reports.append(
                        Report(
                            checker=self.name,
                            severity="error",
                            message="Inline style={{}} in a catalog story is banned (ADR-0022) — "
                            "compose story-kit primitives (Stack/Row/Caption/StorySection) instead",
                            file=fpath,
                            line=lineno,
                            fix="Move layout/captions into a story-kit primitive",
                        )
                    )
                if CLASSNAME_RE.search(line):
                    reports.append(
                        Report(
                            checker=self.name,
                            severity="error",
                            message="className in a catalog story is banned (ADR-0022) — "
                            "stories render components 1:1 with no local styling",
                            file=fpath,
                            line=lineno,
                            fix="Remove the className; use a story-kit primitive or a component prop",
                        )
                    )
        return reports
