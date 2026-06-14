"""checker: shared_props_base.py (ADR-0016)

Every glass component presents the same shared props *base* — the surface
props Button established by example:

  - ``className`` — per-instance overrides via ``--lq-*`` custom properties
    (ADR-0004);
  - ``material`` and ``perf`` — the engine resolution chain forwarded to
    {@link useGlass} (ADR-0006/0007);
  - ``ref`` — the forwarded rendered element (ADR-0016).

A component may declare them directly on ``<Name>Props`` or inherit them by
``extends``-ing a base interface declared in the same file (the
``GlassSurfaceProps``-style shared base). Missing any one is an error: a
consumer must be able to override the surface, scope its material/perf, and
reach the element on *every* component without consulting per-component docs.

This sits next to ``component_api`` (named exports, ref forwarding, the
``data-glass-*`` namespace ban): that checker asserts the *shape* of the
surface, this one asserts the shared *base props* live on it.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._component_ast import extract, is_impl, pascalize
from scripts.lib.report import CheckReport
from scripts.lib.ts_parse import node_text, parse

# The shared base every component's props must expose (directly or inherited).
SHARED_BASE_PROPS: tuple[str, ...] = ("className", "material", "perf", "ref")


def _extends_graph(path: Path) -> dict[str, list[str]]:
    """Map each interface name → the interface names it directly ``extends``.

    Only same-file heritage is resolved; an interface extending an imported
    base is treated as terminal (we cannot see its props from here, and the
    component is expected to compose its base in-file).
    """
    graph: dict[str, list[str]] = {}
    tree = parse(path)
    src = path.read_bytes()
    stack = [tree.root_node]
    while stack:
        n = stack.pop()
        stack.extend(n.children)
        if n.type != "interface_declaration":
            continue
        name = next(
            (node_text(c, src) for c in n.children if c.type == "type_identifier"),
            None,
        )
        if not name:
            continue
        bases: list[str] = []
        for c in n.children:
            if c.type == "extends_type_clause":
                for ident in c.children:
                    if ident.type in ("type_identifier", "identifier"):
                        bases.append(node_text(ident, src))
        graph[name] = bases
    return graph


def _effective_props(
    root: str,
    props_by_iface: dict[str, dict[str, str]],
    graph: dict[str, list[str]],
) -> set[str]:
    """Union of *root*'s own props with every same-file ancestor's props."""
    seen: set[str] = set()
    out: set[str] = set()
    stack = [root]
    while stack:
        iface = stack.pop()
        if iface in seen:
            continue
        seen.add(iface)
        out.update(props_by_iface.get(iface, {}).keys())
        stack.extend(graph.get(iface, []))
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
                graph = _extends_graph(path)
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

            present = _effective_props(props_name, facts.props, graph)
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
