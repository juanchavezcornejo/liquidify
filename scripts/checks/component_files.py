from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

REQUIRED_FILES = [
    "spec.md",
    "{name}.tsx",
    "{name}.test.tsx",
    "{name}.stories.tsx",
    "{name}.e2e.spec.ts",
]

COMPONENT_ROOTS = [
    "packages/@liquidify/react/src/components",
]


class ComponentFiles(Checker):
    name = "component_files"
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()

        for root_rel in COMPONENT_ROOTS:
            root = cwd / root_rel
            if not root.is_dir():
                continue

            for entry in sorted(root.iterdir()):
                if entry.is_dir():
                    self._check_component(entry, reports, cwd)
                elif entry.is_file():
                    rel = entry.relative_to(cwd)
                    reports.append(Report(
                        checker=self.name,
                        message=f"Unexpected file in component root: {rel}",
                        file=rel,
                        severity="error",
                    ))

        return reports

    def _check_component(self, comp_dir: Path, reports: list[Report], cwd: Path):
        name = comp_dir.name
        expected = {
            f.format(name=name) if "{" in f else f
            for f in REQUIRED_FILES
        }

        actual = set(f.name for f in comp_dir.iterdir() if f.is_file())

        missing = expected - actual
        extra = actual - expected

        if missing:
            reports.append(Report(
                checker=self.name,
                message=f"Component '{name}' is missing files: {', '.join(sorted(missing))}",
                file=comp_dir.relative_to(cwd),
                severity="error",
            ))

        if extra:
            reports.append(Report(
                checker=self.name,
                message=f"Component '{name}' has extra files: {', '.join(sorted(extra))}",
                file=comp_dir.relative_to(cwd),
                severity="error",
            ))
