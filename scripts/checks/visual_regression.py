"""Visual regression checker for pre-push hook — LQ-231.

Detects changed components, checks for visual baselines, runs the Playwright
`@visual`-tagged screenshot specs, and enforces pixel-diff thresholds.

Baseline layout (playwright.config `snapshotPathTemplate`):
tests/__screenshots__/<spec-path>/<arg>.png
e.g. tests/__screenshots__/packages/@liquidify/react/src/components/button/\
button.e2e.spec.ts/button-default-sm.png. This is the layout that actually
ships; the earlier per-component `__screenshots__/<platform>-<viewport>.png`
S12.5 sketch never materialised. The two were reconciled onto the live template
when the gate was revived (visual-fidelity lifecycle plan, step 2).

Selection: the `visual` Playwright project (playwright.config) runs every
`*.e2e.spec.ts` under a changed component dir, filtered to `--grep @visual` so
only the `toHaveScreenshot` baselines run — the activation/a11y/WAAPI tests are
left to the full `pnpm e2e` pass.

Thresholds (Playwright toMatchSnapshot opts):
maxDiffPixelRatio <= 0.002 AND maxDiffPixels <= 50.

Activation: hard — a changed component with no committed visual baseline is an
error. A new component lands its reviewed baseline as part of the change
(TDD-style visual acceptance); generate with
`playwright test --project=visual <comp> --update-snapshots`.

Scope note: this gate is component-centric (it triggers on changed dirs under
COMPONENT_ROOT). A glass-engine-only change (packages/@liquidify/glass/**) is
covered by the Tier-1 vitest goldens and the Tier-2 per-axis engine specs, not
by this component sweep.

Cross-browser matrix (LQ-70B · B5): the selected projects are parametrized off
``GATE_PROJECTS`` rather than hardcoded, so the gate is structurally ready to run
a changed component on several engines. Today it enforces only the chromium
``visual`` project. ``visual-firefox`` / ``visual-webkit`` are DEFINED in
playwright.config.ts but deliberately held out of ``GATE_PROJECTS``: Safari and
Firefox render Liquid Glass differently BY DESIGN (no SVG-filter-in-backdrop), so
their per-component baselines are legitimate visual diffs a human must
pixel-review before they can gate, and the CI verify job installs only the
chromium binary. LQ-70B grandfather: cross-browser component baselines deferred
to human review (assessment L10). Flipping a browser into the matrix means, in
one intentional change: commit reviewed per-engine baselines, install the binary
in ci.yml's `playwright install`, then add the project name here.

Exit: regression beyond threshold blocks push, printing diff PNG path.
"""

import json
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

COMPONENT_ROOT = "packages/@liquidify/react/src/components"

# Baselines live under this root, keyed by spec path (snapshotPathTemplate).
SCREENSHOT_ROOT = "tests/__screenshots__"

# Timeout scales with the number of changed components: a single-component
# PR keeps a tight cap; a large audit branch (36 changed components observed
# on LQ-audit-phase-5) legitimately needs room and was dying on the old flat
# 300s. Two layers, mirroring e2e_tests.py: Playwright's own --global-timeout
# stops a run cleanly and still emits its JSON report, just under the outer
# subprocess SIGKILL backstop (which yields no report).
TIMEOUT_BASE_S = 180
TIMEOUT_PER_COMPONENT_S = 40
TIMEOUT_CEILING_S = 1800
GLOBAL_TIMEOUT_MARGIN_S = 30


def _subprocess_timeout(n_components: int) -> int:
    """Outer subprocess backstop (seconds), scaled by changed-component count."""
    return min(
        TIMEOUT_BASE_S + TIMEOUT_PER_COMPONENT_S * n_components,
        TIMEOUT_CEILING_S,
    )


def _global_timeout_ms(n_components: int) -> int:
    """Playwright's own wall-clock cap (ms), a margin under the subprocess cap."""
    return max(
        TIMEOUT_BASE_S,
        _subprocess_timeout(n_components) - GLOBAL_TIMEOUT_MARGIN_S,
    ) * 1000

# Projects the gate actively enforces. The matrix is config-ready (see module
# docstring); only chromium `visual` gates today. Adding a browser here without a
# committed reviewed baseline AND the binary in CI would red the gate — flip it
# intentionally, never as a drive-by.
GATE_PROJECTS: tuple[str, ...] = ("visual",)

# Only the @visual-tagged toHaveScreenshot blocks run under the gate; the
# activation / a11y / WAAPI specs are left to the full `pnpm e2e` pass.
GREP_TAG = "@visual"


def _playwright_args(projects: tuple[str, ...] = GATE_PROJECTS) -> list[str]:
    """Render the Playwright CLI args for the active gate ``projects``.

    One ``--project=<p>`` per entry (Playwright accepts repeats), then the shared
    ``--grep @visual --reporter=json``. For the default single-project tuple this
    is byte-identical to the historical hardcoded args, so the chromium gate's
    command is unchanged; passing a multi-project tuple is what makes the matrix
    reachable without touching the call sites.
    """
    args: list[str] = []
    for project in projects:
        args.append(f"--project={project}")
    args += ["--grep", GREP_TAG, "--reporter=json"]
    return args


