"""theme_aware_color.py — ADR-0020 enforcement (LQ-534).

Text colour in a catalog story or a lab demo must flip with `<Theme>`: it may be
a `light-dark()` expression or a `var(--lq-color-*)` token, but never a raw
scheme-locked literal (`#…`, `rgb(a)`, `hsl(a)`, `oklch`). A bare literal is the
recurring "black text in dark mode" bug — it never changes with the scheme.

Detection keys on a text `color:` whose value *starts* with a raw literal.
`light-dark(rgba(…), rgba(…))` and `var(--lq-color-…)` start with `light-dark(`
or `var(` respectively, so they pass; the raw literals inside a `light-dark()`
are theme-aware and intentional.

Scope:
  - catalog stories — ``apps/playground/src/stories/components/*.stories.tsx``
    and ``packages/@liquidify/react/src/components/*.stories.tsx``;
  - lab demos — ``apps/playground/src/lab/**`` (rendering source only);
  - story-kit primitives — ``packages/@liquidify/react/src/story-kit/*.tsx``
    (B16: the sanctioned styling layer; its inline ``color:`` must flip with
    ``<Theme>`` too — closes the L156 PATH blind spot where ``primitives.tsx``
    was scanned by neither this nor ``restricted_colors``).
Skipped: test / e2e / generated files. The ``Engine``/``Motion``/``Tokens``
dev-tooling inspectors (top-level ``stories/*.stories.tsx``) are out of scope
(ADR-0020 carve-out).
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

FILE_GLOBS = (
    "apps/playground/src/stories/components/*.stories.tsx",
    "packages/@liquidify/react/src/components/*.stories.tsx",
    "apps/playground/src/lab/*.tsx",
    "packages/@liquidify/react/src/story-kit/*.tsx",
)

# A text `color:` (not background-color/borderColor/colorScheme) whose value
# begins with a raw colour literal. `(?<![-\w])` rejects `background-color` /
# `--lq-glass-…color`; the value alternatives reject `light-dark(` and `var(`.
RAW_TEXT_COLOR_RE = re.compile(
    r"""(?<![-\w])color\s*:\s*["']?\s*(#[0-9a-fA-F]{3,8}|rgba?\s*\(|hsla?\s*\(|oklch\s*\()""",
)


def _skip(path: Path) -> bool:
    p = path.as_posix()
    return p.endswith((".test.tsx", ".test.ts", ".e2e.spec.ts")) or "/generated/" in p


class ThemeAwareColor(Checker):
    name = "theme_aware_color"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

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
                for m in RAW_TEXT_COLOR_RE.finditer(line):
                    reports.append(
                        Report(
                            checker=self.name,
                            severity="error",
                            message=f'Scheme-locked text colour "{m.group(1)}…" never flips with <Theme> '
                            f"(ADR-0020) — wrap it in light-dark() or use a var(--lq-color-*) token",
                            file=fpath,
                            line=lineno,
                            fix="color: light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))",
                        )
                    )
        return reports
