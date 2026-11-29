"""contrast_color_only.py — ADR-0019 enforcement (LQ-534).

Accessibility is colour-only: a rule scoped to an increased-contrast signal
may remap colour tokens and set an opaque background-color readability floor
(LQ-903). It must never touch the glass engine
(no `backdrop-filter`, `filter`, `box-shadow`, `transform`, `opacity`, `mask`,
`clip-path`, or any `--lq-glass-*` custom property).

Contrast scopes detected:
  - any rule whose selector contains ``[data-glass-contrast`` (app-forced); and
  - any ``@media`` block whose condition names ``prefers-contrast`` or
    ``prefers-reduced-transparency`` (the OS auto path).

``forced-colors: active`` and ``@supports not (backdrop-filter…)`` are
deliberately NOT scopes: those are mandatory OS / engine-support fallbacks that
legitimately replace the surface (ADR-0010/0021), not the "increase contrast"
path. ``prefers-reduced-motion`` is a motion concern, also out of scope.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

# Direct-in-src globs (``src/*.css``) sit alongside the nested
# (``src/**/*.css``) form: fnmatch's ``**/`` requires ≥1 intermediate dir, so
# the shared ``src/styles.css`` would otherwise go unscanned (A1 / F-4).
FILE_GLOBS = (
    "packages/*/src/*.css",
    "packages/*/src/**/*.css",
    "apps/playground/src/*.css",
    "apps/playground/src/**/*.css",
)

# Engine declarations forbidden inside a contrast scope (ADR-0019, directive 5).
FORBIDDEN_PROP_RE = re.compile(
    r"(?<![-\w])("
    r"-webkit-backdrop-filter|backdrop-filter|filter|"
    r"box-shadow|transform|perspective|opacity|"
    r"-webkit-mask|mask|clip-path|"
    r"--lq-glass-[\w-]+"
    r")\s*:",
    re.IGNORECASE,
)

# A contrast-scoped selector (app-forced).
DATA_CONTRAST_RE = re.compile(r"\[data-(?:glass|lq)-contrast")
# An a11y media condition that must stay colour-only.
A11Y_MEDIA_RE = re.compile(
    r"prefers-contrast|prefers-reduced-transparency", re.IGNORECASE
)


def _block_end(text: str, open_brace: int) -> int:
    """Index just past the `}` matching the `{` at *open_brace* (brace counting)."""
    depth = 0
    for i in range(open_brace, len(text)):
        c = text[i]
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                return i + 1
    return len(text)


def _line_of(text: str, idx: int) -> int:
    return text.count("\n", 0, idx) + 1


class ContrastColorOnly(Checker):
    name = "contrast_color_only"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for fpath in files:
            try:
                content = fpath.read_text(errors="replace")
            except OSError:
                continue
            reports.extend(self._scan(fpath, content))
        return reports

    def _scan(self, fpath: Path, css: str) -> list[Report]:
        reports: list[Report] = []
        # Walk every `{`-opened block; a block is a contrast scope when its
        # header (text since the previous `}`/`{`/start) is an a11y @media
        # condition or a [data-glass-contrast] selector. @media blocks are
        # scanned whole (their nested rules inherit the scope).
        for m in re.finditer(r"\{", css):
            brace = m.start()
            header_start = max(
                css.rfind("}", 0, brace), css.rfind("{", 0, brace)
            ) + 1
            header = css[header_start:brace]
            is_media_a11y = "@media" in header and A11Y_MEDIA_RE.search(header)
            is_data_contrast = DATA_CONTRAST_RE.search(header) is not None
            if not (is_media_a11y or is_data_contrast):
                continue
            block = css[brace : _block_end(css, brace)]
            scope = "prefers-contrast / reduced-transparency @media" if is_media_a11y else "[data-glass-contrast] rule"
            for fm in FORBIDDEN_PROP_RE.finditer(block):
                prop = fm.group(1)
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f'Engine declaration "{prop}" inside a {scope} — '
                            f"accessibility is colour-only (ADR-0019); it must "
                            f"never alter the glass engine"
                        ),
                        file=fpath,
                        line=_line_of(css, brace + fm.start()),
                        fix="Remove the engine declaration; remap only --lq-color-* / colour properties",
                    )
                )
        return reports
