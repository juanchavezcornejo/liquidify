"""size_sized_controls_only.py — LQ-710 (size belongs to SizedControlProps).

The size axis is the `mini · small · regular · large · xlarge` scale, and it is
declared on exactly one base: `SizedControlProps` (`liquid-component-props.ts`).
A control whose geometry is fixed (Toggle — a switch has one size) extends the
plain `ControlProps` base, which carries no `size`. So a component may expose a
`size` prop ONLY if its `<Name>Props` reaches `SizedControlProps` through its
heritage.

A component that declares a `size` prop — whether typed against the canonical
`Size`, a narrowing `<Name>Size` alias, or an inline union — while NOT extending
`SizedControlProps` is an error: it is bolting a size axis onto a base that does
not own one, defeating the hierarchy that lets a consumer reason about "is this
sized?" from the base alone.

The vocabulary of the size values is a separate concern (``component_sizes``,
ADR-0018); this checker is purely about *where* a size prop is allowed to live.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``.

Toggle extends `ControlProps` and declares no `size` prop → green.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._component_ast import (
    effective_props,
    extract,
    is_impl,
    pascalize,
)
from scripts.checks.shared_props_base import _ancestor_interfaces
from scripts.lib.report import Report

SIZED_BASE = "SizedControlProps"


class SizeSizedControlsOnly(Checker):
    name = "size_sized_controls_only"
    file_globs = ("packages/@liquidify/react/src/components/*/*.tsx",)
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for path in files:
            comp = is_impl(path)
            if not comp or not path.exists():
                continue
            try:
                facts = extract(path)
            except Exception as e:  # pragma: no cover - parse guard
                reports.append(Report(
                    checker=self.name,
                    severity="warning",
                    message=f"parse failed: {e}",
                    file=path,
                ))
                continue

            props_name = f"{pascalize(comp)}Props"
            if props_name not in facts.props:
                continue

            props = effective_props(path, props_name, facts)
            if "size" not in props:
                # No size axis at all → trivially fine (e.g. Toggle).
                continue

            ancestors = _ancestor_interfaces(path, props_name)
            if SIZED_BASE in ancestors:
                # The size axis comes from (or is permitted by) the sized base.
                continue

            reports.append(Report(
                checker=self.name,
                severity="error",
                message=(
                    f'`{props_name}` declares a `size` prop but does not extend '
                    f'`{SIZED_BASE}` — a size axis is permitted only on a sized '
                    f'control (LQ-710). A plain `ControlProps` control has fixed '
                    f'geometry; promote it to `{SIZED_BASE}` to carry a size '
                    f'scale.'
                ),
                file=path,
                fix=f"Extend `{SIZED_BASE}` instead of `ControlProps`, or remove "
                    f"the `size` prop",
            ))

        return reports
