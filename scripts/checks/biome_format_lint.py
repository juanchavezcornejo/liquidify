import re
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

_LINT_HEADER_RE = re.compile(
    r"^(?P<file>[^\s]+):(?P<line>\d+):(?P<col>\d+)\s+(?P<category>lint/\S+|parse|internalError/\S+)"
)

_FORMAT_HEADER_RE = re.compile(
    r"^(?P<file>[^\s]+)\s+format\s+"
)


class BiomeFormatLint(Checker):
    name = "biome_format_lint"
    stages = ["pre-commit", "pre-push"]
    severity = "error"
    # file_globs intentionally left empty — Biome has its own project-level config (biome.json)
    # for which files to check; passing all changed files lets Biome apply its own rules.

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        filtered = self.filter_files(self._changed_files)
        if not filtered:
            return report

        cmd = ["pnpm", "biome", "check"]
        cmd.extend(str(f) for f in filtered)

        try:
            result = subprocess.run(cmd, capture_output=True, text=True, cwd=Path.cwd())
        except FileNotFoundError:
            report.add(
                self.name,
                "Biome check failed: 'pnpm' not found — run 'pnpm install'",
                severity="error",
            )
            return report

        combined = f"{result.stdout}\n{result.stderr}"

        if "No files were processed" in combined:
            report.add(
                self.name,
                "No files were processed in the project — skipping Biome check",
                severity="info",
            )
            return report

        if result.returncode == 0:
            return report

        found_violation = False
        for line_text in combined.splitlines():
            lint_match = _LINT_HEADER_RE.match(line_text)
            if lint_match:
                report.add(
                    self.name,
                    f"Biome {lint_match.group('category')} violation",
                    file=lint_match.group("file"),
                    line=int(lint_match.group("line")),
                    severity="error",
                )
                found_violation = True
                continue

            format_match = _FORMAT_HEADER_RE.match(line_text)
            if format_match:
                report.add(
                    self.name,
                    "Biome format violation",
                    file=format_match.group("file"),
                    line=0,
                    severity="error",
                )
                found_violation = True

        if not found_violation:
            report.add(
                self.name,
                f"Biome check failed:\n{combined.strip()}",
                severity="error",
            )

        return report
