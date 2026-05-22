import fnmatch
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

GENERATED_DIRS: list[tuple[str, str]] = [
    ("packages/*/dist/**", "pnpm -w build"),
    ("packages/tokens/build/**", "pnpm -w build"),
    ("packages/tokens/css/**", "pnpm -w build"),
    ("packages/*/coverage/**", "pnpm -w test --coverage"),
    (".turbo/**", "pnpm -w build"),
    ("coverage/**", "pnpm -w test --coverage"),
    ("playwright-report/**", "pnpm -w test"),
    ("test-results/**", "pnpm -w test"),
    ("node_modules/**", "pnpm install"),
]


def _matches(pattern: str, path: str) -> bool:
    return fnmatch.fnmatch(path, pattern.replace("**", "*"))


class GeneratedDirs(Checker):
    name = "generated_dirs"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for f in self._changed_files:
            f_str = str(f)
            for pattern, command in GENERATED_DIRS:
                if _matches(pattern, f_str):
                    report.add(
                        self.name,
                        f"generated artifact (regen via `{command}`)",
                        file=f_str,
                    )
                    break

        return report
