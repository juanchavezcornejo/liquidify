from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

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
    stages = ["pre-commit"]
    severity = "error"
    full_tree = True

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        for root_rel in COMPONENT_ROOTS:
            root = cwd / root_rel
            if not root.is_dir():
                continue

            for entry in sorted(root.iterdir()):
                if entry.is_dir():
                    self._check_component(entry, report)
                elif entry.is_file():
                    rel = entry.relative_to(cwd)
                    report.add(
                        self.name,
                        f"Unexpected file in component root: {rel}",
                        file=str(rel),
                        severity="error",
                    )

        return report

    def _check_component(self, comp_dir: Path, report: CheckReport):
        name = comp_dir.name
        expected = {
            f.format(name=name) if "{" in f else f
            for f in REQUIRED_FILES
        }

        actual = set(f.name for f in comp_dir.iterdir() if f.is_file())

        missing = expected - actual
        extra = actual - expected
        cwd = Path.cwd()

        if missing:
            report.add(
                self.name,
                f"Component '{name}' is missing files: {', '.join(sorted(missing))}",
                file=str(comp_dir.relative_to(cwd)),
                severity="error",
            )

        if extra:
            report.add(
                self.name,
                f"Component '{name}' has extra files: {', '.join(sorted(extra))}",
                file=str(comp_dir.relative_to(cwd)),
                severity="error",
            )
