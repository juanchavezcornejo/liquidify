"""LQ-70B · B9 · checker: state_baselines.py

Require per-state visual baselines, not one composite default-story shot (the
L17 class).

Visual regression today commits a single ``@visual`` baseline per component (the
default story), so a disabled/focus styling regression renders green — the
baseline never captured those states. This gate requires a committed baseline
for each high-value interaction state.

The eight components that ship today are **grandfathered** (their per-state PNGs
are a RED backfill: generating + human-reviewing real-browser screenshots is out
of a checker's scope — see the LQ-70B execution notes), so the gate is green now
and bites the *next* component, preventing the class from recurring. As each
existing component's per-state baselines land, remove it from
:data:`GRANDFATHERED`.

A component has a baseline for a state when a committed PNG under
``tests/__screenshots__`` sits in that component's slice of the tree and names
the state. Severity ``warning`` (visual-coverage gate; CI ``--strict`` enforces).

Stage: pre-push.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

COMPONENT_ROOT = "packages/@liquidify/react/src/components"
SCREENSHOT_ROOT = "tests/__screenshots__"

# The universal minimum interaction states every interactive component must
# baseline. (Component-specific states — button "loading", a future text-field
# "error" — are a richer follow-up.)
REQUIRED_STATES = ("disabled", "focused")

# Genuinely non-interactive components have no disabled/focused states to
# baseline (no focusable element, no interaction). Unlike GRANDFATHERED — a
# temporary backfill list — these are exempt by construction. ``text`` is a
# typography primitive (a plain `<span>`/`<p>`); it never enters those states.
# ``label`` (icon+title pairing), ``group-box`` (titled container), ``gauge``
# (role=meter read-only display), ``labeled-content`` (label/value row) and the
# ``form`` (role=group) layout primitive are the same by construction — static
# presentational nodes with no focus/disabled state to baseline.
NON_INTERACTIVE = frozenset(
    {"code", "figure", "heading", "divider", "empty-state", "form", "gauge", "group-box", "label", "labeled-content", "panel", "sheet", "text"}
)

# These compositions own focusable controls but expose no disabled state.
FOCUS_ONLY = frozenset({"code-block", "navigation-stack"})

# Existing components: per-state PNG backfill is a separate browser+human task.
# Remove an entry once its per-state baselines are committed.
GRANDFATHERED = frozenset(
    {"button", "picker", "progress-indicator", "segmented-control", "slider", "stepper", "text-field", "toggle"}
)


def _has_state_baseline(name: str, state: str, shots_root: Path) -> bool:
    if not shots_root.is_dir():
        return False
    needle = f"/components/{name}/"
    for png in shots_root.rglob("*.png"):
        s = str(png)
        if needle in s and state in png.name:
            return True
    return False


class StateBaselines(Checker):
    name = "state_baselines"
    stage = "pre-push"
    default_severity = "warning"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()
        root = cwd / COMPONENT_ROOT
        shots = cwd / SCREENSHOT_ROOT
        if not root.is_dir():
            return reports

        for entry in sorted(root.iterdir()):
            if not entry.is_dir():
                continue
            name = entry.name
            if not (entry / f"{name}.tsx").is_file() or name in GRANDFATHERED or name in NON_INTERACTIVE:
                continue
            states = ("focused",) if name in FOCUS_ONLY else REQUIRED_STATES
            missing = [s for s in states if not _has_state_baseline(name, s, shots)]
            if missing:
                reports.append(Report(
                    checker=self.name, severity="warning",
                    message=(f"component '{name}' has no committed visual baseline for state(s) "
                             f"{', '.join(missing)} — a styling regression in those states ships green (L17)."),
                    file=entry.relative_to(cwd),
                    fix="Add a per-state @visual story + baseline (playwright --update-snapshots) for each state",
                ))
        return reports
