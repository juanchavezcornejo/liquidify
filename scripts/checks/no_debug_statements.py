"""no_debug_statements checker — rejects console.* and debugger statements in shipped code.

Pre-commit checker that walks the TypeScript/TSX AST using tree-sitter to find
any debug output left in package source.  Covers:

* ``console.<method>(...)`` — log, warn, error, info, debug, trace, etc.
* ``debugger;`` statements

Target scope: any ``.ts`` or ``.tsx`` file under ``packages/*/src/**``.

A stray ``console.log`` or ``debugger`` is flagged with ``file:line`` so the
author can remove it before commit.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport
from scripts.lib import ts_parse


class NoDebugStatements(Checker):
    name = "no_debug_statements"
    stages = ["pre-commit"]
    severity = "error"

    _CONSOLE_QUERY = """
(call_expression
  function: (member_expression
    object: (identifier) @obj
    property: (property_identifier) @prop)
  (#eq? @obj "console")) @call
"""

    _DEBUGGER_QUERY = "(debugger_statement) @dbg"

    @staticmethod
    def _is_package_src(filepath: Path) -> bool:
        parts = filepath.parts
        try:
            src_idx = parts.index("src")
        except ValueError:
            return False
        return src_idx >= 2 and parts[0] == "packages"

    @staticmethod
    def _method_name(text: str) -> str:
        prefix = "console."
        if text.startswith(prefix):
            rest = text[len(prefix) :]
            paren = rest.find("(")
            return rest[:paren] if paren != -1 else rest
        return text

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        files = self._changed_files
        if not files:
            return report

        for filepath in files:
            if filepath.suffix not in (".ts", ".tsx"):
                continue
            if not self._is_package_src(filepath):
                continue

            try:
                tree = ts_parse.parse(filepath)
                source = filepath.read_bytes()

                # ----- console.*() calls -------------------------------------------------------
                nodes = ts_parse.query(tree, self._CONSOLE_QUERY)
                call_nodes = [n for n in nodes if n.type == "call_expression"]
                for node in call_nodes:
                    text = ts_parse.node_text(node, source)
                    line = ts_parse.line_of(node)
                    method = self._method_name(text)
                    report.add(
                        self.name,
                        f"console.{method}() call found",
                        file=str(filepath),
                        line=line,
                    )

                # ----- debugger; statements ----------------------------------------------------
                dbg_nodes = ts_parse.query(tree, self._DEBUGGER_QUERY)
                debugger_stmts = [n for n in dbg_nodes if n.type == "debugger_statement"]
                for node in debugger_stmts:
                    line = ts_parse.line_of(node)
                    report.add(
                        self.name,
                        "debugger statement found",
                        file=str(filepath),
                        line=line,
                    )

            except Exception as e:
                report.add(
                    self.name,
                    f"Failed to parse {filepath}: {e}",
                    file=str(filepath),
                    severity="error",
                )

        return report
