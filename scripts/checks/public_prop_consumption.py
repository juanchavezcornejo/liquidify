"""checker: public_prop_consumption.py · P0.B6 (audit 2026-07 §5, §12)

Every public prop axis a component *inherits* from a shared base in
``src/liquid-component-props.ts`` must be CONSUMED by the component —
destructured and actually referenced in the body (forwarded verbatim or
intentionally transformed), or forwarded wholesale via a rest-spread — never
accepted by the type and silently dropped at runtime.

This closes the gap the audit confirmed on ActionSheet / Sheet / Alert /
ContextMenu (`ref` typed on the base, never destructured → a consumer's ref is
``null`` forever; ``tint`` accepted without effect): ``shared_props_base`` and
``component_api`` assert the *type* carries the axes, this checker asserts the
*implementation* honours them.

The inherited-axis list is derived from the shared base module itself (the
interfaces reachable through the ``<Name>Props`` extends chain that resolve
into ``liquid-component-props.ts``) — never hardcoded — so narrowing a base in
source narrows the gate too.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``
(``*.test.tsx`` / ``*.stories.tsx`` are out of scope by construction).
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
from scripts.lib.ts_parse import node_text, parse

# The shared base module whose interfaces define the inherited public axes.
SHARED_PROPS_MODULE = "liquid-component-props"


def _walk(root):
    stack = [root]
    while stack:
        n = stack.pop()
        yield n
        stack.extend(n.children)


def _inherited_axes(path: Path, root: str) -> set[str]:
    """Prop names *root* inherits from the shared ``liquid-component-props`` module.

    Follows the same heritage resolution as ``effective_props`` (same-file
    ``extends`` plus a single relative import hop) but collects only the props
    declared by interfaces that live in the shared base module — the axes the
    public contract promises on every component.
    """
    file_props, file_graph = _interfaces_in(path)
    imports = _import_sources(path)

    axes: set[str] = set()
    seen: set[str] = set()
    stack = list(file_graph.get(root, []))
    while stack:
        iface = stack.pop()
        if iface in seen:
            continue
        seen.add(iface)

        # A base declared in the component file itself: its own props are the
        # component's, not shared-base axes — but keep following its heritage.
        if iface in file_props:
            stack.extend(file_graph.get(iface, []))
            continue

        target = _resolve_relative(path, imports.get(iface, "")) if iface in imports else None
        if target is None or target.stem != SHARED_PROPS_MODULE:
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
            axes.update(base_props.get(bi, {}).keys())
            inner.extend(base_graph.get(bi, []))
    return axes


def _props_destructuring(tree, src: bytes, props_name: str):
    """The component's props ``object_pattern`` node — the destructuring whose
    type annotation is ``<Name>Props`` — plus its enclosing function node.

    Returns ``(pattern, function)`` or ``(None, None)`` when the file has no
    such parameter (e.g. the component takes ``props`` whole).
    """
    for n in _walk(tree.root_node):
        if n.type != "required_parameter":
            continue
        annotation = next((c for c in n.children if c.type == "type_annotation"), None)
        if annotation is None or props_name not in node_text(annotation, src):
            continue
        pattern = next((c for c in n.children if c.type == "object_pattern"), None)
        if pattern is None:
            continue
        fn = n.parent  # formal_parameters
        while fn is not None and fn.type not in ("arrow_function", "function_declaration", "function_expression"):
            fn = fn.parent
        return pattern, fn
    return None, None


def _bindings(pattern, src: bytes) -> tuple[dict[str, str], bool]:
    """Map destructured prop name → local binding name, plus rest presence."""
    out: dict[str, str] = {}
    has_rest = False
    for c in pattern.children:
        if c.type == "shorthand_property_identifier_pattern":
            name = node_text(c, src)
            out[name] = name
        elif c.type == "object_assignment_pattern":
            left = next(
                (node_text(cc, src) for cc in c.children if cc.type == "shorthand_property_identifier_pattern"),
                None,
            )
            if left is not None:
                out[left] = left
        elif c.type == "pair_pattern":
            key = c.children[0]
            key_text = node_text(key, src).strip("\"'")
            value = next(
                (node_text(cc, src) for cc in reversed(c.children) if cc.type == "identifier"),
                None,
            )
            if value is not None:
                out[key_text] = value
        elif c.type == "rest_pattern":
            has_rest = True
    return out, has_rest


def _used_in_body(fn, pattern, src: bytes, binding: str) -> bool:
    """True when *binding* is referenced anywhere in *fn* outside *pattern*."""
    if fn is None:
        return False
    start, end = pattern.start_byte, pattern.end_byte
    for n in _walk(fn):
        if n.type not in ("identifier", "shorthand_property_identifier"):
            continue
        if start <= n.start_byte < end:
            continue  # the destructuring itself
        if node_text(n, src) == binding:
            return True
    return False


class PublicPropConsumption(Checker):
    name = "public_prop_consumption"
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

            props_name = f"{pascalize(comp)}Props"
            try:
                # A `<Name>Props` type alias (discriminated union) resolves
                # into its arms; any axis a base contributes to ANY arm can be
                # passed by a consumer in that arm's mode, so the union of the
                # arms' inherited axes is policed. (An alias the AST cannot
                # analyse is reported by component_api / shared_props_base —
                # here the axis list is simply unknown, so nothing is policed.)
                facts = extract(path)
                surface = resolve_props_surface(path, props_name, facts)
                if surface is not None and surface.error:
                    continue
                roots = surface.arms if surface is not None else [props_name]
                axes: set[str] = set()
                for root in roots:
                    axes |= _inherited_axes(path, root)
            except Exception as e:  # pragma: no cover - parse guard
                report.add(self.name, f"parse failed: {e}", file=path.as_posix(), severity="warning")
                continue
            if not axes:
                continue  # no shared-base heritage → nothing inherited to police

            tree = parse(path)
            src = path.read_bytes()
            pattern, fn = _props_destructuring(tree, src, props_name)
            bindings, has_rest = _bindings(pattern, src) if pattern is not None else ({}, False)

            for axis in sorted(axes):
                if axis in bindings:
                    if _used_in_body(fn, pattern, src, bindings[axis]):
                        continue
                    report.add(
                        self.name,
                        f"inherited public prop `{axis}` is destructured but never used — "
                        "a silent drop wearing a destructuring pattern (P0.B6). Forward it, "
                        "transform it intentionally, or narrow the props base so the type "
                        "stops promising it.",
                        file=path.as_posix(),
                        severity="error",
                    )
                elif not has_rest:
                    report.add(
                        self.name,
                        f"inherited public prop `{axis}` is accepted by `{props_name}` but never "
                        "read — a consumer setting it gets a silent no-op (P0.B6). Destructure and "
                        "consume it (forward or intentionally transform), forward a rest-spread, or "
                        "narrow the props base so the type stops promising it.",
                        file=path.as_posix(),
                        severity="error",
                    )

        return report
