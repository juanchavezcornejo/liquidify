import re

from scripts.checks._base import Checker
from scripts.lib.git import branch_name
from scripts.lib.report import CheckReport

PATTERNS = [
    (r"^LQ-\d{3,}-[a-z0-9][a-z0-9-]*$", "LQ-201-orchestrator"),
    (r"^adr-\d{4}-[a-z0-9][a-z0-9-]*$", "adr-0004-coverage"),
    (r"^rg-[a-z0-9]+-[a-z0-9][a-z0-9-]*$", "rg-tokens-rename"),
    (r"^main$", "main"),
]


class BranchName(Checker):
    name = "branch_name"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        name = branch_name()

        for pattern, _example in PATTERNS:
            if re.match(pattern, name):
                return report

        patterns_str = "\n".join(
            f"  {pattern}  (e.g. {example})"
            for pattern, example in PATTERNS
        )
        report.add(
            self.name,
            f"Branch name '{name or '(detached HEAD)'}' does not match any allowed pattern:\n"
            f"{patterns_str}",
            severity="error",
        )
        return report
