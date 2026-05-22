"""Unit tests for scripts/check.py orchestrator."""
import json
from pathlib import Path
from unittest.mock import patch

import pytest

from scripts.check import discover_checkers, main, run_stage
from scripts.checks._base import Checker
from scripts.lib.report import CheckReport, Finding


class _DummyChecker(Checker):
    name = "dummy"
    stages = ["pre-commit", "pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        report.add(self.name, "dummy check passed", severity="note")
        return report


class _CleanChecker(Checker):
    name = "clean"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        return CheckReport(stage=self._stage)


class _FailingChecker(Checker):
    name = "failing"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        report.add(self.name, "failing check", file="src/bad.ts", line=42, severity="error")
        return report


class _WarningChecker(Checker):
    name = "warning"
    stages = ["pre-commit"]
    severity = "warning"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        report.add(self.name, "warning message", file="src/warn.ts", line=7, severity="warning")
        return report


class _CommitMsgChecker(Checker):
    name = "commit_msg"
    stages = ["commit-msg"]
    severity = "error"

    def run(self) -> CheckReport:
        return CheckReport(stage=self._stage)


class TestCLI:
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
            mock_run.assert_called_once_with("pre-commit", strict=False, paths=None, json_output=False)

    def test_strict_flag(self):
        with patch("scripts.check.run_stage", return_value=0) as mock_run:
            with pytest.raises(SystemExit) as exc:
                with patch("sys.argv", ["check.py", "--stage", "pre-commit", "--strict"]):
                    main()
            assert exc.value.code == 0
            mock_run.assert_called_once_with("pre-commit", strict=True, paths=None, json_output=False)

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
        found = discover_checkers()
        names = [c.name for c in found]
        assert "biome_format_lint" in names

    def test_skips_underscore_modules(self):
        found = discover_checkers()
        names = [c.name for c in found]
        assert "_base" not in names

    def test_uses_issubclass_not_ducktyping(self):
        found = discover_checkers()
        for cls in found:
            assert issubclass(cls, Checker)

    def test_checker_base_not_in_discovery(self):
        found = discover_checkers()
        assert Checker not in found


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

        def tracking_run(self):
            called.append(self.name)
            return original_run(self)

        monkeypatch.setattr(_CommitMsgChecker, "run", tracking_run)
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        run_stage("pre-commit")
        assert "commit_msg" not in called

    def test_exit_code_1_on_error(self, monkeypatch):
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [Path("src/bad.ts")])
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

    def test_no_checkers_proceeds_clean(self, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit")
        assert code == 0

    def test_crashed_checker_reports_error(self, monkeypatch):
        class _CrashChecker(Checker):
            name = "crash"
            stages = ["pre-commit"]

            def run(self):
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
        assert data["passed"] is True


class TestStrictMode:
    def test_strict_treats_warnings_as_errors(self, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_WarningChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit", strict=True)
        assert code == 1

    def test_strict_makes_notes_errors(self, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_DummyChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit", strict=True)
        assert code == 1

    def test_non_strict_warnings_pass(self, monkeypatch):
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_WarningChecker])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.lib.git.branch_name", lambda: "LQ-201-test")

        code = run_stage("pre-commit", strict=False)
        assert code == 0


class TestReportModule:
    def test_aggregate_is_alias_for_merge(self):
        report1 = CheckReport(stage="test")
        report1.add("c1", "err", severity="error")

        report2 = CheckReport(stage="test")
        report2.add("c2", "warn", severity="warning")

        report1.aggregate(report2)
        assert len(report1.findings) == 2
        assert not report1.passed

    def test_aggregate_preserves_warnings(self):
        report1 = CheckReport(stage="test")
        report1.add("c1", "note", severity="note")

        report2 = CheckReport(stage="test")
        report2.add("c2", "warn", severity="warning")

        report1.aggregate(report2)
        assert len(report1.findings) == 2

    def test_exit_code_method(self):
        report = CheckReport(stage="test")
        assert report.exit_code() == 0

        report.add("c", "err", severity="error")
        assert report.exit_code() == 1

    def test_exit_code_strict_with_warning(self):
        report = CheckReport(stage="test")
        report.add("c", "warn", severity="warning")
        assert report.exit_code() == 0
        assert report.exit_code(strict=True) == 1

    def test_exit_code_strict_with_note(self):
        report = CheckReport(stage="test")
        report.add("c", "note", severity="note")
        assert report.exit_code() == 0
        assert report.exit_code(strict=True) == 1

    def test_to_dict(self):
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
