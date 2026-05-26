import json
import subprocess

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

DEP_SECTIONS = (
    "dependencies",
    "devDependencies",
    "peerDependencies",
    "optionalDependencies",
)


def _dep_signature(text: str) -> dict[str, dict[str, str]]:
    """Return only the dep-shaped slice of a package.json — name→version maps.

    Non-dep keys (scripts, exports, description) are ignored so the checker
    fires only when an actual install/lockfile-affecting change happens.
    """
    try:
        data = json.loads(text or "{}")
    except json.JSONDecodeError:
        return {}
    return {k: dict(data.get(k, {})) for k in DEP_SECTIONS}


def _head_text(path: str) -> str:
    try:
        return subprocess.check_output(
            ["git", "show", f"HEAD:{path}"],
            stderr=subprocess.DEVNULL,
            text=True,
        )
    except subprocess.CalledProcessError:
        return ""  # new file on this commit


class LockfileDrift(Checker):
    name = "lockfile_drift"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        files = self._changed_files
        manifest_files = [f for f in files if f.name == "package.json"]
        lockfile_staged = any(f.name == "pnpm-lock.yaml" for f in files)

        # Fire only when a dep section actually changed — script/exports/
        # description edits should not require regenerating the lockfile.
        deps_changed: list[str] = []
        for m in manifest_files:
            try:
                current_text = m.read_text()
            except OSError:
                continue
            if _dep_signature(current_text) != _dep_signature(
                _head_text(m.as_posix())
            ):
                deps_changed.append(m.as_posix())

        if deps_changed and not lockfile_staged:
            report.add(
                self.name,
                "package.json dep section changed without pnpm-lock.yaml "
                "update. Run `pnpm install` to regenerate the lockfile "
                "and stage it.",
                file=deps_changed[0],
                severity=self.severity,
            )

        return report
