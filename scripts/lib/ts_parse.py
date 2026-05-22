"""Tree-sitter TypeScript/TSX parse bindings.

Thin wrapper around tree-sitter + tree-sitter-typescript. Provides
deterministic AST walks for the hook-stack checkers (loc_limits,
no_default_export, no_debug_statements, todo_format).

Pip deps: tree-sitter, tree-sitter-typescript.
"""

from pathlib import Path

import tree_sitter
import tree_sitter_typescript as tst


_cache: dict[tuple[Path, int], tree_sitter.Tree] = {}


def _get_language(path: Path) -> tree_sitter.Language:
    if path.suffix == ".tsx":
        return tree_sitter.Language(tst.language_tsx())
    return tree_sitter.Language(tst.language_typescript())


def parse(path: Path) -> tree_sitter.Tree:
    resolved = path.resolve()
    try:
        mtime_ns = resolved.stat().st_mtime_ns
    except FileNotFoundError:
        raise

    cache_key = (resolved, mtime_ns)
    cached = _cache.get(cache_key)
    if cached is not None:
        return cached

    lang = _get_language(resolved)
    parser = tree_sitter.Parser()
    parser.language = lang
    source = resolved.read_bytes()
    tree = parser.parse(source)
    _cache[cache_key] = tree
    return tree


def query(tree: tree_sitter.Tree, sexpr: str) -> list[tree_sitter.Node]:
    lang = tree.language
    q = tree_sitter.Query(lang, sexpr)
    cursor = tree_sitter.QueryCursor(q)
    nodes: list[tree_sitter.Node] = []
    for _pattern_idx, captures_dict in cursor.matches(tree.root_node):
        for _name, node_list in captures_dict.items():
            nodes.extend(node_list)
    return nodes


def node_text(node: tree_sitter.Node, source: bytes) -> str:
    return source[node.start_byte : node.end_byte].decode()


def line_of(node: tree_sitter.Node) -> int:
    return node.start_point[0] + 1
