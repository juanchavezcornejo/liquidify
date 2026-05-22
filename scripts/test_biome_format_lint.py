"""Unit tests for biome_format_lint.py checker."""
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest

from scripts.checks._base import Checker
from scripts.checks.biome_format_lint import BiomeFormatLint


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _checker(changed_files=None, stage="pre-commit"):
    return BiomeFormatLint(changed_files=changed_files or [], stage=stage)


def _proc(returncode=0, stdout="", stderr=""):
    proc = MagicMock()
    proc.returncode = returncode
    proc.stdout = stdout
    proc.stderr = stderr
    return proc


LINT_OUTPUT = """\
src/foo.ts:2:1 lint/style/useConst  FIXABLE  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! This let declares a variable that is only assigned once.

src/foo.ts:4:7 lint/correctness/noUnusedVariables  FIXABLE  ━━━━━━━━━━━━━━━━━

  x This variable z is unused.

src/foo.ts:10:3 lint/suspicious/noDebugger ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  x This is an unexpected use of the debugger statement.

Checked 1 file in 5ms. No fixes applied.
Found 3 errors.
check ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  x Some errors were emitted while running checks.
"""

FORMAT_OUTPUT = """\
src/bar.ts format ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  x Formatter would have printed the following content:

Checked 1 file in 3ms. No fixes applied.
Found 1 error.
check ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  x Some errors were emitted while running checks.
"""

MIXED_OUTPUT = """\
src/app.ts:3:5 lint/correctness/noUnusedVariables  FIXABLE  ━━━━━━━━━━━━━━━━━━

  x This variable is unused.

src/app.ts format ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  x Formatter would have printed the following content:

Checked 1 file in 4ms. No fixes applied.
Found 2 errors.
check ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  x Some errors were emitted while running checks.
"""

NO_FILES_OUTPUT = """\
Checked 0 files in 2ms. No fixes applied.
check ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  x No files were processed in the specified paths.

  i Check your biome.json or biome.jsonc to ensure the paths are not ignored by the configuration.
"""

UNEXPECTED_OUTPUT = """\
Something went terribly wrong.
Internal error: cannot parse
"""

CLEAN_OUTPUT = """\
Checked 1 file in 1ms. No fixes applied.
"""

INTERNAL_ERROR_OUTPUT = """\
src/broken.ts:1:1 internalError/io  INTERNAL  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  x No such file or directory (os error 2)

Checked 0 files in 3ms. No fixes applied.
"""


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

