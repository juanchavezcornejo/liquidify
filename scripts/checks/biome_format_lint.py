import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport


class BiomeFormatLint(Checker):
    name = "biome_format_lint"
    stages = ["pre-commit", "pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage="pre-commit")
        cmd = ["pnpm", "biome", "check", "--error-on-warnings"]

        result = subprocess.run(cmd, capture_output=True, text=True, cwd=Path.cwd())

        if result.returncode != 0:
            output = result.stdout.strip() or result.stderr.strip()
            report.add(
                self.name,
                f"Biome check failed:\n{output}",
                severity="error",
            )

        return report
