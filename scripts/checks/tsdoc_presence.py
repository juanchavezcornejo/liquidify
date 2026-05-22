"""TSDoc presence checker — enforces that package entry points have
file-level and per-export TSDoc blocks.

Consumed from check.py via the Checker base class. Runs at pre-commit.
Driven by the output of _tsdoc_parse.ts (LQ-206).
"""

import fnmatch
import json
import subprocess
from pathlib import Path
from typing import Optional

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport
from scripts.lib.ts_parse import line_of, node_text, parse


class TsdocPresence(Checker):
    name = "tsdoc_presence"
    stages = ["pre-commit"]
    severity = "error"

    _repo_root_cache: Optional[Path] = None

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        index_files = [f for f in self._changed_files if self._is_index_ts(f)]

        if not index_files:
            return report

        for file_path in index_files:
            try:
                self._check_file(file_path, report)
            except Exception as e:
                report.add(
                    self.name,
                    f"{file_path}: checker error: {e}",
                    file=str(file_path),
                    severity="error",
                )

        return report

    @staticmethod
    def _is_index_ts(p: Path) -> bool:
        return fnmatch.fnmatch(str(p), "packages/*/src/index.ts")

    @classmethod
    def _repo_root(cls) -> Optional[Path]:
        if cls._repo_root_cache is not None:
            return cls._repo_root_cache
        try:
            result = subprocess.run(
                ["git", "rev-parse", "--show-toplevel"],
                capture_output=True,
                text=True,
                check=True,
            )
            cls._repo_root_cache = Path(result.stdout.strip())
        except subprocess.CalledProcessError:
            cls._repo_root_cache = None
        return cls._repo_root_cache

    def _check_file(self, file_path: Path, report: CheckReport):
        if not file_path.exists():
            return

        tsdoc_data = self._run_tsdoc_parse(file_path)
        if tsdoc_data is None:
            report.add(
                self.name,
                f"{file_path}: TSDoc parse failed — skipping TSDoc checks",
                file=str(file_path),
                severity="error",
            )
            return

        blocks = tsdoc_data.get("blocks", [])

        self._check_file_level_tsdoc(file_path, blocks, report)
        self._check_export_tsdoc(file_path, blocks, report)

    # ------------------------------------------------------------------
    # TSDoc data (from _tsdoc_parse.ts)
    # ------------------------------------------------------------------

    def _run_tsdoc_parse(self, file_path: Path) -> Optional[dict]:
        cwd = self._repo_root()
        if cwd is None:
            return None
        try:
            result = subprocess.run(
                ["pnpm", "exec", "tsx", "scripts/checks/_tsdoc_parse.ts"],
                input=str(file_path.resolve()) + "\n",
                capture_output=True,
                text=True,
                cwd=cwd,
                timeout=30,
            )
            if result.returncode != 0:
                return None
            json_line = result.stdout.strip()
            if not json_line:
                return None
            return json.loads(json_line)
        except (subprocess.TimeoutExpired, FileNotFoundError,
                json.JSONDecodeError, OSError):
            return None

    # ------------------------------------------------------------------
    # File-level TSDoc
    # ------------------------------------------------------------------

    def _check_file_level_tsdoc(
        self, file_path: Path, blocks: list, report: CheckReport
    ):
        file_blocks = [b for b in blocks if not b.get("symbol")]
        if not file_blocks:
            report.add(
                self.name,
                f"{file_path}: file-level TSDoc missing",
                file=str(file_path),
            )
            return

        for b in file_blocks:
            count = self._count_jsdoc_non_blank_lines(file_path, b["line"])
            if count < 3:
                report.add(
                    self.name,
                    f"{file_path}:{b['line']}: file-level TSDoc has "
                    f"{count} non-blank lines (need \u22653)",
                    file=str(file_path),
                    line=b["line"],
                )

    @staticmethod
    def _count_jsdoc_non_blank_lines(file_path: Path, start_line: int) -> int:
        try:
            text = file_path.read_text()
            lines = text.split("\n")
        except OSError:
            return 0

        if start_line < 1 or start_line > len(lines):
            return 0

        idx = start_line - 1
        line = lines[idx].strip()
        if not line.startswith("/**"):
            return 0

        content = 0
        for i in range(idx, len(lines)):
            stripped = lines[i].strip()
            if stripped == "/**":
                continue
            if stripped in ("*/", "**/"):
                break
            if stripped.startswith("*"):
                inner = stripped[1:].strip()
                if inner:
                    content += 1
            elif stripped:
                content += 1
        return content

    # ------------------------------------------------------------------
    # Per-export TSDoc
    # ------------------------------------------------------------------

    def _check_export_tsdoc(
        self, file_path: Path, blocks: list, report: CheckReport
    ):
        tsdoc_names = {b["symbol"] for b in blocks if b.get("symbol")}
        exports = self._find_named_exports(file_path)

        for symbol, ln in exports:
            if symbol not in tsdoc_names:
                report.add(
                    self.name,
                    f"{file_path}:{ln}: {symbol} missing TSDoc",
                    file=str(file_path),
                    line=ln,
                )

    def _find_named_exports(self, file_path: Path) -> list[tuple[str, int]]:
        try:
            tree = parse(file_path)
            source = file_path.read_bytes()
        except (FileNotFoundError, OSError):
            return []

        result: list[tuple[str, int]] = []
        self._walk_for_exports(tree.root_node, source, result)
        return result

    def _walk_for_exports(
        self, node, source: bytes, result: list
    ):
        for child in node.named_children:
            if child.type == "export_statement":
                self._process_export(child, source, result)
            else:
                self._walk_for_exports(child, source, result)

    def _process_export(
        self, export_node, source: bytes, result: list
    ):
        children = export_node.named_children
        child_types = {c.type for c in children}

        has_source = "string" in child_types
        has_type_kw = any(
            c.type == "type" for c in children
        )

        if has_source and has_type_kw:
            return

        if has_source:
            return

        for child in children:
            if child.type in DECLARATION_NODE_TYPES:
                name = self._extract_decl_name(child, source)
                if name:
                    result.append((name, line_of(child)))
                return

    @staticmethod
    def _extract_decl_name(decl_node, source: bytes) -> Optional[str]:
        for child in decl_node.named_children:
            if child.type in ("identifier", "type_identifier"):
                return node_text(child, source)
        for child in decl_node.named_children:
            name = TsdocPresence._extract_decl_name(child, source)
            if name is not None:
                return name
        return None


DECLARATION_NODE_TYPES = frozenset({
    "function_declaration",
    "class_declaration",
    "lexical_declaration",
    "variable_declaration",
    "type_alias_declaration",
    "interface_declaration",
    "enum_declaration",
})
