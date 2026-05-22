"""LQ-223 · checker: spec_lock.py

For every staged packages/*/src/components/*/spec.md, recompute the
SHA-256 hash of its byte stream and compare against the sibling
spec.lock (hex digest, no trailing newline).

  - mismatch  → reject with re-sign guidance
  - missing spec.lock → treat as draft (no failure)

Re-sign via `pnpm run spec:lock <component>` (see scripts/spec_lock.py).
"""

import hashlib
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

SPEC_NAME = "spec.md"
LOCK_NAME = "spec.lock"


def sha256_hex(path: Path) -> str:
    h = hashlib.sha256()
    h.update(path.read_bytes())
    return h.hexdigest()


def _is_component_spec(path: Path) -> bool:
    if path.name != SPEC_NAME:
        return False
    parts = path.as_posix().split("/")
    return (
        len(parts) >= 6
        and parts[0] == "packages"
        and parts[2] == "src"
        and parts[3] == "components"
    )


class SpecLock(Checker):
    name = "spec_lock"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            if not _is_component_spec(path):
                continue
            if not path.exists():
                continue

            lock_path = path.with_name(LOCK_NAME)
            if not lock_path.exists():
                continue

            got = sha256_hex(path)
            want = lock_path.read_text().strip()

            if got != want:
                component = path.parent.name
                report.add(
                    self.name,
                    f"{path.as_posix()}: hash mismatch "
                    f"(have {got[:8]}, locked {want[:8]}). "
                    f"Re-run `pnpm run spec:lock {component}` to re-sign.",
                    file=path.as_posix(),
                    severity="error",
                )

        return report
