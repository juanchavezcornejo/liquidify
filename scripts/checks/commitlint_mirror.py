"""LQ-70B · B14 · checker: commitlint_mirror.py

Keep the commitlint config in lockstep with the authoritative Python commit gate.

Commit subjects are enforced by scripts/checks/conventional_commit.py (the
commit-msg gate, run by the local hook and the CI ``commit-lint`` job).
``commitlint.config.mjs`` is the ecosystem-standard expression of the SAME
convention for contributors/tools that run commitlint. Two sources of truth
drift silently — this gate fails the moment they disagree on the allowed type
set, the subject-length ceiling, or the feat/fix/refactor backlink set, so the
mirror stays honest rather than rotting into a second, contradictory linter.

No-ops if ``commitlint.config.mjs`` is absent. Severity ``error``. Stage:
pre-commit.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks.conventional_commit import (
    ALLOWED_TYPES,
    MAX_HEADER_LENGTH,
    MAX_SUBJECT_LENGTH,
    NEEDS_LQ,
)
from scripts.lib.report import Report

CONFIG = "commitlint.config.mjs"


def _quoted(s: str) -> set[str]:
    return set(re.findall(r'"([^"]+)"', s))


class CommitlintMirror(Checker):
    name = "commitlint_mirror"
    stage = "pre-commit"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        path = Path.cwd() / CONFIG
        if not path.is_file():
            return []
        text = path.read_text(encoding="utf-8", errors="ignore")
        reports: list[Report] = []

        m = re.search(r"const ALLOWED_TYPES = \[(.*?)\]", text, re.DOTALL)
        cfg_types = _quoted(m.group(1)) if m else set()
        if cfg_types != set(ALLOWED_TYPES):
            reports.append(self._drift(
                f"allowed-type set: commitlint {sorted(cfg_types)} != "
                f"conventional_commit {sorted(ALLOWED_TYPES)}"))

        for field, limit in (("header", MAX_HEADER_LENGTH), ("summary", MAX_SUBJECT_LENGTH)):
            pattern = rf'"{field}-max-length":\s*\[\s*2\s*,\s*"always"\s*,\s*(\d+)\s*\]'
            m = re.search(pattern, text)
            cfg_max = int(m.group(1)) if m else None
            if cfg_max != limit:
                reports.append(self._drift(
                    f"{field}-length ceiling: commitlint {cfg_max} != conventional_commit {limit}"))

        m = re.search(r"const NEEDS_LQ = new Set\(\[(.*?)\]\)", text, re.DOTALL)
        cfg_needs = _quoted(m.group(1)) if m else set()
        if cfg_needs != set(NEEDS_LQ):
            reports.append(self._drift(
                f"LQ-backlink type set: commitlint {sorted(cfg_needs)} != "
                f"conventional_commit {sorted(NEEDS_LQ)}"))

        return reports

    def _drift(self, detail: str) -> Report:
        return Report(
            checker=self.name, severity="error",
            message=f"{CONFIG} is out of sync with conventional_commit.py — {detail}",
            file=Path(CONFIG),
            fix="Update commitlint.config.mjs to mirror scripts/checks/conventional_commit.py "
                "(ALLOWED_TYPES, MAX_SUBJECT_LENGTH, MAX_HEADER_LENGTH, NEEDS_LQ)",
        )
