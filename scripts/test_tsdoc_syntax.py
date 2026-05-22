"""Unit tests for scripts/checks/tsdoc_syntax.py."""
import json
import subprocess
from pathlib import Path
from unittest.mock import MagicMock, patch

from scripts.checks.tsdoc_syntax import TSDocSyntax
from scripts.lib.report import CheckReport


def _ts_path(name: str) -> Path:
    return Path(f"packages/example/src/{name}")


def _run_checker(files: list[Path], stdout: str = "", stderr: str = "", returncode: int = 0) -> CheckReport:
    with patch("pathlib.Path.exists", return_value=True):
        with patch("subprocess.run") as mock_run:
            mock_result = MagicMock(spec=subprocess.CompletedProcess)
            mock_result.stdout = stdout
            mock_result.stderr = stderr
            mock_result.returncode = returncode
            mock_run.return_value = mock_result
            checker = TSDocSyntax(changed_files=files, stage="pre-commit")
            return checker.run()


def _run_and_get_mock(files: list[Path]) -> MagicMock:
    with patch("pathlib.Path.exists", return_value=True):
        with patch("subprocess.run") as mock_run:
            mock_result = MagicMock(spec=subprocess.CompletedProcess)
            mock_result.stdout = ""
            mock_result.stderr = ""
            mock_result.returncode = 0
            mock_run.return_value = mock_result
            checker = TSDocSyntax(changed_files=files, stage="pre-commit")
            checker.run()
            return mock_run


class TestValidTSDoc:
    def test_no_syntax_errors_passes(self):
        f = _ts_path("good.ts")
        result = json.dumps({
            "file": str(f),
            "blocks": [{"line": 5, "symbol": "foo", "present": True, "syntaxErrors": []}],
        })
        r = _run_checker([f], stdout=result + "\n")
        assert r.passed

    def test_empty_blocks_pass(self):
        f = _ts_path("empty.ts")
        result = json.dumps({"file": str(f), "blocks": []})
        r = _run_checker([f], stdout=result + "\n")
        assert r.passed

    def test_no_ts_files_passes(self):
        r = _run_checker([Path("README.md"), Path("package.json")])
        assert r.passed

    def test_errors_only_flag_passed(self):
        mock_run = _run_and_get_mock([_ts_path("clean.ts")])
        cmd = mock_run.call_args[0][0]
        assert "--errors-only" in cmd


class TestInvalidTSDoc:
    def test_syntax_error_flags_failure(self):
        f = _ts_path("bad.ts")
        result = json.dumps({
            "file": str(f),
            "blocks": [{
                "line": 5,
                "symbol": "foo",
                "present": True,
                "syntaxErrors": [{"line": 6, "message": "@param tag missing name"}],
            }],
        })
        r = _run_checker([f], stdout=result + "\n")
        assert not r.passed
        assert len(r.findings) >= 1
        first = r.findings[0]
        assert "bad.ts:6" in first.file + ":" + str(first.line)
        assert "@param tag missing name" in first.message

    def test_multiple_errors_reported(self):
        f = _ts_path("multi.ts")
        result = json.dumps({
            "file": str(f),
            "blocks": [
                {"line": 5, "symbol": "foo", "present": True, "syntaxErrors": [{"line": 6, "message": "@param tag missing name"}]},
                {"line": 15, "symbol": "bar", "present": True, "syntaxErrors": [{"line": 16, "message": "malformed @returns"}]},
            ],
        })
        r = _run_checker([f], stdout=result + "\n")
        assert not r.passed
        assert len(r.findings) == 2

    def test_each_error_has_file_and_line(self):
        f = _ts_path("bad.ts")
        result = json.dumps({
            "file": str(f),
            "blocks": [{
                "line": 5,
                "symbol": "foo",
                "present": True,
                "syntaxErrors": [{"line": 6, "message": "@param tag missing name"}],
            }],
        })
        r = _run_checker([f], stdout=result + "\n")
        assert not r.passed
        for finding in r.findings:
            assert finding.file != ""
            assert finding.line != 0


class TestSubprocessCall:
    def test_calls_tsx_with_tsdoc_parse(self):
        mock_run = _run_and_get_mock([_ts_path("file.ts")])
        cmd = mock_run.call_args[0][0]
        assert "tsx" in " ".join(cmd)
        assert "_tsdoc_parse.ts" in " ".join(cmd)

    def test_passes_filtered_abs_paths_to_stdin(self):
        mock_run = _run_and_get_mock([_ts_path("a.ts"), _ts_path("b.tsx")])
        stdin_input = mock_run.call_args[1].get("input", "")
        lines = stdin_input.strip().split("\n")
        assert len(lines) == 2
        assert "a.ts" in lines[0]
        assert "b.tsx" in lines[1]

    def test_filters_out_non_ts_files(self):
        mock_run = _run_and_get_mock(
            [_ts_path("a.ts"), Path("README.md"), _ts_path("b.tsx"), Path("package.json")]
        )
        stdin_input = mock_run.call_args[1].get("input", "")
        lines = stdin_input.strip().split("\n")
        assert len(lines) == 2
        assert "a.ts" in lines[0]
        assert "b.tsx" in lines[1]


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "tsdoc_syntax" in names

    def test_checker_has_correct_stages(self):
        assert "pre-commit" in TSDocSyntax.stages
        assert "commit-msg" not in TSDocSyntax.stages

    def test_checker_has_file_globs(self):
        assert len(TSDocSyntax.file_globs) > 0
        assert any("ts" in g for g in TSDocSyntax.file_globs)
