import json
import shutil
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport


class Secrets(Checker):
    name = "secrets"
    stages = ["pre-commit"]
    severity = "error"

    def _config_path(self) -> Path:
        return Path(__file__).parent.parent / ".gitleaks.toml"

    def _gitleaks_cmd(self) -> list[str]:
        gitleaks = shutil.which("gitleaks")
        if gitleaks:
            return [gitleaks]
        pnpm = shutil.which("pnpm") or "pnpm"
        return [pnpm, "dlx", "gitleaks"]

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        try:
            result = subprocess.run(
                self._gitleaks_cmd() + [
                    "protect",
                    "--staged",
                    "--no-banner",
                    "--redact",
                    "--report-format", "json",
                    "--report-path", "-",
                    "--config", str(self._config_path()),
                ],
                capture_output=True,
                text=True,
                cwd=Path.cwd(),
            )
        except FileNotFoundError:
            report.add(
                self.name,
                "gitleaks not available — install with 'brew install gitleaks'",
                severity="warning",
            )
            return report

        if result.returncode == 0:
            return report

        try:
            findings = json.loads(result.stdout)
        except (json.JSONDecodeError, TypeError):
            report.add(
                self.name,
                f"gitleaks tool error (code {result.returncode}): {result.stderr.strip() or result.stdout.strip() or 'unknown error'}",
                severity="warning",
            )
            return report

        if not isinstance(findings, list):
            report.add(
                self.name,
                "gitleaks returned unexpected output format",
                severity="warning",
            )
            return report

        for finding in findings:
            file_path = finding.get("file", "")
            rule_id = finding.get("ruleID", "unknown")
            line_content = finding.get("line", "")
            report.add(
                self.name,
                f"[{rule_id}] secret detected: {line_content.strip()}",
                file=file_path,
                line=finding.get("lineNumber", 0),
                severity="error",
            )

        return report
