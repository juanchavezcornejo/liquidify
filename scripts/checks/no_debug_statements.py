"""no_debug_statements checker — rejects console.* and debugger statements in shipped code.

Pre-commit checker that walks the TypeScript/TSX AST using tree-sitter to find
any debug output left in package source.  Covers:

* ``console.<method>(...)`` — log, warn, error, info, debug, trace, etc.
* ``debugger;`` statements

Target scope: any ``.ts`` or ``.tsx`` file under ``packages/*/src/**``.

A stray ``console.log`` or ``debugger`` is flagged with ``file:line`` so the
author can remove it before commit.

Exception: console.warn() and console.error() are allowed when guarded by
NODE_ENV checks (for development-only warnings and errors), as they are
typically wrapped in `if (process.env.NODE_ENV !== "production")` guards.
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

    # Query to find if a console call is inside a NODE_ENV guard
    _NODE_ENV_GUARD_QUERY = """
(if_statement
  condition: (binary_expression
    left: (member_expression
      object: (member_expression
        object: (identifier) @process
        property: (property_identifier) @env)
      property: (property_identifier) @node_env)
    operator: ("!==" "!=" "!==")
    right: (string) @production))
"""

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

    @staticmethod
    def _is_node_env_guarded(node, source: bytes) -> bool:
        """Check if a console call is inside an `if (process.env.NODE_ENV !== "production")` guard."""
        # Walk up the tree to find an if_statement ancestor
        parent = node.parent
        while parent:
            if parent.type == "if_statement":
                # Found an if statement; check if it's a NODE_ENV guard
                text = ts_parse.node_text(parent, source)
                # Simple heuristic: look for NODE_ENV check in the condition
                if "NODE_ENV" in text and ("production" in text or '"production"' in text or "'production'" in text):
                    return True
                # Stop searching once we hit an outer if statement
                # (we only care about the immediate guard)
                break
            parent = parent.parent
        return False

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

                    # Allow console.warn() and console.error() if guarded by NODE_ENV check
                    if method in ("warn", "error") and self._is_node_env_guarded(node, source):
                        continue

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
