"""Shared tree-sitter extraction for the component-convention checkers.

Underscore-prefixed so ``check.py`` does not treat it as a checker module
(``discover_checkers`` skips ``_*``). Provides :class:`ComponentFacts` and
:func:`extract`, plus the ``components/<name>/<name>.{tsx,stories.tsx}`` scope
helpers consumed by ``component_api`` / ``controlled_props`` /
``component_sizes`` / ``story_sections``.

One AST pass per file feeds every consumer — facts in, findings decided by the
individual checkers (the ``_tsdoc_parse.ts`` → ``tsdoc_syntax.py`` split, but
tree-sitter and Python like every other AST checker in this layer).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path

from scripts.lib.ts_parse import node_text, parse

DECL_TYPES = {
    "lexical_declaration",
    "function_declaration",
    "class_declaration",
    "interface_declaration",
    "type_alias_declaration",
    "enum_declaration",
}


def pascalize(name: str) -> str:
    """``text-field`` → ``TextField`` (kebab dir name → component symbol)."""
    return "".join(part[:1].upper() + part[1:] for part in name.split("-") if part)


def component_of(path: Path) -> tuple[str, str] | None:
    """Return ``(component_name, filename)`` when *path* sits in a component dir."""
    parts = path.as_posix().split("/")
    try:
        idx = parts.index("components")
    except ValueError:
        return None
    if idx + 2 >= len(parts):
        return None
    return parts[idx + 1], parts[idx + 2]


def is_impl(path: Path) -> str | None:
    """Component name when *path* is the ``<name>.tsx`` implementation file."""
    c = component_of(path)
    return c[0] if c and c[1] == f"{c[0]}.tsx" else None


def is_stories(path: Path) -> str | None:
    """Component name when *path* is the ``<name>.stories.tsx`` file."""
    c = component_of(path)
    return c[0] if c and c[1] == f"{c[0]}.stories.tsx" else None


@dataclass
class PropsAlias:
    """A ``type <Name> = …`` alias whose RHS is a type-level expression.

    ``kind`` is ``"union"`` / ``"intersection"`` / ``"single"``; ``arms`` holds
    the interface names the RHS resolves to (an ``Omit<X, …>`` / ``Pick<X, …>``
    or plain generic arm contributes its base/head name via
    :func:`_generic_base`); ``unsupported`` records the source text of any arm
    that is *not* a resolvable type reference (inline object types, literal
    unions, conditional types, …) so consumers can error explicitly instead of
    silently skipping.
    """

    kind: str
    arms: list[str] = field(default_factory=list)
    unsupported: list[str] = field(default_factory=list)


@dataclass
class PropsSurface:
    """The analyzable surface behind a component's ``<Name>Props`` name.

    ``kind`` is ``"interface"`` (the classic single interface),
    ``"union"`` / ``"intersection"`` / ``"single"`` (a type alias resolved into
    its ``arms``). ``error`` is set when the declaration exists but cannot be
    analysed — consumers MUST report it rather than skip (a discriminated
    union that the checkers cannot see through must never go vacuously green).
    """

    kind: str
    arms: list[str] = field(default_factory=list)
    error: str | None = None


@dataclass
class ComponentFacts:
    """Structured facts extracted from one component/story source file."""

    exports: set[str] = field(default_factory=set)
    callable_props: dict[str, str] = field(default_factory=dict)
    type_unions: dict[str, list[str]] = field(default_factory=dict)
    props: dict[str, dict[str, str]] = field(default_factory=dict)
    prop_unions: dict[str, list[str]] = field(default_factory=dict)
    props_aliases: dict[str, PropsAlias] = field(default_factory=dict)
    jsx_attrs: list[str] = field(default_factory=list)
    has_forward_ref: bool = False
    story_title: str | None = None
    story_sections: list[str] = field(default_factory=list)


def _unquote(text: str) -> str:
    t = text.strip()
    if len(t) >= 2 and t[0] in "\"'`" and t[-1] == t[0]:
        return t[1:-1]
    return t


def _walk(root):
    stack = [root]
    while stack:
        n = stack.pop()
        yield n
        stack.extend(n.children)


def _decl_name(node, src: bytes) -> str | None:
    for c in node.children:
        if c.type in ("type_identifier", "identifier"):
            return node_text(c, src)
        if c.type == "variable_declarator":
            for cc in c.children:
                if cc.type == "identifier":
                    return node_text(cc, src)
    return None


def _string_members(node, src: bytes) -> list[str]:
    out: list[str] = []
    for m in _walk(node):
        if m.type == "literal_type":
            t = node_text(m, src).strip()
            if t and t[0] in "\"'":
                out.append(_unquote(t))
    return out


def _attr_name(attr, src: bytes) -> str | None:
    for c in attr.children:
        if c.type in ("property_identifier", "identifier"):
            return node_text(c, src)
    return node_text(attr, src).split("=", 1)[0].strip() or None


def _jsx_element_name(open_node, src: bytes) -> str | None:
    for c in open_node.children:
        if c.type in ("identifier", "member_expression"):
            return node_text(c, src)
    return None


def _jsx_element_names(path: Path) -> set[str]:
    """Set of rendered JSX *element* names in *path* (e.g. ``Material``).

    This is the tag a component *renders* (``<Material …>``), distinct from a
    ``material`` JSX *attribute* on some other element (``<Glass material=…>``).
    Used by ``material_presentational_only`` to detect a rendered ``<Material>``
    provider without false-positiving on the engine's ``material=`` attribute.
    """
    tree = parse(path)
    src = path.read_bytes()
    out: set[str] = set()
    for n in _walk(tree.root_node):
        if n.type in ("jsx_opening_element", "jsx_self_closing_element"):
            name = _jsx_element_name(n, src)
            if name:
                out.add(name)
    return out


def _interfaces_in(path: Path) -> tuple[dict[str, dict[str, str]], dict[str, list[str]]]:
    """Parse *path* → (interface name → own prop names, interface → bases).

    A lightweight pass used by the heritage resolver to read a *base* module's
    interfaces without building the full :class:`ComponentFacts` for it.
    """
    props: dict[str, dict[str, str]] = {}
    graph: dict[str, list[str]] = {}
    tree = parse(path)
    src = path.read_bytes()
    for n in _walk(tree.root_node):
        if n.type != "interface_declaration":
            continue
        name = next(
            (node_text(c, src) for c in n.children if c.type == "type_identifier"),
            None,
        )
        if not name:
            continue
        members: dict[str, str] = {}
        for sig in _walk(n):
            if sig.type != "property_signature":
                continue
            pid = next(
                (node_text(c, src) for c in sig.children if c.type == "property_identifier"),
                None,
            )
            if pid:
                members[pid] = node_text(sig, src).replace("\n", " ")
        bases: list[str] = []
        for c in n.children:
            if c.type == "extends_type_clause":
                for ident in c.children:
                    if ident.type in ("type_identifier", "identifier"):
                        bases.append(node_text(ident, src))
                    elif ident.type == "generic_type":
                        base = _generic_base(ident, src)
                        if base is not None:
                            bases.append(base)
        props[name] = members
        graph[name] = bases
    return props, graph


# The mapped-type utilities whose first type argument is the *base* interface a
# `<Name>Props extends Omit<Base, "x">` / `Pick<Base, "x">` clause inherits from.
# Recognising these lets the heritage resolvers (`_ancestor_interfaces`,
# `effective_props`) see through the wrapper to the shared base — e.g. Segmented's
# `extends Omit<SizedControlProps, "tint">` resolves to `SizedControlProps`.
_MAPPED_BASE_UTILITIES = frozenset({"Omit", "Pick", "ExclusiveState"})


def _generic_base(node, src: bytes) -> str | None:
    """Base interface behind a ``generic_type`` extends head (or alias arm).

    *node* is a ``generic_type`` node. Two shapes resolve to a base name:

    - ``Omit<Base, …>`` / ``Pick<Base, …>`` (:data:`_MAPPED_BASE_UTILITIES`):
      the first type argument is the wrapped base. A first argument that is
      itself a generic instantiation (``Omit<ControlProps<E>, "tint">``)
      recurses.
    - a plain generic *instantiation* whose head is a type identifier
      (``ControlProps<HTMLButtonElement>``, ``LiquidBaseProps<E>``): the head
      IS the base — the charter's generic shared-props hierarchy
      (``LiquidBaseProps<E extends HTMLElement>``) must not terminate heritage
      resolution at the first generic ``extends``.

    A head that is neither (e.g. a qualified ``React.X<…>`` name) yields None.
    """
    head = next(
        (node_text(c, src) for c in node.children if c.type in ("type_identifier", "identifier")),
        None,
    )
    if head is None:
        return None
    if head not in _MAPPED_BASE_UTILITIES:
        return head
    args = next((c for c in node.children if c.type == "type_arguments"), None)
    if args is None:
        return None
    for c in args.children:
        if c.type in ("type_identifier", "identifier"):
            return node_text(c, src)
        if c.type == "generic_type":
            return _generic_base(c, src)
    return None


def _import_sources(path: Path) -> dict[str, str]:
    """Map each imported (or aliased) type name → its module specifier.

    Covers ``import { A, B } from "./x"`` and ``import type { A } from "./x"``.
    For ``import { A as B }`` the local alias ``B`` is the key.
    """
    out: dict[str, str] = {}
    tree = parse(path)
    src = path.read_bytes()
    for n in _walk(tree.root_node):
        if n.type != "import_statement":
            continue
        source = next(
            (_unquote(node_text(c, src)) for c in n.children if c.type == "string"),
            None,
        )
        if not source:
            continue
        for spec in _walk(n):
            if spec.type != "import_specifier":
                continue
            ids = [node_text(c, src) for c in spec.children if c.type == "identifier"]
            if ids:
                out[ids[-1]] = source
    return out


def _resolve_relative(importer: Path, specifier: str) -> Path | None:
    """Resolve a *relative* import specifier to a ``.ts``/``.tsx`` file on disk.

    Bare specifiers (other packages: ``@liquidify/glass``, ``react``) return
    ``None`` — heritage from another package is treated as terminal.
    """
    if not specifier.startswith("."):
        return None
    base = (importer.parent / specifier).resolve()
    for cand in (
        base,
        base.with_suffix(".ts"),
        base.with_suffix(".tsx"),
        base / "index.ts",
        base / "index.tsx",
    ):
        if cand.suffix in (".ts", ".tsx") and cand.exists():
            return cand
    return None


def effective_props(path: Path, root: str, facts: ComponentFacts | None = None) -> set[str]:
    """Set of *root*'s effective prop names: own + inherited.

    Heritage is resolved across same-file ``extends`` and a *single* relative
    import hop — a base interface imported from a sibling module in the same
    package is parsed and merged in (with its own same-file ancestors). A base
    imported from another package (bare specifier) is terminal.
    """
    _ = facts  # facts is accepted for call-site symmetry; we re-read heritage
    # Build the same-file interface map + extends graph (ComponentFacts does not
    # retain heritage edges, so a dedicated pass reads them here).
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

        if iface in file_props:
            out.update(file_props[iface].keys())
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
            out.update(base_props.get(bi, {}).keys())
            inner.extend(base_graph.get(bi, []))
    return out


def _classify_alias_arm(node, src: bytes, arms: list[str], unsupported: list[str]) -> None:
    """Classify one arm of a type-alias RHS into *arms* or *unsupported*."""
    if node.type == "type_identifier":
        arms.append(node_text(node, src))
        return
    if node.type == "generic_type":
        base = _generic_base(node, src)
        if base is not None:
            arms.append(base)
            return
    unsupported.append(node_text(node, src).replace("\n", " ").strip())


def _alias_of(node, src: bytes) -> PropsAlias | None:
    """Parse a ``type_alias_declaration`` RHS into a :class:`PropsAlias`.

    Returns None when the alias has no value node (defensive). A union /
    intersection flattens same-operator nesting; a mixed ``A | (B & C)`` arm,
    an inline object type, a literal union, etc. land in ``unsupported``.
    """
    value = node.children[-1] if node.children else None
    if value is None or value.type in ("=",):
        return None
    arms: list[str] = []
    unsupported: list[str] = []
    if value.type in ("union_type", "intersection_type"):
        kind = "union" if value.type == "union_type" else "intersection"
        stack = [value]
        while stack:
            v = stack.pop()
            for c in v.children:
                if c.type == value.type:
                    stack.append(c)
                elif c.type in ("|", "&"):
                    continue
                else:
                    _classify_alias_arm(c, src, arms, unsupported)
    else:
        kind = "single"
        _classify_alias_arm(value, src, arms, unsupported)
    return PropsAlias(kind=kind, arms=arms, unsupported=unsupported)


def resolve_props_surface(path: Path, props_name: str, facts: ComponentFacts) -> PropsSurface | None:
    """Resolve *props_name* into the arm interfaces the checkers analyse.

    - a plain ``interface <Name>Props`` → ``kind="interface"``, one arm;
    - a ``type <Name>Props = A | B`` alias of locally-declared (or
      same-package-importable) interfaces → its arms, with ``Omit`` / ``Pick``
      / generic-instantiation arms resolved through :func:`_generic_base`;
    - an alias whose RHS is anything else → a surface carrying ``error``
      (consumers must REPORT it — a props alias the checkers cannot analyse is
      an explicit error, never a silent skip);
    - no ``<Name>Props`` declaration at all → None (``component_api``'s
      missing-export concern).
    """
    if props_name in facts.props:
        return PropsSurface("interface", [props_name])
    alias = facts.props_aliases.get(props_name)
    if alias is None:
        return None
    if alias.unsupported or not alias.arms:
        detail = (
            "arm(s) " + ", ".join(f"`{u}`" for u in alias.unsupported)
            if alias.unsupported
            else "an empty right-hand side"
        )
        return PropsSurface(
            alias.kind,
            list(alias.arms),
            error=(
                f"`{props_name}` is a type alias whose right-hand side is not a "
                f"union/intersection of resolvable interfaces (or `Omit`/`Pick` of "
                f"one) — the props checkers cannot analyse {detail}. Declare each "
                f"arm as a named interface."
            ),
        )
    imports = _import_sources(path)
    resolved: list[str] = []
    has_union = alias.kind == "union"

    def visit(arm: str, active: set[str]) -> str | None:
        nonlocal has_union
        if arm in facts.props:
            if arm not in resolved:
                resolved.append(arm)
            return None
        if arm in active:
            return f"cyclic props alias `{arm}`"
        nested = facts.props_aliases.get(arm)
        if nested is not None:
            if nested.unsupported or not nested.arms:
                return f"unsupported nested props alias `{arm}`"
            has_union = has_union or nested.kind == "union"
            for child in nested.arms:
                error = visit(child, active | {arm})
                if error:
                    return error
            return None
        target = _resolve_relative(path, imports.get(arm, "")) if arm in imports else None
        if target is not None:
            try:
                base_props, _bg = _interfaces_in(target)
            except Exception:  # pragma: no cover - parse guard
                base_props = {}
            if arm in base_props:
                if arm not in resolved:
                    resolved.append(arm)
                return None
        return f"arm `{arm}` does not resolve to a locally-declared interface (or one imported from a sibling module)"

    for arm in alias.arms:
        error = visit(arm, {props_name})
        if error:
            return PropsSurface(alias.kind, list(alias.arms), error=f"`{props_name}` has {error} — the props checkers cannot analyse it.")
    # Conservatively require every resolved union leaf to reach the shared
    # hierarchy, even when that union sits inside an intersection. This does
    # not turn a formerly invalid branch into a passing one.
    return PropsSurface("union" if has_union else alias.kind, resolved)


def surface_effective_props(path: Path, surface: PropsSurface) -> list[tuple[str, set[str]]]:
    """``(arm, effective prop names)`` for each arm of *surface*."""
    return [(arm, effective_props(path, arm)) for arm in surface.arms]


def extract(path: Path) -> ComponentFacts:
    """Parse *path* once and return its :class:`ComponentFacts`."""
    facts = ComponentFacts()
    tree = parse(path)
    src = path.read_bytes()
    if "forwardRef" in src.decode("utf-8", errors="replace"):
        facts.has_forward_ref = True

    for n in _walk(tree.root_node):
        if n.type == "export_statement":
            for child in n.children:
                if child.type in DECL_TYPES:
                    nm = _decl_name(child, src)
                    if nm:
                        facts.exports.add(nm)
                elif child.type == "export_clause":
                    for spec in child.children:
                        if spec.type == "export_specifier":
                            ids = [
                                node_text(c, src)
                                for c in spec.children
                                if c.type in ("identifier", "type_identifier")
                            ]
                            if ids:
                                facts.exports.add(ids[-1])

        elif n.type == "function_declaration":
            name = n.child_by_field_name("name")
            parameters = n.child_by_field_name("parameters")
            if name is not None and parameters is not None and parameters.named_children:
                first = parameters.named_children[0]
                annotation = next((c for c in first.named_children if c.type == "type_annotation"), None)
                if annotation is not None and len(annotation.named_children) == 1:
                    props_type = annotation.named_children[0]
                    if props_type.type == "type_identifier":
                        facts.callable_props[node_text(name, src)] = node_text(props_type, src)

        elif n.type == "type_alias_declaration":
            nm = next(
                (node_text(c, src) for c in n.children if c.type == "type_identifier"),
                None,
            )
            if nm:
                members = _string_members(n, src)
                if members:
                    facts.type_unions[nm] = members
                alias = _alias_of(n, src)
                if alias is not None:
                    facts.props_aliases[nm] = alias

        elif n.type in ("interface_declaration",):
            nm = next(
                (node_text(c, src) for c in n.children if c.type == "type_identifier"),
                None,
            )
            members: dict[str, str] = {}
            for sig in _walk(n):
                if sig.type == "property_signature":
                    pid = next(
                        (node_text(c, src) for c in sig.children if c.type == "property_identifier"),
                        None,
                    )
                    if not pid:
                        continue
                    members[pid] = node_text(sig, src).replace("\n", " ")
                    has_union = any(c.type == "union_type" for c in _walk(sig))
                    strings = _string_members(sig, src)
                    if has_union and strings:
                        facts.prop_unions[pid] = strings
            if nm:
                facts.props[nm] = members

        elif n.type == "jsx_attribute":
            name = _attr_name(n, src)
            if name:
                facts.jsx_attrs.append(name)

        elif n.type == "pair" and facts.story_title is None:
            key = n.children[0] if n.children else None
            if key is not None and _unquote(node_text(key, src)) == "title":
                val = n.children[-1]
                if val.type == "string":
                    facts.story_title = _unquote(node_text(val, src))

        elif n.type in ("jsx_opening_element", "jsx_self_closing_element"):
            if _jsx_element_name(n, src) in ("StoryBlock", "StorySection"):
                for attr in n.children:
                    if attr.type == "jsx_attribute" and _attr_name(attr, src) == "title":
                        for c in attr.children:
                            if c.type == "string":
                                facts.story_sections.append(_unquote(node_text(c, src)))

    return facts
