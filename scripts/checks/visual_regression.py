"""Visual regression checker for pre-push hook — LQ-231.

Detects changed components, checks for visual baselines, runs Playwright
visual regression tests, and enforces pixel-diff thresholds.

Baseline layout per bible S12.5 matrix:
packages/@liquidify/react/src/components/<name>/__screenshots__/<platform>-<viewport>.png
where (platform, viewport) in {(ios, iphone-pro), (ipados, 13), (macos, 14)}.

Thresholds (Playwright toMatchSnapshot opts):
maxDiffPixelRatio <= 0.002 AND maxDiffPixels <= 50.

Activation: until WS4 lands baselines, missing-baseline components exit 0.
Exit: regression beyond threshold blocks push, printing diff PNG path.
"""

import json
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

COMPONENT_ROOT = "packages/@liquidify/react/src/components"

BASELINE_CELLS = [
    ("ios", "iphone-pro"),
    ("ipados", "13"),
    ("macos", "14"),
]

PLAYWRIGHT_TIMEOUT = 300

PLAYWRIGHT_ARGS = [
    "--project=visual",
    "--grep", "@visual",
    "--reporter=json",
]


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

        with_baselines = [c for c in changed if self._has_baselines(c)]

        if not with_baselines:
            report.add(
                self.name,
                "No visual baselines for changed components (WS4 pending) -- skipping",
                severity="info",
            )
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
                if comp_dir.is_dir():
                    found.add(comp_dir)

        return sorted(found)

    def _has_baselines(self, comp_dir: Path) -> bool:
        screenshots = comp_dir / "__screenshots__"
        if not screenshots.is_dir():
            return False
        return any(screenshots.iterdir())

    def _build_playwright_cmd(self, cwd: Path, components: list[Path]) -> list[str]:
        cmd = ["pnpm", "-w", "playwright", "test"] + PLAYWRIGHT_ARGS
        for comp in components:
            test_file = comp / f"{comp.name}.e2e.spec.ts"
            cmd.append(str(test_file))
        return cmd

    def _run_playwright(
        self, cwd: Path, components: list[Path],
    ) -> tuple[int | None, str, str]:
        cmd = self._build_playwright_cmd(cwd, components)

        try:
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                cwd=cwd,
                timeout=PLAYWRIGHT_TIMEOUT,
            )
            return result.returncode, result.stdout, result.stderr
        except FileNotFoundError:
            return None, "", "pnpm not found -- run pnpm install"
        except subprocess.TimeoutExpired:
            return None, "", f"Playwright timed out after {PLAYWRIGHT_TIMEOUT}s"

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
