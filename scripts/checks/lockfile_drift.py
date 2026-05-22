from scripts.checks._base import Checker
from scripts.lib.report import CheckReport


class LockfileDrift(Checker):
    name = "lockfile_drift"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        files = self._changed_files
        manifest_files = [f for f in files if f.name == "package.json"]
        lockfile_staged = any(f.name == "pnpm-lock.yaml" for f in files)

        if manifest_files and not lockfile_staged:
            report.add(
                self.name,
                "package.json changed without pnpm-lock.yaml update. "
                "Run `pnpm install` to regenerate the lockfile and stage it.",
                file=str(manifest_files[0]),
                severity=self.severity,
            )

        return report
