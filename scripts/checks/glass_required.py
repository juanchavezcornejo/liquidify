"""LQ-520 · checker: glass_required.py (ADR-0012, D3)

Glass is obligatory (§04 D3): every component's identity is the Liquid
Glass material — it is on by default, with the solid surface only as the
a11y/perf fallback. Enforce that each component implementation file
consumes the engine: it must import `useGlass` (directly or transitively
via a glass primitive) **or** apply the `lq-glass` class.

Scope: component implementation files only —
``packages/@liquidify/react/src/components/<name>/<name>.tsx`` (not the
test / stories / e2e siblings, which carry no surface of their own).
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

COMPONENT_ROOT = "packages/@liquidify/react/src/components/"

# Markers that prove a component renders through the engine.
GLASS_MARKERS = ("useGlass", "lq-glass", "GlassPrimitive")


def _is_component_impl(posix: str) -> bool:
    if COMPONENT_ROOT not in posix:
        return False
    parts = posix.split("/")
    try:
        idx = parts.index("components")
    except ValueError:
        return False
    if idx + 2 >= len(parts):
        return False
    comp_name = parts[idx + 1]
    filename = parts[idx + 2]
    # Only the impl file <name>.tsx — not <name>.test.tsx / .stories.tsx / .e2e.spec.ts.
    return filename == f"{comp_name}.tsx"


class GlassRequired(Checker):
    name = "glass_required"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            posix = path.as_posix()
            if not _is_component_impl(posix):
                continue
            try:
                text = path.read_text(encoding="utf-8")
            except (OSError, UnicodeDecodeError):
                continue
            if not any(marker in text for marker in GLASS_MARKERS):
                report.add(
                    self.name,
                    "component does not consume the glass engine — glass is "
                    "obligatory (D3): import useGlass (or render a GlassPrimitive) "
                    "or apply the lq-glass class (ADR-0012).",
                    file=posix,
                    severity="error",
                )

        return report
