"""LQ-210 · checker: mutation_probe.py (ADR-0002)

Commit-msg gate: when a commit touches any test file under packages/* or
apps/*, the commit body must contain a `Mutation-Probe:` trailer line of
1..200 chars — describing the one-line implementation patch that would
flip the new assertion red.

Falsifiability gate per ADR-0002 — the probe, not the coverage number,
is the real quality signal.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.git import commit_msg
from scripts.lib.report import CheckReport

TEST_PATTERNS = (".test.tsx", ".test.ts", ".e2e.spec.ts")
SCOPED_TOP = ("packages", "apps")

TRAILER_RE = re.compile(r"^Mutation-Probe: .{1,200}$")


def _is_test_file(path: Path) -> bool:
    posix = path.as_posix()
    if not any(posix.startswith(t + "/") for t in SCOPED_TOP):
        return False
    return any(posix.endswith(suf) for suf in TEST_PATTERNS)


def _has_trailer(message: str) -> bool:
    for line in message.splitlines():
        if TRAILER_RE.match(line):
            return True
    return False


class MutationProbe(Checker):
    name = "mutation_probe"
    stages = ["commit-msg"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        test_files = [p for p in self._changed_files if _is_test_file(p)]
        if not test_files:
            return report

        msg_path = Path(".git/COMMIT_EDITMSG")
        try:
            message = commit_msg(msg_path)
        except (FileNotFoundError, OSError) as e:
            report.add(
                self.name,
                f"Failed to read commit message from {msg_path}: {e}",
                severity="error",
            )
            return report

        if not message or not _has_trailer(message):
            files_str = ", ".join(sorted(p.as_posix() for p in test_files))
            report.add(
                self.name,
                f"Test files staged ({files_str}) but no valid `Mutation-Probe:` "
                f"trailer in commit body. Required format (per ADR-0002): "
                f"`Mutation-Probe: <one-line patch that flips the new assertion red>` "
                f"(1..200 chars).",
                severity="error",
            )

        return report
