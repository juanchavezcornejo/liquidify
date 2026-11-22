"""Unit tests for scripts/check.py orchestrator."""
import json
from pathlib import Path
from unittest.mock import patch

import pytest

from scripts.check import discover_checkers, main, run_stage
from scripts.checks._base import REGISTRY, Checker
from scripts.lib.report import Finding, Report, aggregate, render, render_json


class _DummyChecker(Checker):
    name = "dummy"
    stage = "pre-commit"
    default_severity = "info"

    def run(self, files: list[Path]) -> list[Report]:
        return [Report(checker=self.name, severity="info", message="dummy check passed")]


class _CleanChecker(Checker):
    name = "clean"
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        return []


class _FailingChecker(Checker):
    name = "failing"
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        return [Report(checker=self.name, severity="error", message="failing check",
                       file=Path("src/bad.ts"), line=42)]


class _WarningChecker(Checker):
    name = "warning"
    stage = "pre-commit"
    default_severity = "warning"

    def run(self, files: list[Path]) -> list[Report]:
        return [Report(checker=self.name, severity="warning", message="warning message",
                       file=Path("src/warn.ts"), line=7)]


class _CommitMsgChecker(Checker):
    name = "commit_msg"
    stage = "commit-msg"

    def run(self, files: list[Path]) -> list[Report]:
        return []


class TestCLI:
    @pytest.fixture(autouse=True)
    def _isolate_check_skip(self, monkeypatch):
        # The pre-push hook runs this suite with LQ_CHECK_SKIP set (so nested
        # gate runs skip e2e/visual/coverage). These CLI tests exercise main()
        # in-process and assert the parsed `skip` set, so the ambient env would
        # leak in; clear it. The dedicated LQ_CHECK_SKIP test re-sets it itself.
        monkeypatch.delenv("LQ_CHECK_SKIP", raising=False)

    def test_stage_required(self):
        with pytest.raises(SystemExit) as exc:
            with patch("sys.argv", ["check.py"]):
                main()
        assert exc.value.code == 2

    def test_invalid_stage(self):
        with pytest.raises(SystemExit) as exc:
            with patch("sys.argv", ["check.py", "--stage", "nonsense"]):
                main()
        assert exc.value.code == 2

    def test_valid_stage(self):
        with patch("scripts.check.run_stage", return_value=0) as mock_run:
            with pytest.raises(SystemExit) as exc:
                with patch("sys.argv", ["check.py", "--stage", "pre-commit"]):
                    main()
            assert exc.value.code == 0
            mock_run.assert_called_once_with("pre-commit", strict=False, paths=None, json_output=False, no_build=False, skip=set())

    def test_strict_flag(self):
        with patch("scripts.check.run_stage", return_value=0) as mock_run:
            with pytest.raises(SystemExit) as exc:
                with patch("sys.argv", ["check.py", "--stage", "pre-commit", "--strict"]):
                    main()
            assert exc.value.code == 0
            mock_run.assert_called_once_with("pre-commit", strict=True, paths=None, json_output=False, no_build=False, skip=set())

    def test_paths_flag_parsed(self):
        with patch("scripts.check.run_stage", return_value=0) as mock_run:
            with pytest.raises(SystemExit) as exc:
                with patch("sys.argv", ["check.py", "--stage", "pre-push", "--paths", "src/a.ts", "src/b.ts"]):
                    main()
            assert exc.value.code == 0
            call_args = mock_run.call_args
            assert call_args[1]["paths"] == [Path("src/a.ts"), Path("src/b.ts")]

    def test_json_flag_parsed(self):
        with patch("scripts.check.run_stage", return_value=0) as mock_run:
            with pytest.raises(SystemExit) as exc:
                with patch("sys.argv", ["check.py", "--stage", "pre-commit", "--json"]):
                    main()
            assert exc.value.code == 0
            call_args = mock_run.call_args
            assert call_args[1]["json_output"] is True

    def test_json_and_strict_together(self):
        with patch("scripts.check.run_stage", return_value=0) as mock_run:
            with pytest.raises(SystemExit) as exc:
                with patch("sys.argv", ["check.py", "--stage", "pre-commit", "--json", "--strict"]):
                    main()
            assert exc.value.code == 0
            call_args = mock_run.call_args
            assert call_args[1]["json_output"] is True
            assert call_args[1]["strict"] is True

    def test_paths_flag_empty_returns_none(self):
        with patch("scripts.check.run_stage", return_value=0) as mock_run:
            with pytest.raises(SystemExit) as exc:
                with patch("sys.argv", ["check.py", "--stage", "pre-commit", "--paths"]):
                    main()
            assert exc.value.code == 0
            call_args = mock_run.call_args
            assert call_args[1]["paths"] is None


