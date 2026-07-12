"""e2e_tests.py — P0.A2 / §16.7 / §12 gate table (LQ-audit).

Audit finding: no command actually executes ``*.e2e.spec.ts``. Vitest
excludes them explicitly (``exclude: [..., '**/*.e2e.spec.ts']`` in every
package's vitest.config.ts — Playwright owns that suite instead),
``scripts/checks/visual_regression.py`` only runs a ``--grep @visual``-
filtered slice of the specs under a CHANGED component dir, and no
``package.json`` script nor CI workflow step runs the full Playwright
suite. The state-baseline / activation / a11y assertions inside
``*.e2e.spec.ts`` files therefore verify nothing on a normal push — this is
the OTHER half of why the share-link bug (P0.A2) shipped green.

This checker is the gate that closes that hole: at pre-push it runs the
full ``*.e2e.spec.ts`` suite (unfiltered by ``@visual``, unlike
``visual_regression.py``) and fails the push on any failing/crashed test.
"""

import json
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

PLAYWRIGHT_TIMEOUT = 900

PLAYWRIGHT_CMD = [
    "pnpm",
    "-w",
    "playwright",
    "test",
    "--config=playwright.config.ts",
    "--reporter=json",
]


class E2eTests(Checker):
    name = "e2e_tests"
    stage = "pre-push"
    default_severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        try:
            result = subprocess.run(
                PLAYWRIGHT_CMD,
                capture_output=True,
                text=True,
                cwd=cwd,
                timeout=PLAYWRIGHT_TIMEOUT,
            )
        except FileNotFoundError:
            report.add(
                self.name,
                "Playwright invocation failed: 'pnpm'/'playwright' not found "
                "— run 'pnpm install'",
                severity="error",
            )
            return report
        except subprocess.TimeoutExpired:
            report.add(
                self.name,
                f"Full e2e suite timed out after {PLAYWRIGHT_TIMEOUT}s",
                severity="error",
            )
            return report

        if result.returncode == 0:
            return report

        self._parse_failures(result.stdout, report)
        if not report.findings:
            stderr = (result.stderr or "").strip()
            report.add(
                self.name,
                f"e2e suite failed with exit code {result.returncode}"
                + (f": {stderr}" if stderr else ""),
                severity="error",
            )
        return report

    def _parse_failures(self, stdout: str, report: CheckReport) -> None:
        try:
            data = json.loads(stdout.strip())
        except (json.JSONDecodeError, ValueError):
            return

        self._walk_suites(data.get("suites", []), report)

    def _walk_suites(self, suites: list, report: CheckReport) -> None:
        for suite in suites:
            for spec in suite.get("specs", []):
                spec_file = spec.get("file", "")
                spec_title = spec.get("title", "unknown")
                for test in spec.get("tests", []):
                    title = test.get("title", spec_title)
                    for res in test.get("results", []):
                        if res.get("status") == "passed":
                            continue
                        if res.get("status") not in ("failed", "timedOut", "interrupted"):
                            continue
                        msg = f"e2e test failed: {title}"
                        err = res.get("error", {})
                        err_msg = err.get("message") if isinstance(err, dict) else None
                        if err_msg:
                            msg += f" -- {err_msg[:200]}"
                        report.add(
                            self.name,
                            msg,
                            file=spec_file,
                            severity="error",
                        )
            # Playwright JSON reporter nests suites recursively for
            # describe blocks and projects; recurse to catch those too.
            nested = suite.get("suites", [])
            if nested:
                self._walk_suites(nested, report)
