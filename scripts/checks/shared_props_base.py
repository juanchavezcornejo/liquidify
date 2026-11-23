"""checker: shared_props_base.py (ADR-0016)

Every glass component's ``<Name>Props`` sits on the shared props *hierarchy*
declared in ``src/liquid-component-props.ts``:

  - ``LiquidBaseProps`` — identity + composition (``className`` / ``ref``).
    ``asChild`` is an OPT-IN ``SlottableProps`` mixin (Button only), not part of
    the base (A15). Carries no ``material`` / ``perf`` / ``size`` / ``tint``.
  - ``ControlProps`` — an interactive control (Toggle); extends
    ``LiquidBaseProps``. May NOT set ``material`` / ``perf``.
  - ``SizedControlProps`` — a control with a ``size`` axis (Button, Segmented);
    extends ``ControlProps``.
  - ``PresentationalProps`` — a presentational surface; the ONLY base permitted
    to set the glass ``material`` / ``perf``.

A component satisfies this checker by ``extends``-ing one of these bases — the
canonical path is to extend the base imported from the sibling
``src/liquid-component-props.ts`` module, but a same-file re-export of one of
the bases (resolved across a single relative import hop) is honoured too. A
component that extends none of them — including the now-legacy single
``LiquidComponentProps`` base — is an error: the hierarchy is what keeps a
control from accidentally exposing a glass-material knob, and what lets a
consumer reach the restricted ``tint`` / surface on every component without
per-component docs.

Heritage is resolved across same-file ``extends`` and a *single* relative
import hop: a base imported from another file in the package is parsed and its
ancestors merged in. A base imported from outside the package (a bare-specifier
import we cannot resolve to a file) is terminal.

This sits next to ``component_api`` (named exports, ref forwarding, the
``data-glass-*`` namespace ban): that checker asserts the *shape* of the
surface, this one asserts the props sit on the shared *base hierarchy*.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._component_ast import (
    _import_sources,
    _interfaces_in,
    _resolve_relative,
    extract,
    is_impl,
    pascalize,
    resolve_props_surface,
)
from scripts.lib.report import CheckReport

# The shared base hierarchy a component's `<Name>Props` must extend (one of).
# Each of these ultimately extends `LiquidBaseProps`; a control extends
# `ControlProps` / `TintableControlProps` / `SizedControlProps`, a surface
# extends `PresentationalProps`.
SHARED_BASES: tuple[str, ...] = (
    "ComposedProps",
    "ControlProps",
    "TintableControlProps",
    "SizedControlProps",
    "PresentationalProps",
    "SizedPresentationalProps",
)


def _ancestor_interfaces(path: Path, root: str) -> set[str]:
    """All base interface names reachable from *root* via heritage.

    Mirrors ``effective_props`` but collects interface *names* rather than prop
    names. Resolves same-file ``extends`` plus a single relative import hop (a
    base imported from a sibling module in the same package). A base imported
    from another package (bare specifier) is terminal — its name is recorded but
    its own ancestors are not followed.
    """
    file_props, file_graph = _interfaces_in(path)
    imports = _import_sources(path)

    out: set[str] = set()
    seen: set[str] = set()
    stack = [root]
    while stack:
        iface = stack.pop()
        if iface in seen:
            continue
        seen.add(iface)

        if iface != root:
            out.add(iface)

        if iface in file_props:
            stack.extend(file_graph.get(iface, []))
            continue

        target = _resolve_relative(path, imports.get(iface, "")) if iface in imports else None
        if target is None:
            continue
        try:
            base_props, base_graph = _interfaces_in(target)
        except Exception:  # pragma: no cover - parse guard
            continue
        inner = [iface]
        inner_seen: set[str] = set()
        while inner:
            bi = inner.pop()
            if bi in inner_seen:
                continue
            inner_seen.add(bi)
            if bi != iface:
                out.add(bi)
            inner.extend(base_graph.get(bi, []))
    return out


class SharedPropsBase(Checker):
    name = "shared_props_base"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            if path.suffix != ".tsx":
                continue
            comp = is_impl(path)
            if not comp or not path.exists():
                continue

            try:
                facts = extract(path)
            except Exception as e:  # pragma: no cover - parse guard
                report.add(
                    self.name,
                    f"parse failed: {e}",
                    file=path.as_posix(),
                    severity="warning",
                )
                continue

            props_name = f"{pascalize(comp)}Props"
            # No `<Name>Props` declaration at all is component_api's concern,
            # not ours. A `<Name>Props` type alias resolves into its arms: a
            # discriminated union conforms only when EVERY arm reaches a shared
            # base; an alias the AST cannot analyse is an explicit error.
            surface = resolve_props_surface(path, props_name, facts)
            if surface is None:
                continue
            if surface.error:
                report.add(
                    self.name,
                    f"{surface.error} (ADR-0016)",
                    file=path.as_posix(),
                    severity="error",
                )
                continue

            def _reaches_base(arm: str) -> bool:
                return bool(({arm} | _ancestor_interfaces(path, arm)) & set(SHARED_BASES))

            if surface.kind == "union":
                failing = [a for a in surface.arms if not _reaches_base(a)]
                conforms = not failing
            else:
                failing = []
                conforms = any(_reaches_base(a) for a in surface.arms)

            if not conforms:
                arm_note = (
                    " Union arm(s) "
                    + ", ".join(f"`{a}`" for a in failing)
                    + " do not reach the hierarchy — every arm of a "
                    "discriminated-union `<Name>Props` must."
                    if failing and surface.kind == "union"
                    else ""
                )
                report.add(
                    self.name,
                    f"`{props_name}` must extend one of the shared base "
                    f"interfaces {', '.join('`' + b + '`' for b in SHARED_BASES)} "
                    "(the `liquid-component-props.ts` hierarchy, ADR-0016): a "
                    "control extends `ControlProps` / `SizedControlProps` and "
                    "never exposes `material`; only a presentational surface "
                    "extends `PresentationalProps`. The legacy single "
                    "`LiquidComponentProps` base no longer satisfies this."
                    + arm_note,
                    file=path.as_posix(),
                    severity="error",
                )

        return report
