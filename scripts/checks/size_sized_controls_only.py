"""size_sized_controls_only.py — LQ-710 (size belongs to SizedControlProps).

The size axis is the `mini · small · regular · large · xlarge` scale, and it is
declared on exactly one base: `SizedControlProps` (`liquid-component-props.ts`).
A control whose geometry is fixed (e.g. Slider — the rail has one thickness)
extends the plain `ControlProps` base, which carries no `size`. So a component
may expose a `size` prop ONLY if its `<Name>Props` reaches `SizedControlProps`
through its heritage.

A component that declares a `size` prop — whether typed against the canonical
`Size`, a narrowing `<Name>Size` alias, or an inline union — while NOT extending
`SizedControlProps` is an error: it is bolting a size axis onto a base that does
not own one, defeating the hierarchy that lets a consumer reason about "is this
sized?" from the base alone.

The vocabulary of the size values is a separate concern (``component_sizes``,
ADR-0018); this checker is purely about *where* a size prop is allowed to live.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``.

Toggle (LQ-710, Phase 3 charter migration) extends `SizedControlProps` and
declares `size?: ToggleSize` → green, the sized-control case.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._component_ast import (
    extract,
    is_impl,
    pascalize,
    resolve_props_surface,
    surface_effective_props,
)
from scripts.checks.shared_props_base import _ancestor_interfaces
from scripts.lib.report import Report

# `SizedControlProps` (a sized interactive control) or `SizedPresentationalProps`
# (a sized presentational surface, e.g. Dialog — ADR-0023 amendment, LQ-748):
# either base owns a `size` axis; a plain `ControlProps` / `PresentationalProps`
# component does not.
SIZED_BASE = "SizedControlProps"
SIZED_PRESENTATIONAL_BASE = "SizedPresentationalProps"
SIZED_BASES = {SIZED_BASE, SIZED_PRESENTATIONAL_BASE}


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
            # A `<Name>Props` type alias resolves into its arms. A union arm
            # carries its OWN heritage: each arm with a `size` axis must itself
            # reach `SizedControlProps`. An alias the AST cannot analyse is an
            # explicit error, never a silent skip.
            surface = resolve_props_surface(path, props_name, facts)
            if surface is None:
                continue
            if surface.error:
                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=f"{surface.error} (LQ-710)",
                    file=path,
                ))
                continue

            arm_props = surface_effective_props(path, surface)
            if surface.kind == "union":
                # Per-arm conformance: each arm is its own surface.
                groups = [
                    ([arm], props, {arm} | _ancestor_interfaces(path, arm))
                    for arm, props in arm_props
                ]
            else:
                # interface / single / intersection: one combined surface.
                combined_props: set[str] = set().union(*(p for _, p in arm_props))
                combined_anc: set[str] = set()
                for arm, _p in arm_props:
                    combined_anc |= {arm} | _ancestor_interfaces(path, arm)
                groups = [([a for a, _p in arm_props], combined_props, combined_anc)]

            for arms, props, ancestors in groups:
                if "size" not in props:
                    # No size axis at all → trivially fine (e.g. Toggle).
                    continue
                if SIZED_BASES & ancestors:
                    # The size axis comes from (or is permitted by) a sized base.
                    continue

                where = (
                    f"`{props_name}` union arm `{arms[0]}`"
                    if surface.kind == "union"
                    else f"`{props_name}`"
                )
                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f'{where} declares a `size` prop but does not extend '
                        f'`{SIZED_BASE}` or `{SIZED_PRESENTATIONAL_BASE}` — a size axis '
                        f'is permitted only on a sized control or sized presentational '
                        f'surface (LQ-710 / LQ-748). A plain `ControlProps` control has '
                        f'fixed geometry; promote it to `{SIZED_BASE}` (or, for a '
                        f'presentational surface, `{SIZED_PRESENTATIONAL_BASE}`) to '
                        f'carry a size scale.'
                    ),
                    file=path,
                    fix=f"Extend `{SIZED_BASE}` instead of `ControlProps`, or "
                        f"`{SIZED_PRESENTATIONAL_BASE}` instead of `PresentationalProps`, "
                        f"or remove the `size` prop",
                ))

        return reports
