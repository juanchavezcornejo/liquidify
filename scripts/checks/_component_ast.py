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
class ComponentFacts:
    """Structured facts extracted from one component/story source file."""

    exports: set[str] = field(default_factory=set)
    type_unions: dict[str, list[str]] = field(default_factory=dict)
    props: dict[str, dict[str, str]] = field(default_factory=dict)
    prop_unions: dict[str, list[str]] = field(default_factory=dict)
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
                                facts.exports.add(ids[0])

        elif n.type == "type_alias_declaration":
            nm = next(
                (node_text(c, src) for c in n.children if c.type == "type_identifier"),
                None,
            )
            if nm:
                members = _string_members(n, src)
                if members:
                    facts.type_unions[nm] = members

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
            if _jsx_element_name(n, src) == "StorySection":
                for attr in n.children:
                    if attr.type == "jsx_attribute" and _attr_name(attr, src) == "title":
                        for c in attr.children:
                            if c.type == "string":
                                facts.story_sections.append(_unquote(node_text(c, src)))

    return facts