# The rendered args for the default gate projects (back-compat module constant).
PLAYWRIGHT_ARGS = _playwright_args()


class VisualRegression(Checker):
    name = "visual_regression"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        changed = self._find_changed_components(cwd)
        if not changed:
            return report

        # Hard gate: a changed component must carry a committed visual baseline.
        # Missing baselines are an error, not a skip — generate them with
        # `playwright test --project=visual <comp> --update-snapshots` and review
        # the PNGs before push.
        with_baselines = [c for c in changed if self._has_baselines(c)]
        for comp in changed:
            if comp not in with_baselines:
                report.add(
                    self.name,
                    f"No visual baseline for changed component '{comp.name}' -- add one "
                    "(playwright --update-snapshots) and commit it before push",
                    file=str(comp),
                    severity="error",
                )

        if not with_baselines:
            return report

        exit_code, stdout, stderr = self._run_playwright(cwd, with_baselines)

        if exit_code is None:
            report.add(
                self.name,
                f"Playwright invocation failed: {stderr}",
                severity="error",
            )
            return report

        if exit_code == 0:
            return report

        self._parse_failures(stdout, report, cwd)
        return report

    def _find_changed_components(self, cwd: Path) -> list[Path]:
        root = (cwd / COMPONENT_ROOT).resolve()
        found: set[Path] = set()

        for f in self._changed_files:
            resolved = (cwd / f).resolve()
            try:
                rel = resolved.relative_to(root)
            except ValueError:
                continue
            parts = rel.parts
            if parts:
                comp_dir = root / parts[0]
                # A spec-only folder (parked component: spec.md, no .tsx
                # implementation) has nothing for the visual project to run and
                # cannot carry a baseline — docs-only changes there don't gate.
                if comp_dir.is_dir() and any(comp_dir.glob("*.tsx")):
                    found.add(comp_dir)

        return sorted(found)

    def _has_baselines(self, comp_dir: Path) -> bool:
        # Baselines are keyed by spec path under tests/__screenshots__, not
        # co-located with the component. A component has a baseline if any PNG
        # under that root sits inside this component's slice of the tree.
        root = Path.cwd() / SCREENSHOT_ROOT
        if not root.is_dir():
            return False
        needle = f"/components/{comp_dir.name}/"
        return any(needle in str(p) for p in root.rglob("*.png"))

    def _build_playwright_cmd(self, components: list[Path]) -> list[str]:
        cmd = ["pnpm", "-w", "playwright", "test"] + _playwright_args()
        # Pass the component directory as a path filter so *every* e2e spec in
        # it is eligible (a component may keep its composite, refraction, and
        # contract specs in separate files); `--grep @visual` then narrows to
        # the screenshot baselines.
        for comp in components:
            cmd.append(str(comp))
        # Playwright-layer wall-clock cap (clean stop + report), scaled by the
        # number of changed components. Appended after the path filters so the
        # static _playwright_args() contract stays byte-identical.
        cmd.append(f"--global-timeout={_global_timeout_ms(len(components))}")
        return cmd

    def _run_playwright(
        self, cwd: Path, components: list[Path],
    ) -> tuple[int | None, str, str]:
        cmd = self._build_playwright_cmd(components)
        timeout_s = _subprocess_timeout(len(components))

        try:
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                cwd=cwd,
                timeout=timeout_s,
            )
            return result.returncode, result.stdout, result.stderr
        except FileNotFoundError:
            return None, "", "pnpm not found -- run pnpm install"
        except subprocess.TimeoutExpired:
            return None, "", f"Playwright timed out after {timeout_s}s"

    def _parse_failures(
        self, stdout: str, report: CheckReport, cwd: Path,
    ) -> None:
        try:
            data = json.loads(stdout.strip())
        except json.JSONDecodeError:
            report.add(
                self.name,
                "Failed to parse Playwright JSON output",
                severity="error",
            )
            return

        suites = data.get("suites", [])
        for suite in suites:
            for spec in suite.get("specs", []):
                spec_file = spec.get("file", "")
                for test in spec.get("tests", []):
                    for result in test.get("results", []):
                        if result.get("status") == "passed":
                            continue
                        test_title = test.get("title", "unknown")
                        errors = self._extract_errors(result)
                        diff_paths = self._extract_diff_attachments(result)

                        msg = f"Visual regression failed: {test_title}"
                        if errors:
                            msg += f" -- {errors[0][:200]}"

                        for diff_path in diff_paths:
                            msg += f"\n  Diff PNG: {diff_path}"

                        report.add(
                            self.name,
                            msg,
                            file=spec_file,
                            severity="error",
                        )

    def _extract_errors(self, result: dict) -> list[str]:
        errors: list[str] = []
        for err in result.get("errors", []):
            if isinstance(err, dict):
                msg = err.get("message", "")
                snippet = err.get("snippet", "")
                if msg:
                    errors.append(msg)
                elif snippet:
                    errors.append(snippet)
            elif isinstance(err, str):
                errors.append(err)
        return errors

    def _extract_diff_attachments(self, result: dict) -> list[str]:
        paths: list[str] = []
        for att in result.get("attachments", []):
            if att.get("name") == "diff":
                path = att.get("path", "")
                if path:
                    paths.append(path)
        return paths
