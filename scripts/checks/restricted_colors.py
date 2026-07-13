"""restricted_colors.py — LQ-710 / T2 (the `tint` vocabulary is a NAMED type).

A control's accent is the SwiftUI `.tint(_:)` analogue, drawn from a single
source of truth (`liquid-component-props.ts`). A component that re-declares its
own `tint` prop on its `<Name>Props` interface must type it as `LiquidColor`
(the thirteen fixed system hues), `LiquidTintValue` (`LiquidColor | "accent"` —
the fixed hues plus the app-configurable system accent, T2), or a narrowing
`Extract<LiquidColor, …>` subset — and nothing else.

Forbidden tint types:
  - ``string`` — unrestricted, defeats the whole point of a fixed palette;
  - ``LiquidTint`` — the *legacy* (era-one) const-array vocabulary (it lacks
    ``cyan`` and is not the prop type); a control adopting the accent uses the
    named ``LiquidTintValue`` instead;
  - an inline string-literal union (``"red" | "blue"`` / ``LiquidColor |
    "accent"``) — an ad-hoc palette that escapes the single source of truth;
    use the named ``LiquidTintValue`` so the vocabulary stays in one place.

A component that does NOT re-declare ``tint`` (inheriting the
``tint?: LiquidTintValue`` from ``TintableControlProps`` or
``PresentationalProps`` — ``tint`` is not on the universal ``LiquidBaseProps``,
ADR-0023) passes trivially — the inherited type is already correct. A tint-free
control
(``ControlProps`` / ``SizedControlProps``, e.g. Segmented) has no ``tint`` at
all and also passes.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``.

Toggle re-declares ``tint?: LiquidColor`` (to default it to system green) → it
must stay green here.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._component_ast import extract, is_impl, pascalize, resolve_props_surface
from scripts.lib.report import Report

# The member-signature text we read from ComponentFacts looks like
# ``readonly tint?: LiquidColor`` — capture the type expression after the
# colon (newlines already collapsed to spaces by the extractor).
_TINT_TYPE_RE = re.compile(r"\btint\s*\??\s*:\s*(.+)$")

# An accepted tint type: the bare `LiquidColor`; `LiquidTintValue`
# (`LiquidColor | "accent"`, the named union re-adding the app-configurable
# system accent — T2); or `Extract<LiquidColor, …>` (a narrowing of the palette).
# `readonly` / `undefined` unions are tolerated. An ad-hoc inline literal union
# (e.g. `"red" | "blue"`) is still rejected — only these NAMED types pass.
_ALLOWED_TINT_RE = re.compile(
    r"^(?:"
    r"LiquidColor"
    r"|LiquidTintValue"
    r"|Extract\s*<\s*LiquidColor\b[^>]*>"
    r")(?:\s*\|\s*undefined)?$"
)


def _tint_type(member_text: str) -> str | None:
    """Extract the type expression of a `tint` property signature, or None."""
    m = _TINT_TYPE_RE.search(member_text)
    if not m:
        return None
    # Strip a trailing comment, trailing `;`/`,`, and surrounding whitespace.
    t = m.group(1).split("//", 1)[0].strip().rstrip(";,").strip()
    return t or None


class RestrictedColors(Checker):
    name = "restricted_colors"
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
            # A `<Name>Props` type alias resolves into its arms — each arm may
            # re-declare `tint` and each re-declaration is vetted. (An alias
            # the AST cannot analyse is reported by component_api /
            # shared_props_base; there is no local tint declaration to vet.)
            surface = resolve_props_surface(path, props_name, facts)
            if surface is None or surface.error:
                continue

            for arm in surface.arms:
                members = facts.props.get(arm)
                if not members or "tint" not in members:
                    # No own `tint` re-declaration → inherits `LiquidColor`, fine.
                    continue

                tint_type = _tint_type(members["tint"])
                if tint_type is None or _ALLOWED_TINT_RE.match(tint_type):
                    continue

                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f'`{arm}.tint` is typed `{tint_type}` — a control\'s '
                        f"`tint` must resolve to `LiquidColor` (or an "
                        f"`Extract<LiquidColor, …>` subset), the restricted "
                        f"thirteen-colour palette (LQ-710). `string`, the legacy "
                        f"`LiquidTint`, and inline string-literal unions are not "
                        f"permitted."
                    ),
                    file=path,
                    fix="Type `tint?: LiquidColor` (or `Extract<LiquidColor, ...>`)",
                ))

        return reports
