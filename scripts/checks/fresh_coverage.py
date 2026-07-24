"""fresh_coverage.py — P0.B3 / §12 gate table (LQ-audit).

Audit finding: ``unit_tests.py`` runs the suite WITHOUT ``--coverage``, and
``coverage_floor.py`` reads whatever ``coverage-summary.json`` already
happens to sit on disk — no freshness/run-ID/tree-hash check. A previous
green report can approve a changed tree.

Closes that hole: ONE authoritative coverage command, writing to a
run-specific output directory keyed by the current tree's content hash,
executed immediately before floors are read; stale run directories from
earlier trees are purged first; the floors it enforces are imported from
the same source ``coverage_floor.FLOORS`` reads (no drifted duplicate floor
table — see ADR-0002).

No package declares a ``test:coverage`` script and ``turbo.json`` has no
matching pipeline entry (a workspace-infra gap outside this checker's
footprint), so ``pnpm -w turbo run test:coverage`` fails closed with
"Missing tasks in project" for every package rather than ever producing a
summary. Instead the ONE subprocess invocation is a shell script that
chains a direct ``pnpm --filter <pkg> exec vitest run --coverage`` per
package (each pointed at its own subdirectory of the run-specific root) —
no reliance on a ``turbo.json`` task or a per-package ``package.json``
script that doesn't exist. Chained with ``;`` rather than ``&&`` so one
package's test failure doesn't starve the rest of a coverage attempt; the
per-package existence/floor checks below still catch and report the
failure precisely.
"""

import hashlib
import json
import shutil
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks.coverage_floor import FLOORS
from scripts.lib.git import repo_root
from scripts.lib.report import CheckReport

# Overridable by tests. Real default: <repo root>/coverage/runs/<tree-hash>/.
COVERAGE_RUNS_ROOT = Path("coverage/runs")

# pkg dir name (FLOORS key) -> scoped package.json name, for `pnpm --filter`.
COVERAGE_PACKAGE_NAMES: dict[str, str] = {
    "glass": "@liquidify/glass",
    "motion": "@liquidify/motion",
    "react": "@liquidify/react",
    "tokens": "@liquidify/tokens",
}


def _build_coverage_command(run_dir: Path) -> list[str]:
    """The ONE authoritative subprocess invocation (§B3): a shell script
    chaining a direct per-package ``vitest run --coverage`` — see module
    docstring for why this bypasses ``turbo run test:coverage``.
    """
    steps = [
        f"pnpm --filter {COVERAGE_PACKAGE_NAMES[pkg]} exec vitest run "
        f"--coverage --coverage.reportsDirectory={run_dir / pkg}"
        for pkg in FLOORS
    ]
    return ["sh", "-c", " ; ".join(steps)]


def current_tree_hash(root: Path | None = None) -> str:
    """Content hash of the current working tree (staged + unstaged + HEAD).

    Combines the current commit with the porcelain status and full diff so
    an uncommitted change to the tree always produces a different hash — a
    report generated before a local edit must never be mistaken for fresh.
    """
    cwd = root or repo_root()
    parts: list[str] = []
    for cmd in (
        ["git", "rev-parse", "HEAD"],
        ["git", "status", "--porcelain=v1"],
        ["git", "diff", "HEAD"],
    ):
        try:
            result = subprocess.run(
                cmd, capture_output=True, text=True, cwd=cwd, check=False,
            )
            parts.append(result.stdout)
        except FileNotFoundError:
            parts.append("")
    digest = hashlib.sha256("\n".join(parts).encode("utf-8", errors="replace"))
    return digest.hexdigest()[:16]


def _purge_stale_runs(runs_root: Path, keep: str) -> None:
    if not runs_root.exists():
        return
    for entry in runs_root.iterdir():
        if entry.is_dir() and entry.name != keep:
            shutil.rmtree(entry, ignore_errors=True)


class FreshCoverage(Checker):
    name = "fresh_coverage"
    stage = "pre-push"
    default_severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        tree_hash = current_tree_hash()
        runs_root = COVERAGE_RUNS_ROOT
        _purge_stale_runs(runs_root, keep=tree_hash)

        run_dir = runs_root / tree_hash
        run_dir.mkdir(parents=True, exist_ok=True)

        # The coverage command runs each package's `vitest` via `pnpm
        # --filter <pkg> exec`, which changes the subprocess cwd to that
        # package's own directory. A relative `--coverage.reportsDirectory`
        # would then resolve under `packages/@liquidify/<pkg>/...` instead
        # of the repo-root-relative `run_dir` this checker reads back from —
        # every package would "produce" a summary fresh_coverage can never
        # find. Resolve to an absolute path so it means the same directory
        # regardless of the subprocess's cwd.
        run_dir = run_dir.resolve()

        cmd = _build_coverage_command(run_dir)
        try:
            subprocess.run(cmd, capture_output=True, text=True)
        except FileNotFoundError:
            report.add(
                self.name,
                "Coverage run failed: 'pnpm'/'sh' not found — run 'pnpm install'",
                severity="error",
            )
            return report

        for pkg, floors in FLOORS.items():
            summary_path = run_dir / pkg / "coverage-summary.json"
            if not summary_path.exists():
                report.add(
                    self.name,
                    f"{pkg}: no fresh coverage summary at {summary_path} — "
                    "the coverage command did not produce output for this "
                    "package's current tree; a stale/missing report cannot "
                    "approve floors",
                    severity="error",
                )
                continue

            try:
                data = json.loads(summary_path.read_text())
            except (json.JSONDecodeError, OSError, ValueError):
                report.add(
                    self.name,
                    f"{pkg}: failed to parse fresh coverage JSON at {summary_path}",
                    severity="error",
                )
                continue

            total = data.get("total", {})
            line_pct = (total.get("lines") or {}).get("pct", 0)
            branch_pct = (total.get("branches") or {}).get("pct", 0)

            if line_pct < floors["lines"]:
                gap = floors["lines"] - line_pct
                report.add(
                    self.name,
                    f"{pkg}: line coverage {line_pct:.2f}% below floor "
                    f"{floors['lines']}% (gap: {gap:.2f}%)",
                    severity="error",
                )

            if branch_pct < floors["branches"]:
                gap = floors["branches"] - branch_pct
                report.add(
                    self.name,
                    f"{pkg}: branch coverage {branch_pct:.2f}% below floor "
                    f"{floors['branches']}% (gap: {gap:.2f}%)",
                    severity="error",
                )

        return report
