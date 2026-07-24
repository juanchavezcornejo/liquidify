"""Unit tests for scripts/checks/visual_regression.py — LQ-231."""

import json
from pathlib import Path

import pytest

from scripts.checks.visual_regression import (
    COMPONENT_ROOT,
    GATE_PROJECTS,
    GREP_TAG,
    PLAYWRIGHT_ARGS,
    SCREENSHOT_ROOT,
    TIMEOUT_CEILING_S,
    VisualRegression,
    _global_timeout_ms,
    _playwright_args,
    _subprocess_timeout,
)
from scripts.lib.report import CheckReport


def _make_component(comp_root, name, *, screenshots=False, files=None):
    comp_dir = comp_root / name
    comp_dir.mkdir(parents=True, exist_ok=True)
    if files:
        for f in files:
            (comp_dir / f).write_text("")
    if screenshots:
        # Baselines live under tests/__screenshots__, keyed by spec path
        # (playwright.config snapshotPathTemplate) — not co-located with the
        # component. comp_root.parents[4] is the repo root in the tmp tree.
        repo_root = comp_root.parents[4]
        baseline_dir = repo_root / SCREENSHOT_ROOT / COMPONENT_ROOT / name / f"{name}.e2e.spec.ts"
        baseline_dir.mkdir(parents=True, exist_ok=True)
        (baseline_dir / f"{name}-default-md.png").write_text("FAKE")
    return comp_dir


class TestConstants:
    def test_component_root_is_correct_path(self):
        assert COMPONENT_ROOT == "packages/@liquidify/react/src/components"

    def test_screenshot_root_matches_playwright_template(self):
        # Must match the snapshotPathTemplate root in playwright.config.ts.
        assert SCREENSHOT_ROOT == "tests/__screenshots__"


class TestStages:
    def test_pre_push_only(self):
        assert "pre-push" in VisualRegression.stages
        assert "pre-commit" not in VisualRegression.stages
        assert "commit-msg" not in VisualRegression.stages


class TestNoChanges:
    def test_no_changed_files_returns_passing_report(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        checker = VisualRegression(changed_files=[], stage="pre-push")
        report = checker.run()
        assert report.passed

    def test_changed_files_not_under_component_root(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        checker = VisualRegression(
            changed_files=[Path("README.md"), Path("package.json")],
            stage="pre-push",
        )
        report = checker.run()
        assert report.passed


class TestChangedComponentsNoBaselines:
    def test_changed_component_without_baselines_errors(self, monkeypatch, tmp_path):
        # Hard gate: a changed component with no committed baseline must fail.
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "Button", files=["spec.md", "Button.tsx"])
        monkeypatch.chdir(tmp_path)

        changed = [
            Path("packages/@liquidify/react/src/components/Button/Button.tsx"),
        ]
        checker = VisualRegression(changed_files=changed, stage="pre-push")
        report = checker.run()
        assert not report.passed
        assert any("Button" in f.message for f in report.findings)

    def test_multiple_changed_components_no_baselines_all_error(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "Button", files=["Button.tsx"])
        _make_component(comp_root, "Toggle", files=["Toggle.tsx"])
        monkeypatch.chdir(tmp_path)

        changed = [
            Path("packages/@liquidify/react/src/components/Button/Button.tsx"),
            Path("packages/@liquidify/react/src/components/Toggle/Toggle.tsx"),
        ]
        checker = VisualRegression(changed_files=changed, stage="pre-push")
        report = checker.run()
        assert not report.passed
        # One missing-baseline error per changed component.
        assert len(report.findings) == 2


class TestChangedComponentsWithBaselines:
    def test_has_baselines_detects_screenshots_dir(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "Button", screenshots=True, files=["Button.tsx"])
        monkeypatch.chdir(tmp_path)

        checker = VisualRegression(changed_files=[], stage="pre-push")
        assert checker._has_baselines(comp_root / "Button")

    def test_no_baselines_when_dir_missing(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "Empty", files=["Empty.tsx"])
        monkeypatch.chdir(tmp_path)

        checker = VisualRegression(changed_files=[], stage="pre-push")
        assert not checker._has_baselines(comp_root / "Empty")

    def test_no_baselines_when_root_has_no_png_for_component(self, monkeypatch, tmp_path):
        # The screenshot root exists (another component has baselines) but the
        # target component has no PNG of its own — must read as no-baseline.
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "Button", screenshots=True, files=["Button.tsx"])
        _make_component(comp_root, "Lonely", files=["Lonely.tsx"])
        monkeypatch.chdir(tmp_path)

        checker = VisualRegression(changed_files=[], stage="pre-push")
        assert not checker._has_baselines(comp_root / "Lonely")


