from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.git import branch_name
from scripts.lib.report import Report


class BranchProtection(Checker):
    name = "branch_protection"
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        current = branch_name()

        if current == "":
            reports.append(Report(
                checker=self.name,
                message="HEAD is detached — must be on a feature branch to commit. "
                "Create a branch: LQ-NNN-slug / adr-NNNN-slug / rg-id-slug.",
                severity="error",
            ))
        elif current == "main":
            reports.append(Report(
                checker=self.name,
                message="Direct commits to 'main' are blocked. "
                "Create a feature branch: LQ-NNN-slug / adr-NNNN-slug / rg-id-slug.",
                severity="error",
            ))

        return reports
