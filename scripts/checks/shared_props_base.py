"""checker: shared_props_base.py (ADR-0016)

Every glass component presents the same shared props *base* — the surface
props Button established by example:

  - ``className`` — per-instance overrides via ``--lq-*`` custom properties
    (ADR-0004);
  - ``material`` and ``perf`` — the engine resolution chain forwarded to
    {@link useGlass} (ADR-0006/0007);
  - ``ref`` — the forwarded rendered element (ADR-0016).

A component may declare them directly on ``<Name>Props``, inherit them by
``extends``-ing a base interface declared in the same file (the
``GlassSurfaceProps``-style shared base), or — the canonical path —
``extends`` the shared ``LiquidComponentProps`` base imported from a sibling
module in the same package (``src/liquid-component-props.ts``). Missing any one
is an error: a consumer must be able to override the surface, scope its
material/perf, and reach the element on *every* component without consulting
per-component docs.

Heritage is resolved across a *single* relative import hop: a base imported
from another file in the package is parsed and its props merged in. A base
imported from outside the package (a bare-specifier import we cannot resolve to
a file) is still treated as terminal.

This sits next to ``component_api`` (named exports, ref forwarding, the
``data-glass-*`` namespace ban): that checker asserts the *shape* of the
surface, this one asserts the shared *base props* live on it.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``.
"""

from scripts.checks._base import Checker
from scripts.checks._component_ast import effective_props, extract, is_impl, pascalize
from scripts.lib.report import CheckReport

# The shared base every component's props must expose (directly or inherited).
SHARED_BASE_PROPS: tuple[str, ...] = ("className", "material", "perf", "ref")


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
            # No props interface at all is component_api's concern, not ours.
            if props_name not in facts.props:
                continue

            present = effective_props(path, props_name, facts)
            posix = path.as_posix()
            for prop in SHARED_BASE_PROPS:
                if prop not in present:
                    report.add(
                        self.name,
                        f"`{props_name}` is missing the shared base prop "
                        f"`{prop}` — every component exposes "
                        f"{', '.join('`' + p + '`' for p in SHARED_BASE_PROPS)} "
                        "(directly or via an extended base interface) so the "
                        "glass surface is overridable, scoped, and reachable on "
                        "every component (ADR-0016).",
                        file=posix,
                        severity="error",
                    )

        return report
