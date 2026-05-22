"""LOC limits checker — enforces file length ceilings by type."""

import fnmatch
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

RULES: list[tuple[list[str], str, int]] = [
    ([".claude/agents/*.md", ".opencode/agents/*.md"], "subagent", 60),
    ([".claude/commands/*.md", ".opencode/commands/*.md"], "command", 30),
    (["packages/*/README.md"], "README", 25),
    (["CLAUDE.md"], "CLAUDE.md", 80),
    (["docs/adr/*.md"], "ADR", 200),
]


def _classify(path: Path) -> tuple[str | None, int | None]:
    s = str(path)
    for globs, file_type, ceiling in RULES:
        for pattern in globs:
            if fnmatch.fnmatch(s, pattern):
                return file_type, ceiling
    return None, None


def _non_blank_lines(path: Path) -> int:
    with open(path, encoding="utf-8") as f:
        return sum(1 for line in f if line.strip())


class LocLimits(Checker):
    name = "loc_limits"
    stage = "pre-commit"
    default_severity = "warning"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []

        for path in files:
            if not path.exists():
                continue

            file_type, ceiling = _classify(path)
            if file_type is None:
                continue

            try:
                count = _non_blank_lines(path)
            except (OSError, UnicodeDecodeError):
                continue

            if count > ceiling:
                reports.append(Report(
                    checker=self.name,
                    message=f"{path}: {count} non-blank lines, max {ceiling} for {file_type}",
                    file=path,
                    severity=self.default_severity,
                ))

        return reports
