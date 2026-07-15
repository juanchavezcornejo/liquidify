"""react_styles_composed_fresh.py — LQ-audit Phase 4 (§14 · §6.7).

`@liquidify/react`'s aggregate `src/styles.css` is the authoritative stylesheet
(read directly by unit tests + `browser_floor` / `padding_symmetry` /
`forced_colors_a11y`, and loaded whole by the Storybook preview every visual
baseline renders against). The per-component CSS modules under
`src/styles/{shared.css,components/*.css}` are a **deterministic decomposition**
of it, cut by `scripts/compose_react_styles.py`, and the generator asserts
that its ordered line partition RECOMPOSES the aggregate byte-for-byte — so the
modules can never silently diverge from the stylesheet they ship alongside.

This checker keeps that composition honest: it re-runs the generator in-memory
(which re-verifies the byte-identical recompose) and fails if any committed
module is missing or stale. Triggers when the aggregate, the modules, or the
generator itself is staged.

Stage: pre-commit.
"""

from pathlib import Path

from scripts import compose_react_styles as gen
from scripts.checks._base import Checker
from scripts.lib.report import Report

FILE_GLOBS = (
    "packages/@liquidify/react/src/styles.css",
    "packages/@liquidify/react/src/styles/shared.css",
    "packages/@liquidify/react/src/styles/components/*.css",
    "scripts/compose_react_styles.py",
)

_REGEN_HINT = "run `python3 scripts/compose_react_styles.py`"


class ReactStylesComposedFresh(Checker):
    name = "react_styles_composed_fresh"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        del files  # any staged input invalidates the whole composition
        try:
            outputs = gen.build()  # raises if the partition no longer recomposes
        except SystemExit as exc:
            return [Report(checker=self.name, message=str(exc), severity="error")]

        reports: list[Report] = []
        for path, text in outputs.items():
            rel = path.relative_to(gen.REPO)
            if not path.exists():
                reports.append(Report(
                    checker=self.name,
                    message=f"missing generated module {rel} — {_REGEN_HINT}",
                    file=path,
                    severity="error",
                ))
            elif path.read_text(encoding="utf-8") != text:
                reports.append(Report(
                    checker=self.name,
                    message=f"generated module {rel} is stale — {_REGEN_HINT}",
                    file=path,
                    severity="error",
                ))
        return reports
