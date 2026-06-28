"""LQ-70B · B19 · checker: component_loc.py

Per-component source-LOC ceiling (the picker / L26 class).

A component implementation that grows without bound becomes un-reviewable and
un-refactorable: ``picker.tsx`` reached 1050 non-blank lines (next largest
``segmented-control.tsx`` at 597) with no gate noticing. This caps the
``<name>.tsx`` implementation file at a non-blank-line ceiling, mirroring the
non-blank metric of ``loc_limits.py`` (comments count, blank lines do not) so
the number agrees with the rest of the LOC family.

Two known outliers are **grandfathered** with tight headroom so the gate ships
green today *and* actively pressures them downward as refactors land — a single
global ceiling above picker would be toothless. New components, and any growth
of the grandfathered two past their override, are blocked.

Stage: pre-commit (a file can only bloat when it is touched, so the staged-file
model of ``loc_limits`` is the right scope).
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._component_ast import is_impl
from scripts.checks.loc_limits import count_non_blank
from scripts.lib.report import Report

# Non-blank-line ceiling for a component `<name>.tsx`. Healthy controls sit
# well under this (the largest non-grandfathered impl is slider at 465).
DEFAULT_CEILING = 550

# Grandfathered outliers: current non-blank count + a little slack. Ratchet
# these DOWN as the refactors land; never up. Tracked for split follow-ups.
#   picker            1050 → 1100   (refactor: extract menu/wheel/segmented sub-impls)
#   segmented-control  597 →  650   (refactor: extract the drag/keyboard controller)
OVERRIDES: dict[str, int] = {
    "picker": 1100,
    "segmented-control": 650,
}


class ComponentLoc(Checker):
    name = "component_loc"
    file_globs = ("packages/@liquidify/react/src/components/*/*.tsx",)
    stage = "pre-commit"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for path in files:
            comp = is_impl(path)
            if not comp or not path.exists():
                continue
            actual = count_non_blank(path)
            ceiling = OVERRIDES.get(comp, DEFAULT_CEILING)
            if actual <= ceiling:
                continue

            grandfathered = comp in OVERRIDES
            detail = (
                f"its grandfathered override ({ceiling}) — ratchet the refactor down, "
                "do not raise the override"
                if grandfathered
                else f"the {DEFAULT_CEILING}-line component-source ceiling — split it into "
                "shared sub-components/primitives"
            )
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"{path.as_posix()}: {actual} non-blank lines exceeds {detail} (L26)."
                    ),
                    file=path,
                    fix="Extract cohesive sub-components or shared primitives to get under the ceiling",
                )
            )
        return reports
