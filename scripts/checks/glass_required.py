"""LQ-520 · checker: glass_required.py (ADR-0012, D3)

Glass is obligatory (§04 D3): every component's identity is the Liquid
Glass material — it is on by default, with the solid surface only as the
a11y/perf fallback. Enforce that each component implementation file
consumes the engine: it must import `useGlass` (directly or transitively
via a glass primitive) **or** apply the `lq-glass` class.

Scope: component implementation files only —
``packages/@liquidify/react/src/components/<name>/<name>.tsx`` (not the
test / stories / e2e siblings, which carry no surface of their own).

Phase 3 (LQ-747 audit §7) adds an explicit ``NON_GLASS_EXEMPT`` registry: a
component that renders no glass surface AND does not participate in the
engine lifecycle at all (no ``useGlass`` call whatsoever, not even a
discarded one) is exempt from the marker scan entirely, provided its spec
documents the same posture. See ``NON_GLASS_EXEMPT`` below.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

COMPONENT_ROOT = "packages/@liquidify/react/src/components/"

# Markers that prove a component renders through the engine.
GLASS_MARKERS = ("useGlass", "lq-glass", "GlassPrimitive")

# Phase 3 (LQ-747 audit §7) — components registered as non-glass
# presentational surfaces: they render no `lq-glass` surface and do not
# participate in the glass engine lifecycle AT ALL (no `useGlass` import, no
# discarded engine-seam call). This is distinct from the older "obligatory
# discarded seam" idiom (Text/GroupBox/Form today) — an inert
# `useGlass({ material: "clear", perf: "low" })` call that satisfies this
# checker's GLASS_MARKERS scan while applying no surface. A component's spec
# must document the same posture (## Anatomy) before joining this registry.
# Coordinated migration target: GroupBox/Text/Form (audit §7) — not yet
# migrated off the discarded-seam idiom, so they are intentionally absent
# here; they continue to satisfy this checker via GLASS_MARKERS.
NON_GLASS_EXEMPT: frozenset[str] = frozenset({
    "empty-state",
    # Placement primitives own no material; their caller-supplied controls do.
    "bar-layout",
    "app-bar",
    # Document/navigation composition owns no glass surface. Composed Button,
    # Text or GroupBox descendants retain their own engine lifecycle.
    "code",
    "code-block",
    "figure",
    "heading",
    "table",
    "navigation-stack",
})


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
            comp_name = Path(posix).parent.name
            if comp_name in NON_GLASS_EXEMPT:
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
