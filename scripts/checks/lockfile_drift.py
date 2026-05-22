"""LQ-217 · checker: lockfile_drift.py

Detect when a package.json *dependency map* changes without a matching
pnpm-lock.yaml update. Edits to `scripts`, `engines`, metadata fields,
etc. do NOT require a lockfile update — only edits to:

    dependencies, devDependencies, peerDependencies, optionalDependencies

are gated. Fail-closed: if the staged or HEAD version cannot be parsed
or fetched, the check still flags the manifest (preserves the original
safety property).
"""

import json
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

DEP_FIELDS = (
    "dependencies",
    "devDependencies",
    "peerDependencies",
    "optionalDependencies",
)


def _read_object(spec: str) -> dict | None:
    """Read a tracked object via `git show <spec>`; None if unavailable."""
    try:
        result = subprocess.run(
            ["git", "show", spec],
            capture_output=True, text=True, check=False,
        )
    except (FileNotFoundError, OSError):
        return None
    if result.returncode != 0:
        return None
    try:
        return json.loads(result.stdout)
    except json.JSONDecodeError:
        return None


def _dep_map(obj: dict | None) -> dict[str, dict]:
    if obj is None:
        return {}
    return {field: obj.get(field, {}) for field in DEP_FIELDS}


def manifest_touches_deps(manifest: Path) -> bool:
    """True iff staged diff of *manifest* changes any dependency map.

    Fail-closed: parse failures and unreadable trees count as dep changes.
    A manifest with no HEAD version (newly added) is compared against an
    empty baseline — so a new manifest with deps counts as a dep change.
    """
    posix = manifest.as_posix()
    staged_obj = _read_object(f":{posix}")
    if staged_obj is None:
        return True

    head_obj = _read_object(f"HEAD:{posix}")
    head_map = _dep_map(head_obj) if head_obj is not None else {f: {} for f in DEP_FIELDS}
    staged_map = _dep_map(staged_obj)
    return staged_map != head_map


class LockfileDrift(Checker):
    name = "lockfile_drift"
    stages = ["pre-commit"]
    severity = "error"

    # Indirection so tests can monkeypatch without subprocessing git.
    _dep_check = staticmethod(manifest_touches_deps)

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        files = self._changed_files
        manifest_files = [f for f in files if f.name == "package.json"]
        lockfile_staged = any(f.name == "pnpm-lock.yaml" for f in files)

        if not manifest_files or lockfile_staged:
            return report

        dep_changed = [m for m in manifest_files if self._dep_check(m)]
        if not dep_changed:
            return report

        report.add(
            self.name,
            "package.json dependency map changed without pnpm-lock.yaml update. "
            "Run `pnpm install` to regenerate the lockfile and stage it.",
            file=str(dep_changed[0]),
            severity=self.severity,
        )
        return report