class TestBiomeFormatLint:
    def test_no_changed_files_returns_clean(self):
        checker = _checker([])
        report = checker.run()
        assert report.passed is True
        assert len(report.findings) == 0

    def test_biome_success_returns_clean(self):
        checker = _checker([Path("src/good.ts")])
        with patch("subprocess.run", return_value=_proc(0, stdout=CLEAN_OUTPUT)):
            report = checker.run()
        assert report.passed is True
        assert len(report.findings) == 0

    def test_parses_lint_violations_with_file_and_line(self):
        checker = _checker([Path("src/foo.ts")])
        with patch("subprocess.run", return_value=_proc(1, stdout=LINT_OUTPUT)):
            report = checker.run()

        assert report.passed is False
        assert len(report.findings) == 3

        f1 = report.findings[0]
        assert f1.file == "src/foo.ts"
        assert f1.line == 2
        assert f1.severity == "error"
        assert "lint/style/useConst" in f1.message

        f2 = report.findings[1]
        assert f2.file == "src/foo.ts"
        assert f2.line == 4
        assert f2.severity == "error"

        f3 = report.findings[2]
        assert f3.file == "src/foo.ts"
        assert f3.line == 10
        assert f3.severity == "error"

    def test_parses_format_violation_with_file_only(self):
        checker = _checker([Path("src/bar.ts")])
        with patch("subprocess.run", return_value=_proc(1, stdout=FORMAT_OUTPUT)):
            report = checker.run()

        assert report.passed is False
        assert len(report.findings) == 1
        assert report.findings[0].file == "src/bar.ts"
        assert report.findings[0].line == 0
        assert report.findings[0].severity == "error"
        assert "format" in report.findings[0].message

    def test_parses_mixed_lint_and_format_violations(self):
        checker = _checker([Path("src/app.ts")])
        with patch("subprocess.run", return_value=_proc(1, stdout=MIXED_OUTPUT)):
            report = checker.run()

        assert report.passed is False
        assert len(report.findings) == 2

        lint_finding = report.findings[0]
        assert lint_finding.file == "src/app.ts"
        assert lint_finding.line == 3

        format_finding = report.findings[1]
        assert format_finding.file == "src/app.ts"
        assert format_finding.line == 0

    def test_no_files_processed_returns_info(self):
        checker = _checker([Path("src/oops.ts")])
        with patch("subprocess.run", return_value=_proc(1, stdout=NO_FILES_OUTPUT)):
            report = checker.run()

        assert report.passed is True
        assert len(report.findings) == 1
        assert report.findings[0].severity == "info"
        assert "No files were processed" in report.findings[0].message

    def test_pnpm_not_found_returns_error(self):
        checker = _checker([Path("src/foo.ts")])
        with patch("subprocess.run", side_effect=FileNotFoundError("pnpm not found")):
            report = checker.run()

        assert report.passed is False
        assert len(report.findings) == 1
        assert report.findings[0].severity == "error"
        assert "pnpm" in report.findings[0].message

    def test_unexpected_output_fallback(self):
        checker = _checker([Path("src/weird.ts")])
        with patch("subprocess.run", return_value=_proc(1, stdout=UNEXPECTED_OUTPUT)):
            report = checker.run()

        assert report.passed is False
        assert len(report.findings) == 1
        assert report.findings[0].severity == "error"
        assert "Something went terribly wrong" in report.findings[0].message

    def test_parses_internal_error_diagnostics(self):
        checker = _checker([Path("src/broken.ts")])
        with patch("subprocess.run", return_value=_proc(1, stdout=INTERNAL_ERROR_OUTPUT)):
            report = checker.run()

        assert report.passed is False
        assert len(report.findings) == 1
        assert report.findings[0].file == "src/broken.ts"
        assert report.findings[0].line == 1
        assert "internalError/io" in report.findings[0].message

    def test_passes_filtered_files_to_biome(self):
        checker = _checker([Path("src/a.ts"), Path("src/b.ts")])
        with patch("subprocess.run") as mock_run:
            mock_run.return_value = _proc(0, stdout=CLEAN_OUTPUT)
            checker.run()

        args = mock_run.call_args[0][0]
        # Should include "pnpm", "biome", "check", then file paths
        assert "src/a.ts" in args
        assert "src/b.ts" in args
        assert "biome" in args
        assert "check" in args

    def test_stage_set_in_report(self):
        checker = _checker([Path("src/foo.ts")], stage="pre-push")
        with patch("subprocess.run", return_value=_proc(0, stdout=CLEAN_OUTPUT)):
            report = checker.run()
        assert report.stage == "pre-push"

    def test_pre_commit_stage(self):
        checker = _checker([Path("src/foo.ts")], stage="pre-commit")
        with patch("subprocess.run", return_value=_proc(0, stdout=CLEAN_OUTPUT)):
            report = checker.run()
        assert report.stage == "pre-commit"


class TestBiomeFormatLintRegistration:
    def test_has_name(self):
        assert BiomeFormatLint.name == "biome_format_lint"

    def test_has_stages(self):
        assert "pre-commit" in BiomeFormatLint.stages
        assert "pre-push" in BiomeFormatLint.stages

    def test_is_checker_subclass(self):
        assert issubclass(BiomeFormatLint, Checker)
