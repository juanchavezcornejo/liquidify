"""adr_refs_exist.py — every ADR-NNNN reference resolves to a docs/adr file.

Guards the contiguous ADR canon. A renumber or removal that leaves a dangling
``ADR-XXXX`` reference anywhere in the docs, package source, or checker
messages is rejected at pre-commit. The full-tree equivalent lives in
``scripts/tools/cleanup_score.py`` (dimension D1); this checker gives fast
local feedback on the changed files of a single commit.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

FILE_GLOBS = (
    "docs/*.md",
    "docs/adr/*.md",
    "docs/components/**/*.md",
    "packages/*/src/**/*.ts",
    "packages/*/src/**/*.tsx",
    "scripts/checks/*.py",
)

ADR_REF_RE = re.compile(r"ADR-(\d{4})")
ADR_FILE_RE = re.compile(r"^(\d{4})-")

# An ADR id may be cited before its file exists when the line marks it as an
# unwritten decision (the open-decisions ledger in §19). Those are not
# dangling references — only resolved citations to a missing file are.
PENDING_RE = re.compile(r"pending|proposed|\bopen\b|tbd", re.IGNORECASE)

# Module-level so unit tests can point it at a temporary fixture directory.
ADR_DIR = Path("docs/adr")


def existing_adr_numbers() -> set[str]:
    """The four-digit ids of every ADR file currently on disk."""
    nums: set[str] = set()
    if ADR_DIR.is_dir():
        for p in ADR_DIR.glob("*.md"):
            m = ADR_FILE_RE.match(p.name)
            if m:
                nums.add(m.group(1))
    return nums


class AdrRefsExist(Checker):
    name = "adr_refs_exist"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        known = existing_adr_numbers()
        reports: list[Report] = []
        for fpath in files:
            try:
                content = fpath.read_text(errors="replace")
            except OSError:
                continue
            lines = content.splitlines()
            for m in ADR_REF_RE.finditer(content):
                num = m.group(1)
                if num in known:
                    continue
                line_no = content.count("\n", 0, m.start()) + 1
                if PENDING_RE.search(lines[line_no - 1]):
                    continue
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"Reference to ADR-{num} but no "
                            f"docs/adr/{num}-*.md exists"
                        ),
                        file=fpath,
                        line=line_no,
                        fix=(
                            "Point the reference at the renumbered ADR, or "
                            "restore the ADR file"
                        ),
                    )
                )
        return reports
