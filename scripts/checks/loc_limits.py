"""LQ-212 · checker: loc_limits.py

Per-file-type non-blank line ceilings. Comments count, blank lines do not.

Ceilings (file_type → glob → max non-blank lines):
    subagent  .claude/agents/*.md, .opencode/agents/*.md   60
    command   .claude/commands/*.md, .opencode/commands/*.md  30
    package   packages/@liquidify/<name>/README.md         150
    readme    other package READMEs                         25
    claudemd  CLAUDE.md (repo root only)                    80
    adr       docs/adr/*.md                                 200
"""

from fnmatch import fnmatch
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

CEILINGS: list[tuple[str, tuple[str, ...], int]] = [
    ("subagent",  (".claude/agents/*.md", ".opencode/agents/*.md"), 60),
    ("command",   (".claude/commands/*.md", ".opencode/commands/*.md"), 30),
    ("readme",    ("packages/*/README.md",), 25),
    ("claudemd",  ("CLAUDE.md",), 80),
    ("adr",       ("docs/adr/*.md",), 200),
]


def classify(path: Path) -> tuple[str, int] | None:
    """Return (file_type, ceiling) if path matches any rule, else None."""
    # npm renders each package root README as its installation and usage guide.
    # fnmatch("*") also spans directories, so match this depth explicitly.
    if (
        len(path.parts) == 4
        and path.parts[:2] == ("packages", "@liquidify")
        and path.name == "README.md"
    ):
        return ("package readme", 150)
    posix = path.as_posix()
    for file_type, globs, ceiling in CEILINGS:
        if any(fnmatch(posix, g) for g in globs):
            return file_type, ceiling
    return None


def count_non_blank(path: Path) -> int:
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except (OSError, ValueError):
        return 0
    return sum(1 for line in text.splitlines() if line.strip())


class LocLimits(Checker):
    name = "loc_limits"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            classification = classify(path)
            if classification is None:
                continue
            file_type, ceiling = classification

            if not path.exists():
                continue

            actual = count_non_blank(path)
            if actual > ceiling:
                report.add(
                    self.name,
                    f"{path.as_posix()}: {actual} non-blank lines, max {ceiling} for {file_type}",
                    file=path.as_posix(),
                    severity="error",
                )

        return report
