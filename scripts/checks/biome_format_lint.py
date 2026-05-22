import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report


class BiomeFormatLint(Checker):
    name = "biome_format_lint"
    stage = "pre-commit"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        cmd = ["pnpm", "biome", "check", "--error-on-warnings", "--staged"]
        reports: list[Report] = []

        try:
            result = subprocess.run(cmd, capture_output=True, text=True, cwd=Path.cwd())
        except FileNotFoundError:
            reports.append(Report(
                checker=self.name,
                severity="error",
                message="Biome check failed: 'pnpm' not found — run 'pnpm install'",
            ))
            return reports

        if result.returncode != 0:
            combined = f"{result.stdout}\n{result.stderr}"
            if "No files were processed" in combined:
                reports.append(Report(
                    checker=self.name,
                    severity="info",
                    message="No files were processed in the project — skipping Biome check",
                ))
            else:
                output = result.stdout.strip() or result.stderr.strip()
                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=f"Biome check failed:\n{output}",
                ))

        return reports
