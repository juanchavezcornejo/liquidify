"""TODO/FIXME format checker for pre-commit hook stack — LQ-216.

Rules:
- Every TODO / FIXME must match: (TODO|FIXME)(LQ-NNN): description
- Scan paths: packages/*/src/**, apps/*/src/**, scripts/**, docs/**
- Skip generated dirs (LQ-218).
"""

import re
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

TODO_KEYWORD_RE = re.compile(r"\b(TODO|FIXME)\b")
ALLOWED_TODO_RE = re.compile(r"^(TODO|FIXME)\(LQ-\d{3,}\):\s+\S")

# Comment markers that precede a real TODO. Lines without one of these
# markers (before the TODO occurrence) are treated as prose, not code,
# and are not flagged.
COMMENT_PREFIX_RE = re.compile(r"(?://|#|/\*|^\s*\*|<!--)")

SCAN_GLOBS = [
    "packages/*/src/**",
    "apps/*/src/**",
    "scripts/**",
    "docs/**",
]

SKIP_GLOBS = [
    "packages/*/dist/**",
    "packages/tokens/build/**",
    "packages/tokens/css/**",
    "packages/*/coverage/**",
    ".turbo/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "node_modules/**",
    # Self-referential: the checker and its tests legitimately contain
    # literal "TODO"/"FIXME" strings as regex/data fixtures.
    "scripts/checks/todo_format.py",
    "scripts/test_todo_format.py",
    # Generated HTML mirror of docs/*.md — the bible's prose mentions
    # the TODO format meta-explanatorily, not as actionable TODOs.
    "docs/html/**",
]


def _glob_to_re(glob_pattern: str) -> re.Pattern:
    parts = glob_pattern.split("/")
    regex_parts = []
    for part in parts:
        if part == "**":
            regex_parts.append(r".*")
        elif part == "*":
            regex_parts.append(r"[^/]+")
        else:
            regex_parts.append(re.escape(part))
    return re.compile("^" + "/".join(regex_parts) + "$")


_scan_regexes = [_glob_to_re(g) for g in SCAN_GLOBS]
_skip_regexes = [_glob_to_re(g) for g in SKIP_GLOBS]


class TodoFormat(Checker):
    name = "todo_format"
    stages = ["pre-commit"]
    full_tree = True

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        root = self._repo_root()
        result = subprocess.run(
            ["git", "ls-files"],
            capture_output=True, text=True, cwd=root,
        )
        if result.returncode != 0:
            report.add(
                self.name,
                f"Failed to list tracked files: {result.stderr.strip()}",
                severity="error",
            )
            return report

        files = [Path(f) for f in result.stdout.strip().splitlines() if f]

        for fpath in files:
            fstr = str(fpath)
            if not any(r.search(fstr) for r in _scan_regexes):
                continue
            if any(r.search(fstr) for r in _skip_regexes):
                continue

            try:
                content = (root / fpath).read_text(errors="replace")
            except OSError:
                continue

            for lineno, line in enumerate(content.splitlines(), start=1):
                self._check_line(report, fpath, lineno, line)

        return report

    def _check_line(self, report: CheckReport, fpath: Path, lineno: int, line: str):
        for m in TODO_KEYWORD_RE.finditer(line):
            prefix = line[: m.start()]
            if not COMMENT_PREFIX_RE.search(prefix):
                continue
            substring = line[m.start():]
            if not ALLOWED_TODO_RE.match(substring):
                report.add(
                    self.name,
                    "TODO/FIXME missing LQ-NNN backlink; expected `TODO(LQ-NNN): ...`",
                    file=str(fpath),
                    line=lineno,
                    severity="error",
                )
                return

    @staticmethod
    def _repo_root() -> Path:
        result = subprocess.run(
            ["git", "rev-parse", "--show-toplevel"],
            capture_output=True, text=True,
        )
        return Path(result.stdout.strip())
