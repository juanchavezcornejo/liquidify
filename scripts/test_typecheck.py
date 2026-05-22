"""Unit tests for scripts/checks/typecheck.py."""

import subprocess
from pathlib import Path

from scripts.checks.typecheck import Typecheck
from scripts.lib.report import CheckReport


class TestDefinition:
    def test_name(self):
        assert Typecheck.name == "typecheck"

    def test_stages(self):
        assert Typecheck.stages == ["pre-push"]

    def test_severity(self):
        assert Typecheck.severity == "error"

    def test_subclass(self):
        from scripts.checks._base import Checker
        assert issubclass(Typecheck, Checker)


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "typecheck" in names


class TestRunSuccess:
    def test_pnpm_typecheck_passes(self, monkeypatch):
        def fake_run(cmd, capture_output, text, cwd):
            assert cmd == ["pnpm", "-w", "typecheck"]
            return subprocess.CompletedProcess(args=cmd, returncode=0, stdout="", stderr="")

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Typecheck(stage="pre-push")
        report = checker.run()
        assert report.passed
        assert len(report.findings) == 0


class TestRunFailure:
    def test_pnpm_typecheck_fails_captures_output(self, monkeypatch):
        def fake_run(cmd, capture_output, text, cwd):
            assert cmd == ["pnpm", "-w", "typecheck"]
            return subprocess.CompletedProcess(
                args=cmd, returncode=2,
                stdout="src/index.ts(10,5): error TS2322: Type 'string' is not assignable to type 'number'.\n",
                stderr="",
            )

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Typecheck(stage="pre-push")
        report = checker.run()
        assert not report.passed
        assert len(report.findings) == 1
        f = report.findings[0]
        assert f.checker == "typecheck"
        assert f.severity == "error"
        assert "TS2322" in f.message

    def test_pnpm_typecheck_fails_uses_stderr_when_stdout_empty(self, monkeypatch):
        def fake_run(cmd, capture_output, text, cwd):
            assert cmd == ["pnpm", "-w", "typecheck"]
            return subprocess.CompletedProcess(
                args=cmd, returncode=1,
                stdout="",
                stderr="error: Command failed with exit code 1.\n",
            )

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Typecheck(stage="pre-push")
        report = checker.run()
        assert not report.passed
        assert "Command failed" in report.findings[0].message


class TestPnpmNotFound:
    def test_pnpm_not_installed(self, monkeypatch):
        def fake_run(cmd, capture_output, text, cwd):
            assert cmd == ["pnpm", "-w", "typecheck"]
            raise FileNotFoundError("pnpm not found")

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Typecheck(stage="pre-push")
        report = checker.run()
        assert not report.passed
        assert len(report.findings) == 1
        assert "pnpm" in report.findings[0].message.lower()
        assert report.findings[0].severity == "error"


class TestStageParticipation:
    def test_runs_on_pre_push(self):
        assert "pre-push" in Typecheck.stages

    def test_not_runs_on_pre_commit(self):
        assert "pre-commit" not in Typecheck.stages

    def test_not_runs_on_commit_msg(self):
        assert "commit-msg" not in Typecheck.stages
