"""Unit tests for scripts/lib/ts_parse.py — tree-sitter TypeScript wrapper."""
import tempfile
from pathlib import Path

import pytest

from scripts.lib.ts_parse import parse, query, node_text, line_of


TS_SOURCE = b"const x: number = 1;\nlet y = 2;\nexport function foo() {}\n"
TSX_SOURCE = b"const x: number = 1;\nconst el = <div>hello</div>;\n"


class TestParse:
    def test_parse_ts_file(self):
        """parse() returns a Tree for a .ts file."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(TS_SOURCE)
            f.flush()
            path = Path(f.name)

        try:
            tree = parse(path)
            assert tree.root_node.type == "program"
        finally:
            path.unlink()

    def test_parse_tsx_file(self):
        """parse() uses TSX grammar for .tsx files."""
        with tempfile.NamedTemporaryFile(suffix=".tsx", delete=False) as f:
            f.write(TSX_SOURCE)
            f.flush()
            path = Path(f.name)

        try:
            tree = parse(path)
            assert tree.root_node.type == "program"
            children = tree.root_node.named_children
            assert len(children) >= 2
        finally:
            path.unlink()

    def test_parse_non_ts_file_defaults_to_ts(self):
        """parse() falls back to TS grammar for unknown extensions."""
        with tempfile.NamedTemporaryFile(suffix=".js", delete=False) as f:
            f.write(TS_SOURCE)
            f.flush()
            path = Path(f.name)

        try:
            tree = parse(path)
            assert tree.root_node.type == "program"
        finally:
            path.unlink()

    def test_parse_empty_file(self):
        """parse() handles empty files gracefully."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(b"")
            f.flush()
            path = Path(f.name)

        try:
            tree = parse(path)
            assert tree.root_node.type == "program"
        finally:
            path.unlink()

    def test_parse_caches_by_mtime(self):
        """parse() caches result when file is unchanged."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(TS_SOURCE)
            f.flush()
            path = Path(f.name)

        try:
            tree1 = parse(path)
            tree2 = parse(path)
            assert tree1 is tree2
        finally:
            path.unlink()

    def test_parse_invalidates_cache_on_content_change(self):
        """parse() re-parses when file mtime changes."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(TS_SOURCE)
            f.flush()
            path = Path(f.name)

        try:
            tree1 = parse(path)
            path.write_text("const updated: number = 42;")
            tree2 = parse(path)
            assert tree1 is not tree2
        finally:
            path.unlink()

    def test_parse_file_not_found(self):
        """parse() raises FileNotFoundError for missing files."""
        with pytest.raises(FileNotFoundError):
            parse(Path("/nonexistent/file.ts"))


class TestQuery:
    def test_query_captures_nodes(self):
        """query() returns captured nodes from a s-expression."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(TS_SOURCE)
            f.flush()
            path = Path(f.name)

        try:
            tree = parse(path)
            nodes = query(tree, "(variable_declarator name: (identifier) @name)")
            assert len(nodes) >= 1
            for node in nodes:
                assert node.type == "identifier"
        finally:
            path.unlink()

    def test_query_no_match_returns_empty(self):
        """query() returns empty list when nothing matches."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(b"const x = 1;")
            f.flush()
            path = Path(f.name)

        try:
            tree = parse(path)
            nodes = query(tree, '(class_declaration) @klass')
            assert nodes == []
        finally:
            path.unlink()

    def test_query_multiple_capture_names(self):
        """query() returns nodes from all capture groups."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(TS_SOURCE)
            f.flush()
            path = Path(f.name)

        try:
            tree = parse(path)
            nodes = query(tree, "(variable_declarator name: (identifier) @name value: (_) @val)")
            assert len(nodes) >= 2
        finally:
            path.unlink()


class TestNodeText:
    def test_node_text_extracts_correct_string(self):
        """node_text() returns the source text for a node."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(TS_SOURCE)
            f.flush()
            path = Path(f.name)

        try:
            source = path.read_bytes()
            tree = parse(path)
            child = tree.root_node.children[0]
            text = node_text(child, source)
            assert text == "const x: number = 1;"
        finally:
            path.unlink()

    def test_node_text_single_token(self):
        """node_text() works for single-token nodes like identifiers."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(b"const hello = 1;")
            f.flush()
            path = Path(f.name)

        try:
            source = path.read_bytes()
            tree = parse(path)
            nodes = query(tree, "(identifier) @id")
            assert len(nodes) >= 1
            text = node_text(nodes[0], source)
            assert text == "hello"
        finally:
            path.unlink()


class TestLineOf:
    def test_line_of_first_line(self):
        """line_of() returns 1 for nodes on line 1."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(b"const x = 1;")
            f.flush()
            path = Path(f.name)

        try:
            tree = parse(path)
            child = tree.root_node.children[0]
            assert line_of(child) == 1
        finally:
            path.unlink()

    def test_line_of_second_line(self):
        """line_of() returns 2 for nodes on line 2."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(b"\nconst y = 2;")
            f.flush()
            path = Path(f.name)

        try:
            tree = parse(path)
            child = tree.root_node.children[0]
            assert line_of(child) == 2
        finally:
            path.unlink()

    def test_line_of_multiline(self):
        """line_of() returns correct line for nodes in multiline source."""
        with tempfile.NamedTemporaryFile(suffix=".ts", delete=False) as f:
            f.write(TS_SOURCE)
            f.flush()
            path = Path(f.name)

        try:
            tree = parse(path)
            children = tree.root_node.named_children
            last = children[-1]
            assert line_of(last) == 3
        finally:
            path.unlink()
