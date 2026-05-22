from scripts.checks._base import Checker
from scripts.lib.report import CheckReport


class EnvFiles(Checker):
    name = "env_files"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for f in self._changed_files:
            name = f.name
            if name.startswith(".env") and not name.endswith(".example"):
                report.add(
                    self.name,
                    f"Staging {name} is blocked — real secrets must never enter history. "
                    f"Rename to {name}.example or add a .gitignore entry instead.",
                    file=str(f),
                    severity="error",
                )

        return report
