"""LQ-70B · B12 · checker: finite_guard_adopted.py

Enforce that finite-number guarding goes through the one tested home.

A11y-critical: an unguarded NaN / ±Infinity numeric prop poisons clamp/quantise
math into ``aria-valuenow="NaN"`` (the A9 defect class). A9 fixed it three times
inline — Slider, Stepper, ProgressIndicator each hand-rolled the same
``Number.isFinite`` coerce/clamp. B12 consolidated those into the shared util
``src/shared/finite.ts`` (``clampFinite`` / ``coerceFinite``).

This gate keeps the consolidation honest: a component impl that hand-rolls a
finite guard (the ``Number.isFinite(`` signal) MUST import the shared util rather
than re-implement it. Keying on the *guard signal* — not on the presence of a
numeric prop — avoids the false positive on text-field's ``LineLimit.min/max``
(a row-range with no finite guard, which is correctly left alone).

Green at HEAD with NO grandfather: after the B12 migration the three numeric
controls each still carry a residual ``Number.isFinite`` (a step/determinate
policy that legitimately stays inline) AND import the shared util, so they pass;
no other component hand-rolls a finite guard. The gate then bites the next
component that re-implements the A9 guard instead of adopting the util.

Severity ``error``. Stage: pre-commit.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

COMPONENT_ROOT = "packages/@liquidify/react/src/components"

# A hand-rolled finite guard.
FINITE_GUARD_SIGNAL = "Number.isFinite("

# Any import of the shared finite util (relative path tail is stable regardless
# of nesting depth).
SHARED_FINITE_IMPORT = "shared/finite"


class FiniteGuardAdopted(Checker):
    name = "finite_guard_adopted"
    stage = "pre-commit"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()
        root = cwd / COMPONENT_ROOT
        if not root.is_dir():
            return reports

        for entry in sorted(root.iterdir()):
            if not entry.is_dir():
                continue
            name = entry.name
            impl = entry / f"{name}.tsx"
            if not impl.is_file():
                continue
            text = impl.read_text(encoding="utf-8", errors="ignore")
            if FINITE_GUARD_SIGNAL in text and SHARED_FINITE_IMPORT not in text:
                reports.append(Report(
                    checker=self.name, severity="error",
                    message=(f"component '{name}' hand-rolls a finite guard "
                             f"({FINITE_GUARD_SIGNAL}…) but does not import the shared finite util "
                             f"('{SHARED_FINITE_IMPORT}') — the A9 NaN/±Infinity guard must be the one "
                             "tested home, not re-implemented per component (B12)."),
                    file=impl.relative_to(cwd),
                    fix="Replace the inline Number.isFinite clamp/coerce with clampFinite/coerceFinite "
                        "from ../../shared/finite",
                ))
        return reports