class TestCheckerDiscovery:
    def test_discovers_biome_format_lint(self):
        discover_checkers()
        names = list(REGISTRY.keys())
        assert "biome_format_lint" in names

    def test_skips_underscore_modules(self):
        discover_checkers()
        names = list(REGISTRY.keys())
        assert "_base" not in names

    def test_uses_issubclass_not_ducktyping(self):
        discover_checkers()
        for cls in REGISTRY.values():
            assert issubclass(cls, Checker)

    def test_checker_base_not_in_discovery(self):
        discover_checkers()
        assert Checker not in REGISTRY.values()


class TestRunStage:
    def test_runs_checkers_for_requested_stage(self, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_DummyChecker, _CommitMsgChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit")
        assert code == 0

    def test_skip_checkers_for_other_stages(self, monkeypatch):
        called = []
        original_run = _CommitMsgChecker.run

        def tracking_run(self, files):
            called.append(self.name)
            return original_run(self, files)

        monkeypatch.setattr(_CommitMsgChecker, "run", tracking_run)
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        run_stage("pre-commit")
        assert "commit_msg" not in called

    def test_exit_code_1_on_error(self, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_FailingChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [Path("src/bad.ts")])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit")
        assert code == 1

    def test_paths_override_changed_files(self, monkeypatch):
        git_called = []

        def fake_changed_files(*args, **kwargs):
            git_called.append(True)
            return [Path("garbage.ts")]

        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_DummyChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", fake_changed_files)
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit", paths=[Path("override.ts")])
        assert code == 0
        assert not git_called

    def test_no_checkers_fails_closed(self, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit")
        assert code == 1

    def test_crashed_checker_reports_error(self, monkeypatch):
        class _CrashChecker(Checker):
            name = "crash"
            stage = "pre-commit"

            def run(self, files):
                raise RuntimeError("boom")

        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_CrashChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit")
        assert code == 1


class TestOutput:
    def test_human_output_format(self, capsys, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_FailingChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [Path("src/bad.ts")])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        run_stage("pre-commit")
        captured = capsys.readouterr()
        assert "[failing]" in captured.out
        assert "src/bad.ts:42" in captured.out

    def test_json_output_format(self, capsys, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_FailingChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [Path("src/bad.ts")])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        run_stage("pre-commit", json_output=True)
        captured = capsys.readouterr()
        data = json.loads(captured.out)
        assert data["stage"] == "pre-commit"
        assert data["passed"] is False
        assert len(data["findings"]) == 1
        assert data["findings"][0]["checker"] == "failing"
        assert data["findings"][0]["file"] == "src/bad.ts"
        assert data["findings"][0]["line"] == 42

    def test_json_output_clean(self, capsys, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_CleanChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        run_stage("pre-commit", json_output=True)
        captured = capsys.readouterr()
        data = json.loads(captured.out)
        assert data["passed"] is True
        assert data["findings"] == []

    def test_json_no_checkers(self, capsys, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        run_stage("pre-commit", json_output=True)
        captured = capsys.readouterr()
        data = json.loads(captured.out)
        assert data["stage"] == "pre-commit"
        assert data["passed"] is False


class TestStrictMode:
    def test_strict_treats_warnings_as_errors(self, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_WarningChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit", strict=True)
        assert code == 1

    def test_strict_does_not_escalate_info(self, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_DummyChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit", strict=True)
        assert code == 0

    def test_non_strict_warnings_pass(self, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_WarningChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit", strict=False)
        assert code == 0


class TestReportModule:
    def test_aggregate_is_alias_for_merge(self):
        from scripts.lib.report import CheckReport
        report1 = CheckReport(stage="test")
        report1.add("c1", "err", severity="error")

        report2 = CheckReport(stage="test")
        report2.add("c2", "warn", severity="warning")

        report1.merge(report2)
        assert len(report1.findings) == 2
        assert not report1.passed

    def test_aggregate_preserves_warnings(self):
        from scripts.lib.report import CheckReport
        report1 = CheckReport(stage="test")
        report1.add("c1", "msg", severity="info")

        report2 = CheckReport(stage="test")
        report2.add("c2", "warn", severity="warning")

        report1.merge(report2)
        assert len(report1.findings) == 2

    def test_exit_code_method(self):
        from scripts.lib.report import CheckReport
        report = CheckReport(stage="test")
        assert report.exit_code() == 0

        report.add("c", "err", severity="error")
        assert report.exit_code() == 1

    def test_exit_code_strict_with_warning(self):
        from scripts.lib.report import CheckReport
        report = CheckReport(stage="test")
        report.add("c", "warn", severity="warning")
        assert report.exit_code() == 0
        assert report.exit_code(strict=True) == 1

    def test_exit_code_strict_with_info(self):
        from scripts.lib.report import CheckReport
        report = CheckReport(stage="test")
        report.add("c", "info msg", severity="info")
        assert report.exit_code() == 0
        assert report.exit_code(strict=True) == 1

    def test_to_dict(self):
        from scripts.lib.report import CheckReport
        report = CheckReport(stage="test")
        report.add("c1", "msg", file="f.ts", line=5, severity="error")
        d = report.to_dict()
        assert d["stage"] == "test"
        assert d["passed"] is False
        assert len(d["findings"]) == 1
        assert d["findings"][0]["checker"] == "c1"
        assert d["findings"][0]["file"] == "f.ts"
        assert d["findings"][0]["line"] == 5

    def test_finding_dataclass(self):
        f = Finding(checker="test", message="msg", file="f.ts", line=10, severity="error")
        assert f.checker == "test"
        assert f.severity == "error"


class TestReportPrimitives:
    def test_report_is_frozen(self):
        r = Report(checker="c", severity="error", message="boom")
        with pytest.raises(Exception):
            r.checker = "other"

    def test_report_defaults(self):
        r = Report(checker="c", severity="warning")
        assert r.file is None
        assert r.line is None
        assert r.message == ""
        assert r.fix is None

    def test_report_kwarg_order(self):
        r = Report(checker="t", severity="error", file=Path("x.ts"), line=5, message="m", fix="f")
        assert r.checker == "t"
        assert r.severity == "error"
        assert r.file == Path("x.ts")
        assert r.line == 5
        assert r.message == "m"
        assert r.fix == "f"

    def test_render_one_report(self):
        r = Report(checker="c", severity="error", file=Path("f.ts"), line=3, message="bad")
        out = render([r])
        assert "f.ts:3" in out
        assert "error" in out
        assert "[c]" in out
        assert "bad" in out

    def test_render_with_fix(self):
        r = Report(checker="c", severity="warning", message="warn", fix="use X")
        out = render([r])
        assert "warn" in out
        assert "hint: use X" in out

    def test_render_no_file(self):
        r = Report(checker="c", severity="info", message="info msg")
        out = render([r])
        assert "?:?" in out
        assert "[c]" in out
        assert "info msg" in out

    def test_render_multiple(self):
        reports = [
            Report(checker="a", severity="error", file=Path("x.ts"), line=1, message="e1"),
            Report(checker="b", severity="warning", message="w1", fix="try y"),
        ]
        out = render(reports)
        lines = out.split("\n")
        assert len(lines) == 3
        assert "x.ts:1" in lines[0]
        assert "w1" in lines[1]
        assert lines[2] == "  hint: try y"

    def test_render_json_returns_string(self):
        r = Report(checker="c", severity="error", message="boom", file=Path("f.ts"), line=4)
        out = render_json([r])
        assert isinstance(out, str)
        data = json.loads(out)
        assert len(data) == 1
        assert data[0]["checker"] == "c"
        assert data[0]["severity"] == "error"
        assert data[0]["message"] == "boom"
        assert data[0]["file"] == "f.ts"
        assert data[0]["line"] == 4
        assert data[0]["fix"] is None

    def test_render_json_empty(self):
        out = render_json([])
        assert json.loads(out) == []

    def test_aggregate_clean(self):
        assert aggregate([]) == 0
        assert aggregate([Report(checker="c", severity="info", message="ok")]) == 0

    def test_aggregate_error(self):
        assert aggregate([Report(checker="c", severity="error", message="boom")]) == 1

    def test_aggregate_warning_non_strict(self):
        assert aggregate([Report(checker="c", severity="warning", message="w")]) == 0

    def test_aggregate_warning_strict(self):
        assert aggregate([Report(checker="c", severity="warning", message="w")], strict=True) == 1

    def test_aggregate_info_strict(self):
        assert aggregate([Report(checker="c", severity="info", message="i")], strict=True) == 0

    def test_aggregate_first_error_wins(self):
        assert aggregate([
            Report(checker="a", severity="error", message="first"),
            Report(checker="b", severity="error", message="second"),
        ]) == 1


class TestCoverageFloor:
    @staticmethod
    def _make_summary_json(lines_pct: float, branches_pct: float) -> str:
        return json.dumps({
            "total": {
                "lines": {"total": 100, "covered": int(lines_pct), "skipped": 0, "pct": lines_pct},
                "branches": {"total": 50, "covered": int(branches_pct * 50 / 100), "skipped": 0, "pct": branches_pct},
            }
        })

    @staticmethod
    def _touch_summary(tmp_path: Path, pkg: str, content: str) -> Path:
        cov_dir = tmp_path / "packages" / "@liquidify" / pkg / "coverage"
        cov_dir.mkdir(parents=True, exist_ok=True)
        f = cov_dir / "coverage-summary.json"
        f.write_text(content)
        return f

    def test_all_packages_pass_when_above_floors(self, monkeypatch, tmp_path):
        from scripts.checks.coverage_floor import CoverageFloor
        for pkg in ("glass", "motion", "react", "tokens", "mcp"):
            self._touch_summary(tmp_path, pkg, self._make_summary_json(100.0, 100.0))

        monkeypatch.setattr(CoverageFloor, "_repo_root", staticmethod(lambda: tmp_path))
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [CoverageFloor])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-228-test")

        code = run_stage("pre-push")
        assert code == 0

    def test_line_below_floor_blocks_push(self, monkeypatch, tmp_path):
        from scripts.checks.coverage_floor import CoverageFloor
        self._touch_summary(tmp_path, "glass", self._make_summary_json(95.0, 100.0))
        self._touch_summary(tmp_path, "react", self._make_summary_json(100.0, 100.0))
        self._touch_summary(tmp_path, "tokens", self._make_summary_json(100.0, 100.0))

        monkeypatch.setattr(CoverageFloor, "_repo_root", staticmethod(lambda: tmp_path))
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [CoverageFloor])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-228-test")

        code = run_stage("pre-push")
        assert code == 1

    def test_branch_below_floor_blocks_push(self, monkeypatch, tmp_path):
        from scripts.checks.coverage_floor import CoverageFloor
        self._touch_summary(tmp_path, "glass", self._make_summary_json(100.0, 100.0))
        self._touch_summary(tmp_path, "react", self._make_summary_json(100.0, 80.0))
        self._touch_summary(tmp_path, "tokens", self._make_summary_json(100.0, 100.0))

        monkeypatch.setattr(CoverageFloor, "_repo_root", staticmethod(lambda: tmp_path))
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [CoverageFloor])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-228-test")

        code = run_stage("pre-push")
        assert code == 1

    def test_missing_coverage_file_blocks_push(self, monkeypatch, tmp_path):
        from scripts.checks.coverage_floor import CoverageFloor
        self._touch_summary(tmp_path, "glass", self._make_summary_json(100.0, 100.0))
        self._touch_summary(tmp_path, "react", self._make_summary_json(100.0, 100.0))

        monkeypatch.setattr(CoverageFloor, "_repo_root", staticmethod(lambda: tmp_path))
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [CoverageFloor])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-228-test")

        code = run_stage("pre-push")
        assert code == 1

    def test_invalid_json_blocks_push(self, monkeypatch, tmp_path):
        from scripts.checks.coverage_floor import CoverageFloor
        self._touch_summary(tmp_path, "glass", self._make_summary_json(100.0, 100.0))
        self._touch_summary(tmp_path, "react", self._make_summary_json(100.0, 100.0))
        self._touch_summary(tmp_path, "tokens", "not valid json")

        monkeypatch.setattr(CoverageFloor, "_repo_root", staticmethod(lambda: tmp_path))
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [CoverageFloor])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-228-test")

        code = run_stage("pre-push")
        assert code == 1

    def test_error_message_names_package_and_gap(self, capsys, monkeypatch, tmp_path):
        from scripts.checks.coverage_floor import CoverageFloor
        self._touch_summary(tmp_path, "glass", self._make_summary_json(100.0, 100.0))
        self._touch_summary(tmp_path, "react", self._make_summary_json(90.0, 75.0))
        self._touch_summary(tmp_path, "tokens", self._make_summary_json(100.0, 100.0))

        monkeypatch.setattr(CoverageFloor, "_repo_root", staticmethod(lambda: tmp_path))
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [CoverageFloor])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-228-test")

        run_stage("pre-push")
        captured = capsys.readouterr()
        assert "react" in captured.out
        assert "90" in captured.out
        assert "gap" in captured.out
        assert "75" in captured.out
        assert "85" in captured.out

    def test_per_package_floor_mapping(self, monkeypatch, tmp_path):
        from scripts.checks.coverage_floor import CoverageFloor
        self._touch_summary(tmp_path, "glass", self._make_summary_json(95.0, 85.0))
        self._touch_summary(tmp_path, "tokens", self._make_summary_json(95.0, 75.0))
        self._touch_summary(tmp_path, "react", self._make_summary_json(100.0, 100.0))

        monkeypatch.setattr(CoverageFloor, "_repo_root", staticmethod(lambda: tmp_path))
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [CoverageFloor])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-228-test")

        code = run_stage("pre-push")
        assert code == 1


