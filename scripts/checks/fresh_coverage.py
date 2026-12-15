"""Run Vitest once per selected package and check both results and coverage.

In CI this replaces the separate unit_tests and coverage_floor executions.
Local hooks retain their standalone checks. Clear the current tree's output
as well as older trees so a retry cannot read a previous attempt's reports.
"""

import hashlib
import json
import shlex
import shutil
import subprocess
import sys
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks.coverage_floor import FLOORS
from scripts.checks.unit_tests import UnitTests
from scripts.ci.select_packages import selected_packages
from scripts.lib.git import repo_root
from scripts.lib.report import CheckReport

# Overridable by tests. Real default: <repo root>/coverage/runs/<tree-hash>/.
COVERAGE_RUNS_ROOT = Path("coverage/runs")

# pkg dir name (FLOORS key) -> scoped package.json name, for `pnpm --filter`.
COVERAGE_PACKAGE_NAMES = {name: f"@liquidify/{name}" for name in FLOORS}


def _build_coverage_command(run_dir: Path, packages: list[str]) -> list[str]:
    # Keep running after a failure without losing any non-zero exit.
    steps = ["status=0"]
    for pkg in packages:
        command = shlex.join([
            "pnpm", "--filter", COVERAGE_PACKAGE_NAMES[pkg], "exec", "vitest", "run",
            "--coverage", f"--coverage.reportsDirectory={run_dir / pkg}",
            "--reporter=json", f"--outputFile={run_dir / (pkg + '.json')}",
        ])
        steps.append(f"{command} || status=1")
    return ["sh", "-c", "; ".join([*steps, 'exit "$status"'])]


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
        if run_dir.exists():
            shutil.rmtree(run_dir)
        run_dir.mkdir(parents=True)

        # The coverage command runs each package's `vitest` via `pnpm
        # --filter <pkg> exec`, which changes the subprocess cwd to that
        # package's own directory. A relative `--coverage.reportsDirectory`
        # would then resolve under `packages/@liquidify/<pkg>/...` instead
        # of the repo-root-relative `run_dir` this checker reads back from —
        # every package would "produce" a summary fresh_coverage can never
        # find. Resolve to an absolute path so it means the same directory
        # regardless of the subprocess's cwd.
        run_dir = run_dir.resolve()

        selected = selected_packages()
        packages = [pkg for pkg in FLOORS if pkg in selected]
        print(f"Vitest + coverage ({tree_hash}): {', '.join(packages)}", file=sys.stderr)
        cmd = _build_coverage_command(run_dir, packages)
        try:
            proc = subprocess.run(cmd, capture_output=True, text=True)
        except FileNotFoundError:
            report.add(
                self.name,
                "Coverage run failed: 'pnpm'/'sh' not found — run 'pnpm install'",
                severity="error",
            )
            return report

        if proc.returncode:
            report.add(
                self.name,
                f"Vitest exited with status {proc.returncode}:\n{(proc.stdout + proc.stderr)[-4000:]}",
                severity="error",
            )
        unit_tests = UnitTests(stage=self._stage)
        for pkg in packages:
            floors = FLOORS[pkg]
            try:
                results = json.loads((run_dir / f"{pkg}.json").read_text())
                if (
                    not results.get("testResults")
                    or results.get("numTotalTests", 0) < 1
                    or results.get("success") is not True
                ):
                    report.add(self.name, f"{pkg}: missing or unsuccessful Vitest results", severity="error")
                unit_tests.process_results(results, report)
            except (OSError, ValueError, AttributeError, TypeError) as exc:
                report.add(self.name, f"{pkg}: invalid fresh Vitest results: {exc}", severity="error")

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

            if any(type(pct) not in (int, float) or not 0 <= pct <= 100 for pct in (line_pct, branch_pct)):
                report.add(self.name, f"{pkg}: invalid coverage percentages", severity="error")
                continue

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
