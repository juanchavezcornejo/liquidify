"""spec_tracked.py — a committed component's spec must be git-tracked (A4 / F-7).

``component_files`` validates the 5-file component structure against the
**working tree** (``comp_dir.iterdir()``), so a component whose ``spec.md`` /
``spec.lock`` are present-but-never-``git add``ed passes green — yet on a fresh
clone the spec is gone and the component is unreproducible (this happened to
Toggle). ``git ls-files`` lists the index, which includes staged-not-yet-
committed files, so it cleanly separates "part of this commit / already
committed" from "untracked working-tree-only."

Rule: for any component whose ``<name>.tsx`` is tracked, its ``spec.md`` and
``spec.lock`` MUST also be tracked. A component still in the draft cadence
(spec authored, scaffold not yet run — no ``<name>.tsx`` tracked) is skipped,
mirroring ``component_files``' draft allowance.
"""

import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

COMPONENT_ROOTS = [
    "packages/@liquidify/react/src/components",
]

# Spec artefacts that must travel with a committed component implementation.
REQUIRED_TRACKED = ("spec.md", "spec.lock")


def _tracked_files() -> set[str]:
    """Repo-relative posix paths in the git index (tracked + staged)."""
    try:
        result = subprocess.run(
            ["git", "ls-files"], capture_output=True, text=True, check=True,
        )
    except (OSError, subprocess.CalledProcessError):
        return set()
    return {line for line in result.stdout.splitlines() if line}


class SpecTracked(Checker):
    name = "spec_tracked"
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()
        tracked = _tracked_files()

        for root_rel in COMPONENT_ROOTS:
            root = cwd / root_rel
            if not root.is_dir():
                continue

            for comp_dir in sorted(p for p in root.iterdir() if p.is_dir()):
                name = comp_dir.name
                tsx_rel = f"{root_rel}/{name}/{name}.tsx"
                # Only a component whose implementation is being committed has a
                # spec-tracking obligation; a spec-only draft dir is exempt.
                if tsx_rel not in tracked:
                    continue

                for fname in REQUIRED_TRACKED:
                    rel = f"{root_rel}/{name}/{fname}"
                    if rel not in tracked:
                        reports.append(Report(
                            checker=self.name,
                            severity="error",
                            message=(
                                f"Component '{name}' ships {name}.tsx but its "
                                f"{fname} is not git-tracked — it would be missing "
                                f"on a fresh clone (component_files only inspects "
                                f"the working tree)."
                            ),
                            file=Path(rel),
                            fix=f"git add {rel}",
                        ))

        return reports
