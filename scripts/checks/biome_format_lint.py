import re
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

_LINT_HEADER_RE = re.compile(
    r"^(?P<file>[^\s]+):(?P<line>\d+):(?P<col>\d+)\s+(?P<category>lint/\S+|parse|internalError/\S+)"
)

_FORMAT_HEADER_RE = re.compile(
    r"^(?P<file>[^\s]+)\s+format\s+"
)


class BiomeFormatLint(Checker):
    name = "biome_format_lint"
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        if not files:
            return []
        cmd = ["pnpm", "biome", "check", "--error-on-warnings", "--staged"]
        reports: list[Report] = []

        try:
            result = subprocess.run(cmd, capture_output=True, text=True, cwd=Path.cwd())
        except FileNotFoundError:
            return [Report(
                checker=self.name,
                severity="error",
                message="Biome check failed: 'pnpm' not found — run 'pnpm install'",
            )]

        combined = f"{result.stdout}\n{result.stderr}"

        if "No files were processed" in combined:
            return [Report(
                checker=self.name,
                severity="info",
                message="No files were processed in the project — skipping Biome check",
            )]

        if result.returncode == 0:
            return reports

        found_violation = False
        for line_text in combined.splitlines():
            lint_match = _LINT_HEADER_RE.match(line_text)
            if lint_match:
                reports.append(Report(
                    checker=self.name,
                    message=f"Biome {lint_match.group('category')} violation",
                    file=Path(lint_match.group("file")),
                    line=int(lint_match.group("line")),
                    severity="error",
                ))
                found_violation = True
                continue

            format_match = _FORMAT_HEADER_RE.match(line_text)
            if format_match:
                reports.append(Report(
                    checker=self.name,
                    message="Biome format violation",
                    file=Path(format_match.group("file")),
                    line=0,
                    severity="error",
                ))
                found_violation = True

        if not found_violation:
            reports.append(Report(
                checker=self.name,
                severity="error",
                message=f"Biome check failed:\n{combined.strip()}",
            ))

        return reports