class TestFindChangedComponents:
    def test_finds_component_from_changed_file(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "Button", files=["Button.tsx"])
        monkeypatch.chdir(tmp_path)

        changed = [
            Path("packages/@liquidify/react/src/components/Button/Button.tsx"),
        ]
        checker = VisualRegression(changed_files=changed, stage="pre-push")
        found = checker._find_changed_components(Path(tmp_path))
        assert len(found) == 1
        assert found[0] == comp_root / "Button"

    def test_deduplicates_multiple_files_same_component(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "Button", files=["Button.tsx", "Button.test.tsx"])
        monkeypatch.chdir(tmp_path)

        changed = [
            Path("packages/@liquidify/react/src/components/Button/Button.tsx"),
            Path("packages/@liquidify/react/src/components/Button/Button.test.tsx"),
        ]
        checker = VisualRegression(changed_files=changed, stage="pre-push")
        found = checker._find_changed_components(Path(tmp_path))
        assert len(found) == 1

    def test_ignores_deleted_components(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        comp_root.mkdir(parents=True)
        monkeypatch.chdir(tmp_path)

        changed = [
            Path("packages/@liquidify/react/src/components/Deleted/Deleted.tsx"),
        ]
        checker = VisualRegression(changed_files=changed, stage="pre-push")
        found = checker._find_changed_components(Path(tmp_path))
        assert len(found) == 0


class TestPlaywrightInvocation:
    def test_builds_correct_command(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "Button", files=["Button.e2e.spec.ts"])
        monkeypatch.chdir(tmp_path)

        checker = VisualRegression(changed_files=[], stage="pre-push")
        components = [comp_root / "Button"]
        cmd = checker._build_playwright_cmd(components)
        assert cmd[0] == "pnpm"
        assert cmd[1] == "-w"
        assert cmd[2] == "playwright"
        assert cmd[3] == "test"
        assert cmd[4] == "--project=visual"
        assert cmd[5] == "--grep"
        assert cmd[6] == "@visual"
        assert cmd[7] == "--reporter=json"
        # The component dir is passed as a path filter so all its e2e specs are
        # eligible; --grep @visual narrows to the screenshot baselines.
        assert str(comp_root / "Button") in cmd
        # A Playwright-layer wall-clock cap is appended (scaled by component
        # count) so a hung run stops cleanly with a report.
        assert any(a.startswith("--global-timeout=") for a in cmd)

    def test_multiple_components_all_in_cmd(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "Button", files=["Button.e2e.spec.ts"])
        _make_component(comp_root, "Toggle", files=["Toggle.e2e.spec.ts"])
        monkeypatch.chdir(tmp_path)

        checker = VisualRegression(changed_files=[], stage="pre-push")
        components = [comp_root / "Button", comp_root / "Toggle"]
        cmd = checker._build_playwright_cmd(components)
        assert str(comp_root / "Button") in cmd
        assert str(comp_root / "Toggle") in cmd


class TestTimeoutScaling:
    # The old flat 300s cap killed the gate on a large audit branch (36 changed
    # components). The budget now scales with component count and is bounded by
    # a ceiling; a Playwright global-timeout stops a hung run cleanly under the
    # subprocess SIGKILL backstop.
    def test_timeout_grows_with_component_count(self):
        assert _subprocess_timeout(1) < _subprocess_timeout(36)

    def test_timeout_is_bounded_by_ceiling(self):
        assert _subprocess_timeout(10_000) == TIMEOUT_CEILING_S

    def test_large_branch_gets_more_than_old_flat_cap(self):
        # 36 components must budget well beyond the old flat 300s.
        assert _subprocess_timeout(36) > 300

    def test_global_timeout_is_under_subprocess_cap(self):
        # Playwright's clean stop (with report) must win over the report-less
        # SIGKILL backstop, so its cap sits strictly below the subprocess cap.
        for n in (1, 36, 10_000):
            assert _global_timeout_ms(n) < _subprocess_timeout(n) * 1000


class TestMatrixParametrization:
    """LQ-70B · B5 — the project set is parametrized off GATE_PROJECTS, but the
    gate stays chromium-only and the default command is byte-identical."""

    def test_gate_is_chromium_only(self):
        # firefox/webkit are config-ready in playwright.config.ts but held out of
        # the gate pending human pixel-review (assessment L10). If this ever
        # widens, it must be a deliberate change with committed baselines + the
        # CI binary install — not a drive-by.
        assert GATE_PROJECTS == ("visual",)
        assert "visual-firefox" not in GATE_PROJECTS
        assert "visual-webkit" not in GATE_PROJECTS

    def test_default_args_are_byte_identical(self):
        # The historical hardcoded contract — derived now, but unchanged.
        assert PLAYWRIGHT_ARGS == _playwright_args() == [
            "--project=visual",
            "--grep", "@visual",
            "--reporter=json",
        ]
        assert GREP_TAG == "@visual"

    def test_multi_project_emits_one_flag_each(self):
        # Proves the parametrization is real: a multi-project tuple renders one
        # --project= per engine, then the shared grep/reporter tail.
        args = _playwright_args(("visual", "visual-firefox"))
        assert args == [
            "--project=visual",
            "--project=visual-firefox",
            "--grep", "@visual",
            "--reporter=json",
        ]


class TestJsonParsing:
    def _make_pw_json(self, suites):
        return json.dumps({"suites": suites})

    def test_no_suites(self):
        report = CheckReport(stage="pre-push")
        checker = VisualRegression(changed_files=[], stage="pre-push")
        checker._parse_failures("{}", report, Path.cwd())
        assert report.passed

    def test_all_passed(self):
        report = CheckReport(stage="pre-push")
        checker = VisualRegression(changed_files=[], stage="pre-push")
        data = self._make_pw_json([{
            "specs": [{
                "file": "Button.e2e.spec.ts",
                "tests": [{
                    "title": "renders default",
                    "results": [{"status": "passed"}],
                }],
            }],
        }])
        checker._parse_failures(data, report, Path.cwd())
        assert report.passed

    def test_failed_test_with_diff_attachment(self):
        report = CheckReport(stage="pre-push")
        checker = VisualRegression(changed_files=[], stage="pre-push")
        data = self._make_pw_json([{
            "specs": [{
                "file": "Button.e2e.spec.ts",
                "tests": [{
                    "title": "renders default @visual",
                    "results": [{
                        "status": "failed",
                        "errors": [{"message": "Screenshot comparison failed"}],
                        "attachments": [
                            {"name": "diff", "path": "/tmp/test-results/Button/diff.png", "contentType": "image/png"},
                        ],
                    }],
                }],
            }],
        }])
        checker._parse_failures(data, report, Path.cwd())
        assert not report.passed
        assert any("diff.png" in f.message for f in report.findings)

    def test_multiple_failures(self):
        report = CheckReport(stage="pre-push")
        checker = VisualRegression(changed_files=[], stage="pre-push")
        data = self._make_pw_json([{
            "specs": [{
                "file": "Button.e2e.spec.ts",
                "tests": [
                    {
                        "title": "renders default @visual",
                        "results": [{"status": "failed", "errors": [], "attachments": []}],
                    },
                    {
                        "title": "renders disabled @visual",
                        "results": [{"status": "failed", "errors": [], "attachments": []}],
                    },
                ],
            }],
        }])
        checker._parse_failures(data, report, Path.cwd())
        assert not report.passed
        assert len(report.findings) == 2

    def test_mixed_pass_fail(self):
        report = CheckReport(stage="pre-push")
        checker = VisualRegression(changed_files=[], stage="pre-push")
        data = self._make_pw_json([{
            "specs": [{
                "file": "Button.e2e.spec.ts",
                "tests": [
                    {
                        "title": "renders default @visual",
                        "results": [{"status": "passed"}],
                    },
                    {
                        "title": "renders active @visual",
                        "results": [{"status": "failed", "errors": [], "attachments": []}],
                    },
                ],
            }],
        }])
        checker._parse_failures(data, report, Path.cwd())
        assert not report.passed
        assert len(report.findings) == 1

    def test_invalid_json(self):
        report = CheckReport(stage="pre-push")
        checker = VisualRegression(changed_files=[], stage="pre-push")
        checker._parse_failures("not json at all", report, Path.cwd())
        assert not report.passed
        assert any("parse" in f.message.lower() for f in report.findings)

    def test_timed_out_result(self):
        report = CheckReport(stage="pre-push")
        checker = VisualRegression(changed_files=[], stage="pre-push")
        data = self._make_pw_json([{
            "specs": [{
                "file": "Button.e2e.spec.ts",
                "tests": [{
                    "title": "renders default @visual",
                    "results": [{"status": "timedOut", "errors": [], "attachments": []}],
                }],
            }],
        }])
        checker._parse_failures(data, report, Path.cwd())
        assert not report.passed


class TestDiscovery:
    def test_checker_is_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "visual_regression" in names


class TestSpecOnlyComponentExempt:
    def test_spec_only_component_dir_is_not_gated(self, monkeypatch, tmp_path):
        """A parked component folder holding only spec.md (no .tsx
        implementation, nothing for the visual project to run) cannot carry a
        baseline — a docs-only change there must not block push."""
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "panel", files=["spec.md"])
        monkeypatch.chdir(tmp_path)

        changed = [
            Path("packages/@liquidify/react/src/components/panel/spec.md"),
        ]
        checker = VisualRegression(changed_files=changed, stage="pre-push")
        report = checker.run()
        assert report.passed

    def test_component_with_implementation_still_gated(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "panel", files=["spec.md", "panel.tsx"])
        monkeypatch.chdir(tmp_path)

        changed = [
            Path("packages/@liquidify/react/src/components/panel/spec.md"),
        ]
        checker = VisualRegression(changed_files=changed, stage="pre-push")
        report = checker.run()
        assert not report.passed
