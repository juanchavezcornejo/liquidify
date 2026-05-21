import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport


class BiomeFormatLint(Checker):
    name = "biome_format_lint"
    stages = ["pre-commit", "pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cmd = ["pnpm", "biome", "check", "--error-on-warnings"]
        if self._stage == "pre-commit":
            cmd.append("--staged")

        try:
            result = subprocess.run(cmd, capture_output=True, text=True, cwd=Path.cwd())
        except FileNotFoundError:
            report.add(
                self.name,
                "Biome check failed: 'pnpm' not found — run 'pnpm install'",
                severity="error",
            )
            return report

        if result.returncode != 0:
            output = result.stdout.strip() or result.stderr.strip()
            report.add(
                self.name,
                f"Biome check failed:\n{output}",
                severity="error",
            )

        return report
