from scripts.checks._base import Checker
from scripts.lib.git import branch_name
from scripts.lib.report import CheckReport


class BranchProtection(Checker):
    name = "branch_protection"
    stages = ["pre-commit"]
    severity = "error"
    full_tree = True

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        if not self._changed_files:
            return report

        current = branch_name()

        if current == "":
            report.add(
                self.name,
                "HEAD is detached — must be on a feature branch to commit. "
                "Create a branch: LQ-NNN-slug / adr-NNNN-slug / rg-id-slug.",
                severity="error",
            )
        elif current == "main":
            report.add(
                self.name,
                "Direct commits to 'main' are blocked. "
                "Create a feature branch: LQ-NNN-slug / adr-NNNN-slug / rg-id-slug.",
                severity="error",
            )

        return report
