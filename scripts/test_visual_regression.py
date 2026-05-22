"""Unit tests for scripts/checks/visual_regression.py — LQ-231."""

import json
from pathlib import Path

import pytest

from scripts.checks.visual_regression import (
    BASELINE_CELLS,
    COMPONENT_ROOT,
    VisualRegression,
)
from scripts.lib.report import CheckReport


def _make_component(comp_root, name, *, screenshots=False, files=None):
    comp_dir = comp_root / name
    comp_dir.mkdir(parents=True, exist_ok=True)
    if files:
        for f in files:
            (comp_dir / f).write_text("")
    if screenshots:
        ss_dir = comp_dir / "__screenshots__"
        ss_dir.mkdir(parents=True, exist_ok=True)
        for platform, viewport in BASELINE_CELLS:
            (ss_dir / f"{platform}-{viewport}.png").write_text("FAKE")
    return comp_dir


class TestConstants:
    def test_component_root_is_correct_path(self):
        assert COMPONENT_ROOT == "packages/@liquidify/react/src/components"

    def test_baseline_cells_count(self):
        assert len(BASELINE_CELLS) == 3

    def test_baseline_cells_canonical_set(self):
        expected = {("ios", "iphone-pro"), ("ipados", "13"), ("macos", "14")}
        assert set(BASELINE_CELLS) == expected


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
    def test_changed_component_without_baselines_passes_with_info(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "Button", files=["spec.md", "Button.tsx"])
        monkeypatch.chdir(tmp_path)

        changed = [
            Path("packages/@liquidify/react/src/components/Button/Button.tsx"),
        ]
        checker = VisualRegression(changed_files=changed, stage="pre-push")
        report = checker.run()
        assert report.passed
        assert any("WS4" in f.message for f in report.findings)

    def test_multiple_changed_components_no_baselines(self, monkeypatch, tmp_path):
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
        assert report.passed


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

    def test_no_baselines_when_dir_empty(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        comp_dir = comp_root / "Lonely"
        comp_dir.mkdir(parents=True)
        ss_dir = comp_dir / "__screenshots__"
        ss_dir.mkdir()
        monkeypatch.chdir(tmp_path)

        checker = VisualRegression(changed_files=[], stage="pre-push")
        assert not checker._has_baselines(comp_dir)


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
        cmd = checker._build_playwright_cmd(Path(tmp_path), components)
        assert "pnpm" == cmd[0]
        assert "-w" == cmd[1]
        assert "playwright" == cmd[2]
        assert "test" == cmd[3]
        assert "--project=visual" == cmd[4]
        assert cmd[5] == "--grep"
        assert "@visual" == cmd[6]
        assert "--reporter=json" == cmd[7]
        assert str(comp_root / "Button/Button.e2e.spec.ts") in cmd

    def test_multiple_components_all_in_cmd(self, monkeypatch, tmp_path):
        comp_root = tmp_path / COMPONENT_ROOT
        _make_component(comp_root, "Button", files=["Button.e2e.spec.ts"])
        _make_component(comp_root, "Toggle", files=["Toggle.e2e.spec.ts"])
        monkeypatch.chdir(tmp_path)

        checker = VisualRegression(changed_files=[], stage="pre-push")
        components = [comp_root / "Button", comp_root / "Toggle"]
        cmd = checker._build_playwright_cmd(Path(tmp_path), components)
        assert str(comp_root / "Button/Button.e2e.spec.ts") in cmd
        assert str(comp_root / "Toggle/Toggle.e2e.spec.ts") in cmd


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
