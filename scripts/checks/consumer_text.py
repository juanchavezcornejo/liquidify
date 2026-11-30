"""Reject library-owned user text in shipped runtime source."""
import subprocess
from pathlib import Path
from scripts.checks._base import Checker
from scripts.lib.report import Report


class ConsumerText(Checker):
    name = "consumer_text"
    stage = "pre-commit"
    file_globs = ("packages/*/src/*", "scripts/check-consumer-text*", "scripts/checks/consumer_text.py")

    def run(self, files: list[Path]) -> list[Report]:
        if not files:
            return []
        result = subprocess.run(["node", "scripts/check-consumer-text.mjs"], capture_output=True, text=True)
        if result.returncode:
            return [Report(checker=self.name, severity="error", message=(result.stderr or result.stdout).strip())]
        return []
