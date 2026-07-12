"""visual_threshold_contract.py — §12 gate table (LQ-audit).

`toHaveScreenshot()` assertions across the e2e suite set only
`maxDiffPixelRatio` — the RATIO threshold — and never the companion
`maxDiffPixels` ABSOLUTE-pixel threshold `visual_regression.py`'s own
docstring documents as the enforced contract ("maxDiffPixelRatio <= 0.002
AND maxDiffPixels <= 50"). A ratio-only threshold is dangerous at small
crop sizes: a tiny screenshot (e.g. a single control's bounding box) can
tolerate a large ABSOLUTE pixel diff before the ratio trips, silently
widening the real acceptance window far past what a human reviewer
approved.

This checker requires every `toHaveScreenshot(...)` call to set BOTH
`maxDiffPixelRatio` and `maxDiffPixels` in its options object.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

FILE_GLOBS = (
    "packages/*/src/**/*.e2e.spec.ts",
    "tests/**/*.e2e.spec.ts",
)

CALL_NEEDLE = "toHaveScreenshot("


def _find_calls(src: str) -> list[tuple[int, int, str]]:
    """Return (start_offset, line_number, call_text) for each balanced
    `toHaveScreenshot(...)` call in *src*."""
    calls: list[tuple[int, int, str]] = []
    idx = 0
    while True:
        start = src.find(CALL_NEEDLE, idx)
        if start == -1:
            break
        open_paren = start + len(CALL_NEEDLE) - 1
        depth = 0
        end = None
        for i in range(open_paren, len(src)):
            ch = src[i]
            if ch == "(":
                depth += 1
            elif ch == ")":
                depth -= 1
                if depth == 0:
                    end = i
                    break
        if end is None:
            # Unbalanced — bail out of this call, keep scanning after it.
            idx = start + len(CALL_NEEDLE)
            continue
        call_text = src[start : end + 1]
        line_no = src.count("\n", 0, start) + 1
        calls.append((start, line_no, call_text))
        idx = end + 1
    return calls


class VisualThresholdContract(Checker):
    name = "visual_threshold_contract"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for fpath in files:
            try:
                src = fpath.read_text(errors="replace")
            except OSError:
                continue
            reports.extend(self._scan(fpath, src))
        return reports

    def _scan(self, fpath: Path, src: str) -> list[Report]:
        reports: list[Report] = []
        for _start, line_no, call_text in _find_calls(src):
            has_ratio = "maxDiffPixelRatio" in call_text
            # `maxDiffPixels` never appears as a substring of
            # `maxDiffPixelRatio` (they diverge at the 13th char), so a
            # plain substring check for the exact key name is unambiguous.
            has_absolute = "maxDiffPixels" in call_text
            missing = []
            if not has_ratio:
                missing.append("maxDiffPixelRatio")
            if not has_absolute:
                missing.append("maxDiffPixels")
            if missing:
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"toHaveScreenshot() is missing {', '.join(missing)} "
                            f"— screenshot assertions must set BOTH a ratio AND "
                            f"an absolute-pixel threshold"
                        ),
                        file=fpath,
                        line=line_no,
                        fix=(
                            "Add the missing threshold(s), e.g. "
                            "{ maxDiffPixelRatio: 0.002, maxDiffPixels: 50 }"
                        ),
                    )
                )
        return reports
