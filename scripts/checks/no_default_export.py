"""LQ-213 · checker: no_default_export.py

Walk the AST of packages/*/src/** TypeScript files and reject any default
export, enforcing the named-exports-only rule. Critical for LQ-232 sub-step
#3 which asserts `export default 1` is rejected.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport
from scripts.lib.ts_parse import line_of, parse

TS_EXTS = (".ts", ".tsx")


def _matches_scope(path: Path) -> bool:
    """packages/<pkg>/src/**/*.{ts,tsx} with arbitrary subdirectory depth."""
    parts = path.as_posix().split("/")
    if len(parts) < 4:
        return False
    if parts[0] != "packages":
        return False
    if parts[2] != "src":
        return False
    return path.suffix in TS_EXTS


def _find_default_exports(node) -> list[int]:
    """Return 1-indexed line numbers of every default export in the tree."""
    hits: list[int] = []
    stack = [node]
    while stack:
        n = stack.pop()
        if n.type == "export_statement":
            for child in n.children:
                if child.type == "default":
                    hits.append(line_of(n))
                    break
        for c in n.children:
            stack.append(c)
    return hits


class NoDefaultExport(Checker):
    name = "no_default_export"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            if path.suffix not in TS_EXTS:
                continue
            if not _matches_scope(path):
                continue
            if not path.exists():
                continue

            try:
                tree = parse(path)
            except Exception as e:
                report.add(
                    self.name,
                    f"Failed to parse {path.as_posix()}: {e}",
                    file=path.as_posix(),
                    severity="warning",
                )
                continue

            for line in _find_default_exports(tree.root_node):
                report.add(
                    self.name,
                    "Default exports are forbidden — use named exports for explicit, "
                    "tree-shakeable surface.",
                    file=path.as_posix(),
                    line=line,
                    severity="error",
                )

        return report
