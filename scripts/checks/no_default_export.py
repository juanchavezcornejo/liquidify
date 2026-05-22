from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report
from scripts.lib.ts_parse import parse as ts_parse, query as ts_query, line_of

QUERY = """(export_statement "default") @default_export"""


class NoDefaultExport(Checker):
    name = "no_default_export"
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []

        ts_files = [f for f in files if self._matches_globs(f)]
        if not ts_files:
            return reports

        for file_path in ts_files:
            try:
                tree = ts_parse(file_path)
            except Exception:
                continue

            nodes = ts_query(tree, QUERY)
            for node in nodes:
                line = line_of(node)
                reports.append(Report(
                    checker=self.name,
                    message=f"Default export at {file_path}:{line} is not allowed "
                    f"(use named exports: export const/function/class/type/interface)",
                    file=file_path,
                    line=line,
                    severity="error",
                ))

        return reports

    def _matches_globs(self, file_path: Path) -> bool:
        if file_path.suffix not in (".ts", ".tsx"):
            return False
        parts = file_path.parts
        try:
            pkg_idx = parts.index("packages")
        except ValueError:
            return False
        for idx in range(pkg_idx + 1, len(parts)):
            if parts[idx] == "src":
                return True
        return False
