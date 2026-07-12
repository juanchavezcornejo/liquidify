import re

from scripts.checks._base import Checker
from scripts.lib.git import branch_name
from scripts.lib.report import CheckReport

# The LQ number is either a plain ticket number (\d{3,}, e.g. LQ-201) or a
# triage-bucket id — two digits plus an uppercase letter (\d{2}[A-Z], e.g.
# LQ-70A / LQ-70B from liquidify-assessment.md). A bare two-digit number with no
# letter (LQ-99) stays invalid.
PATTERNS = [
    (r"^LQ-(?:\d{3,}|\d{2}[A-Z])-[a-z0-9][a-z0-9-]*$", "LQ-201-orchestrator"),
    (r"^adr-\d{4}-[a-z0-9][a-z0-9-]*$", "adr-0004-coverage"),
    (r"^rg-[a-z0-9]+-[a-z0-9][a-z0-9-]*$", "rg-tokens-rename"),
    # Multi-cluster audit-remediation branches (docs/audit-2026-07-unified.md)
    # aren't tied to one LQ ticket — phase + numeric sub-phase, e.g. the
    # `LQ-audit-phase-1-2` branch clusters w1a/w1b land on.
    (r"^LQ-audit-phase-\d+(?:-\d+)*$", "LQ-audit-phase-1-2"),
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
