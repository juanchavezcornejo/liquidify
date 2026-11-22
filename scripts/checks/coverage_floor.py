import json
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.git import repo_root
from scripts.lib.report import CheckReport

FLOORS: dict[str, dict[str, int]] = {
    "mcp": {"lines": 100, "branches": 90},
    "glass":  {"lines": 100, "branches": 90},
    "motion": {"lines": 100, "branches": 90},
    "react":  {"lines": 100, "branches": 85},
    "tokens": {"lines": 100, "branches": 85},
}


class CoverageFloor(Checker):
    name = "coverage_floor"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        root = self._repo_root()

        for pkg, floors in FLOORS.items():
            cov_path = root / "packages" / "@liquidify" / pkg / "coverage" / "coverage-summary.json"
            if not cov_path.exists():
                report.add(
                    self.name,
                    f"{pkg}: coverage summary not found at {cov_path.relative_to(root)}",
                    severity="error",
                )
                continue

            try:
                data = json.loads(cov_path.read_text())
            except (json.JSONDecodeError, OSError, ValueError):
                report.add(
                    self.name,
                    f"{pkg}: failed to parse coverage JSON at {cov_path.relative_to(root)}",
                    severity="error",
                )
                continue

            total = data.get("total", {})
            line_pct = (total.get("lines") or {}).get("pct", 0)
            branch_pct = (total.get("branches") or {}).get("pct", 0)

            if line_pct < floors["lines"]:
                gap = floors["lines"] - line_pct
                report.add(
                    self.name,
                    f"{pkg}: line coverage {line_pct:.2f}% below floor {floors['lines']}% (gap: {gap:.2f}%)",
                    severity="error",
                )

            if branch_pct < floors["branches"]:
                gap = floors["branches"] - branch_pct
                report.add(
                    self.name,
                    f"{pkg}: branch coverage {branch_pct:.2f}% below floor {floors['branches']}% (gap: {gap:.2f}%)",
                    severity="error",
                )

        return report

    @staticmethod
    def _repo_root() -> Path:
        return repo_root()
