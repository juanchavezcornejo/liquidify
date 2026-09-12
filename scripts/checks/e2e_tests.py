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

# Two-layer budget per engine project:
#   PLAYWRIGHT_GLOBAL_TIMEOUT_MS — Playwright's own wall-clock cap. When hit,
#     Playwright stops the run *cleanly* and still emits its JSON report, so a
#     hung project surfaces as parseable failures rather than silence.
#   PLAYWRIGHT_TIMEOUT — the outer subprocess backstop. Strictly LARGER than
#     the global timeout so Playwright's clean stop wins in the normal case;
#     this SIGKILL only fires if Playwright itself wedges past its own cap
#     (and then yields no report). Before this budget a wedged suite could run
#     the full per-project subprocess timeout with no upper bound at the
#     Playwright layer — three of those stacked the ~39min CI run.
PLAYWRIGHT_GLOBAL_TIMEOUT_MS = 600_000  # 600s clean cap per project
PLAYWRIGHT_TIMEOUT = 900  # 900s subprocess backstop (> global cap)

PLAYWRIGHT_CMD = [
    "pnpm",
    "-w",
    "playwright",
    "test",
    "--config=playwright.config.ts",
    "--reporter=json",
    # Keep real input and animation tests reliable under concurrent rendering.
    # Default CPU-derived parallelism overcommits Firefox on developer hosts.
    "--workers=2",
    f"--global-timeout={PLAYWRIGHT_GLOBAL_TIMEOUT_MS}",
]

# One engine at a time: a single fullyParallel invocation races
# Chromium/WebKit/Firefox against each other on one machine, and
# timing-sensitive assertions (WAAPI polls, drag-dismiss transitions,
# screenshot renders) fail nondeterministically under that contention
# while passing reliably in isolation. Serializing preserves the gate's
# semantics (same tests, same pass criteria) and removes the races.
PROJECTS = ("visual", "visual-webkit", "visual-firefox")

# Only chromium's `toHaveScreenshot` baselines gate (they are the committed,
# CI-Linux-matching regression set — same engine visual_regression.py enforces
# via GATE_PROJECTS). WebKit/Firefox render glass differently by design and
# their per-component visual baselines "still need human pixel-review before
# they could gate" (playwright.config.ts) — several are macOS-rendered or
# uncommitted, so running their screenshot assertions in CI Linux fails every
# component. Run the non-chromium projects with `--ignore-snapshots`: their
# behavioral assertions (activation / keyboard / a11y / geometry — the point
# of the cross-engine matrix) still execute; only the screenshot expectations
# are skipped. Chromium keeps its screenshots. Keep in sync with the
# GATE_PROJECTS rationale in visual_regression.py.
SNAPSHOT_GATING_PROJECTS = ("visual",)

# Each Playwright project binds to one browser engine (via its `devices`
# preset). The preflight below maps project -> engine so a missing binary
# fails fast with one actionable line instead of a per-test launch storm
# (485 "Executable doesn't exist" errors surfaced ~39min into CI once the
# gate began running all three engines but the install list still named
# only chromium). Keep in sync with playwright.config.ts.
PROJECT_ENGINE = {
    "visual": "chromium",
    "visual-webkit": "webkit",
    "visual-firefox": "firefox",
}

# Node one-liner: for each engine print whether its resolved executable
# exists on disk. Best-effort — if this probe cannot run (node missing,
# playwright unresolved), the gate falls back to launching normally rather
# than blocking on an inconclusive preflight.
_PROBE = (
    "const p=require('@playwright/test'),fs=require('fs'),o={};"
    "for(const e of['chromium','firefox','webkit']){"
    "try{o[e]=fs.existsSync(p[e].executablePath())}catch(_){o[e]=false}}"
    "process.stdout.write(JSON.stringify(o))"
)


class E2eTests(Checker):
    name = "e2e_tests"
    stage = "pre-push"
    default_severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        engines = self._installed_engines(cwd)

        for project in PROJECTS:
            engine = PROJECT_ENGINE.get(project)
            # Only skip when the probe conclusively reports the binary absent
            # (engines is not None and the engine is False). An inconclusive
            # probe (engines is None) falls through and launches normally.
            if engines is not None and engine and not engines.get(engine, True):
                report.add(
                    self.name,
                    f"e2e engine '{project}' ({engine}) browser binary missing "
                    f"— run 'pnpm -w exec playwright install {engine}'",
                    severity="error",
                )
                continue

            cmd = [*PLAYWRIGHT_CMD, "--project", project]
            # Non-gating engines run behavioral assertions only — skip their
            # screenshot expectations (no CI-valid baseline; see above).
            if project not in SNAPSHOT_GATING_PROJECTS:
                cmd.append("--ignore-snapshots")

            try:
                result = subprocess.run(
                    cmd,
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
                    f"e2e suite ({project}) timed out after {PLAYWRIGHT_TIMEOUT}s",
                    severity="error",
                )
                continue

            if result.returncode == 0:
                continue

            before = len(report.findings)
            self._parse_failures(result.stdout, report)
            if len(report.findings) == before:
                stderr = (result.stderr or "").strip()
                report.add(
                    self.name,
                    f"e2e suite ({project}) failed with exit code {result.returncode}"
                    + (f": {stderr}" if stderr else ""),
                    severity="error",
                )
        return report

    def _installed_engines(self, cwd: Path) -> dict | None:
        """Map engine name -> bool (binary present). None if inconclusive."""
        try:
            result = subprocess.run(
                ["node", "-e", _PROBE],
                capture_output=True,
                text=True,
                cwd=cwd,
                timeout=30,
            )
        except (FileNotFoundError, subprocess.TimeoutExpired, OSError):
            return None
        if result.returncode != 0:
            return None
        try:
            data = json.loads(result.stdout.strip())
        except (json.JSONDecodeError, ValueError):
            return None
        return data if isinstance(data, dict) else None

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
