"""bible_refs_exist.py — every §NN section cross-reference resolves.

Guards the bible after sections are folded or renumbered. A ``§05`` reference
that no longer maps to a ``docs/s05-*.md`` file is rejected at pre-commit.
Pairs with the full-tree scan in ``scripts/tools/cleanup_score.py`` (D1).
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

FILE_GLOBS = (
    "docs/*.md",
    "docs/adr/*.md",
    "packages/*/src/**/*.ts",
    "packages/*/src/**/*.tsx",
)

SECTION_REF_RE = re.compile(r"§(\d{2})")
SECTION_FILE_RE = re.compile(r"^s(\d{2})-")

# Module-level so unit tests can point it at a temporary fixture directory.
DOCS_DIR = Path("docs")


def existing_section_numbers() -> set[str]:
    """The two-digit ids of every bible section file on disk."""
    nums: set[str] = set()
    if DOCS_DIR.is_dir():
        for p in DOCS_DIR.glob("s*.md"):
            m = SECTION_FILE_RE.match(p.name)
            if m:
                nums.add(m.group(1))
    return nums


class BibleRefsExist(Checker):
    name = "bible_refs_exist"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        known = existing_section_numbers()
        reports: list[Report] = []
        for fpath in files:
            try:
                content = fpath.read_text(errors="replace")
            except OSError:
                continue
            for m in SECTION_REF_RE.finditer(content):
                num = m.group(1)
                if num in known:
                    continue
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"Reference to §{num} but no "
                            f"docs/s{num}-*.md section exists"
                        ),
                        file=fpath,
                        line=content.count("\n", 0, m.start()) + 1,
                        fix=(
                            "Point the cross-reference at the renumbered "
                            "section, or restore the section file"
                        ),
                    )
                )
        return reports
