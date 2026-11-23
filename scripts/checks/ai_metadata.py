"""Validate generated public metadata against the current built artifacts."""
import subprocess
from pathlib import Path
from scripts.checks._base import Checker
from scripts.lib.report import Report

class AiMetadata(Checker):
    name = "ai_metadata"
    stage = "pre-push"

    def run(self, files: list[Path]) -> list[Report]:
        reports = []
        root = Path(__file__).resolve().parents[2]
        script = root / "scripts/metadata/generate.mts"
        for package in ("tokens", "motion", "glass", "react"):
            # Build hooks run inside packages; CI checks run at the root.
            # Ambient TypeScript discovery must not change the serialized API.
            for cwd in (root, root / "packages/@liquidify" / package):
                result = subprocess.run(["pnpm", "exec", "tsx", str(script), package, "--check"], cwd=cwd, capture_output=True, text=True, timeout=120)
                if result.returncode:
                    reports.append(Report(checker=self.name, severity="error", message=f"{package} from {cwd}: {result.stdout}{result.stderr}"))
        return reports