def test_no_raw_css_units_exempts_generated_dirs(tmp_path, monkeypatch):
    """Generated files under src/**/generated/ must not be flagged."""
    monkeypatch.chdir(tmp_path)
    gen_dir = tmp_path / "packages" / "@liquidify" / "glass" / "src" / "layers" / "generated"
    gen_dir.mkdir(parents=True)
    gen_css = gen_dir / "material-tokens.generated.css"
    gen_css.write_text(":root { --lq-glass-material-blur: 100px; --lq-glass-fill-0: rgba(255,255,255,0.60); }\n")
    gen_ts = gen_dir / "material-tokens.generated.ts"
    gen_ts.write_text('export const FILLS = { primary: "rgba(255,255,255,0.60)" } as const\n')

    from scripts.checks.no_raw_css_units import NoRawCssUnits
    checker = NoRawCssUnits()
    # Use relative paths so ALLOW_GLOBS fnmatch works correctly
    rel_css = gen_css.relative_to(tmp_path)
    rel_ts = gen_ts.relative_to(tmp_path)
    reports = checker.run([rel_css, rel_ts])
    assert reports == [], f"Generated files must be exempt, got: {[r.message for r in reports]}"


class TestEnvSkip:
    def test_lq_check_skip_env_merges_into_skip_set(self, monkeypatch):
        """LQ_CHECK_SKIP lets a wrapping process (the pre-push hook's pytest
        step) thin nested gate re-runs without editing every call site."""
        import scripts.check as check_mod

        captured = {}

        def fake_run_stage(stage, **kwargs):
            captured.update(kwargs)
            return 0

        monkeypatch.setattr(check_mod, "run_stage", fake_run_stage)
        monkeypatch.setenv("LQ_CHECK_SKIP", "e2e_tests, visual_regression")
        monkeypatch.setattr(
            "sys.argv", ["check.py", "--stage", "pre-push", "--skip", "branch_name"]
        )
        try:
            check_mod.main()
        except SystemExit as e:
            assert e.code == 0
        assert captured["skip"] == {"e2e_tests", "visual_regression", "branch_name"}
