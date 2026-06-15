"""material_presentational_only.py — LQ-710 (material is presentational-only).

The glass `material` / `perf` knobs belong to a **presentational surface**, not
a control. A control's surface material is a fixed engine detail the component
owns (Toggle's track is hard-wired `clear`); only a presentational surface — a
card/panel whose job is to *be* glass — lets a consumer choose its material.
This is the hierarchy contract from ``liquid-component-props.ts``: `ControlProps`
/ `SizedControlProps` deliberately omit `material` / `perf`, and only
`PresentationalProps` declares them.

This checker enforces that contract at the component level. A component whose
`<Name>Props` extends a *control* base (`ControlProps` / `SizedControlProps`)
and NOT `PresentationalProps` must:
  - declare no `material` / `perf` prop on its effective props; and
  - render no `<Material …>` provider tag (the provider mount belongs to the
    app/presentational layer, ADR-0011).

Crucially this looks at (a) the **Props interface** for a `material` / `perf`
field, and (b) a rendered ``<Material`` JSX *element*. It does NOT flag the
engine call ``useGlass({ material: "clear" })`` — that is the component's own
fixed engine resolution, an object-literal argument, not a consumer prop and not
the provider element.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``.

Toggle extends `ControlProps`, declares no `material` / `perf` field, and
renders no `<Material>` (its `useGlass({ material: "clear" })` is ignored) →
green.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._component_ast import (
    _jsx_element_names,
    effective_props,
    extract,
    is_impl,
    pascalize,
)
from scripts.checks.shared_props_base import _ancestor_interfaces
from scripts.lib.report import Report

CONTROL_BASES = {"ControlProps", "SizedControlProps"}
PRESENTATIONAL_BASE = "PresentationalProps"
PROVIDER_TAG = "Material"
FORBIDDEN_CONTROL_PROPS = ("material", "perf")


class MaterialPresentationalOnly(Checker):
    name = "material_presentational_only"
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

            ancestors = _ancestor_interfaces(path, props_name)
            is_control = bool(ancestors & CONTROL_BASES)
            is_presentational = PRESENTATIONAL_BASE in ancestors
            # Only a pure control (a control that is NOT also a presentational
            # surface) is subject to the ban. A presentational surface may
            # legitimately expose material/perf and mount <Material>.
            if not is_control or is_presentational:
                continue

            props = effective_props(path, props_name, facts)
            for knob in FORBIDDEN_CONTROL_PROPS:
                if knob in props:
                    reports.append(Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f'`{props_name}` is a control (extends '
                            f'`ControlProps` / `SizedControlProps`) but declares '
                            f'a `{knob}` prop — `material` / `perf` are '
                            f'presentational-only (LQ-710). A control\'s surface '
                            f'material is a fixed engine detail it owns, not a '
                            f'consumer knob; only `PresentationalProps` surfaces '
                            f'expose it.'
                        ),
                        file=path,
                        fix=f"Remove `{knob}` from the props (extend "
                            f"`PresentationalProps` only if it is a surface)",
                    ))

            if PROVIDER_TAG in _jsx_element_names(path):
                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f'`{props_name}` is a control but the module renders a '
                        f'`<{PROVIDER_TAG}>` provider — the material provider '
                        f'mounts at the presentational/app layer, not inside a '
                        f'control (LQ-710, ADR-0011). (Note: the engine call '
                        f'`useGlass({{ material: … }})` is fine — only the '
                        f'rendered `<{PROVIDER_TAG}>` tag is flagged.)'
                    ),
                    file=path,
                    fix=f"Remove the `<{PROVIDER_TAG}>` provider; a control owns "
                        f"its fixed material via `useGlass(...)`",
                ))

        return reports
