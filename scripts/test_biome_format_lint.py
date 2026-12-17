"""Unit tests for biome_format_lint.py checker."""
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest

from scripts.checks._base import Checker
from scripts.checks.biome_format_lint import BiomeFormatLint


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _checker(files=None):
    return BiomeFormatLint()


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
    @pytest.fixture(autouse=True)
    def source_files(self, tmp_path, monkeypatch):
        monkeypatch.chdir(tmp_path)
        source = tmp_path / "src"
        source.mkdir()
        for name in ("good", "foo", "bar", "app", "oops", "weird", "broken", "keep"):
            (source / f"{name}.ts").write_text("export const value = 1\n")

    def test_no_changed_files_returns_clean(self):
        checker = _checker()
        reports = checker.run([])
        assert len(reports) == 0

    @pytest.mark.parametrize("filename", [
        "packages/@liquidify/react/api-snapshot.json",
        "packages/@liquidify/mcp/documentation.json",
        "docs/components/button/documentation/template.json",
        "docs/components/button/documentation/template-assets/example.receipt.json",
    ])
    def test_generated_snapshot_does_not_invoke_biome(self, filename):
        snapshot = Path(filename)
        snapshot.parent.mkdir(parents=True)
        snapshot.write_text("{}\n")
        with patch("subprocess.run") as run:
            assert _checker().run([snapshot]) == []
        run.assert_not_called()

    def test_biome_success_returns_clean(self):
        checker = _checker()
        with patch("subprocess.run", return_value=_proc(0, stdout=CLEAN_OUTPUT)):
            reports = checker.run([Path("src/good.ts")])
        assert len(reports) == 0

    def test_parses_lint_violations_with_file_and_line(self):
        checker = _checker()
        with patch("subprocess.run", return_value=_proc(1, stdout=LINT_OUTPUT)):
            reports = checker.run([Path("src/foo.ts")])

        assert len(reports) == 3
        assert len(reports) == 3

        f1 = reports[0]
        assert f1.file == Path("src/foo.ts")
        assert f1.line == 2
        assert f1.severity == "error"
        assert "lint/style/useConst" in f1.message

        f2 = reports[1]
        assert f2.file == Path("src/foo.ts")
        assert f2.line == 4
        assert f2.severity == "error"

        f3 = reports[2]
        assert f3.file == Path("src/foo.ts")
        assert f3.line == 10
        assert f3.severity == "error"

    def test_parses_format_violation_with_file_only(self):
        checker = _checker()
        with patch("subprocess.run", return_value=_proc(1, stdout=FORMAT_OUTPUT)):
            reports = checker.run([Path("src/bar.ts")])

        assert len(reports) == 1
        assert len(reports) == 1
        assert reports[0].file == Path("src/bar.ts")
        assert reports[0].line == 0
        assert reports[0].severity == "error"
        assert "format" in reports[0].message

    def test_parses_mixed_lint_and_format_violations(self):
        checker = _checker()
        with patch("subprocess.run", return_value=_proc(1, stdout=MIXED_OUTPUT)):
            reports = checker.run([Path("src/app.ts")])

        assert len(reports) == 2
        assert len(reports) == 2

        lint_finding = reports[0]
        assert lint_finding.file == Path("src/app.ts")
        assert lint_finding.line == 3

        format_finding = reports[1]
        assert format_finding.file == Path("src/app.ts")
        assert format_finding.line == 0

    def test_no_files_processed_is_an_error(self):
        checker = _checker()
        with patch("subprocess.run", return_value=_proc(1, stdout=NO_FILES_OUTPUT)):
            reports = checker.run([Path("src/oops.ts")])

        assert len(reports) == 1
        assert reports[0].severity == "error"
        assert "processed none" in reports[0].message

    def test_pnpm_not_found_returns_error(self):
        checker = _checker()
        with patch("subprocess.run", side_effect=FileNotFoundError("pnpm not found")):
            reports = checker.run([Path("src/foo.ts")])

        assert len(reports) == 1
        assert reports[0].severity == "error"
        assert "pnpm" in reports[0].message

    def test_unexpected_output_fallback(self):
        checker = _checker()
        with patch("subprocess.run", return_value=_proc(1, stdout=UNEXPECTED_OUTPUT)):
            reports = checker.run([Path("src/weird.ts")])

        assert len(reports) == 1
        assert reports[0].severity == "error"
        assert "Something went terribly wrong" in reports[0].message

    def test_parses_internal_error_diagnostics(self):
        checker = _checker()
        with patch("subprocess.run", return_value=_proc(1, stdout=INTERNAL_ERROR_OUTPUT)):
            reports = checker.run([Path("src/broken.ts")])

        assert len(reports) == 1
        assert reports[0].file == Path("src/broken.ts")
        assert reports[0].line == 1
        assert "internalError/io" in reports[0].message

    def test_passes_explicit_existing_paths_without_reselecting_staged_files(self):
        checker = _checker()
        with patch("subprocess.run") as mock_run:
            mock_run.return_value = _proc(0, stdout=CLEAN_OUTPUT)
            checker.run([Path("src/keep.ts")])

        args = mock_run.call_args[0][0]
        assert "--staged" not in args
        assert str(Path("src/keep.ts").resolve()) in args
        assert "--error-on-warnings" in args
        assert "biome" in args
        assert "check" in args

    def test_deleted_and_non_source_changes_do_not_run_biome(self):
        Path("spec.md").write_text("# Documentation\n")
        with patch("subprocess.run") as run:
            assert _checker().run([Path("src/deleted.ts"), Path("spec.md")]) == []
        run.assert_not_called()

    def test_untracked_paths_with_spaces_are_preserved_and_deduplicated(self):
        path = Path("src/new component.tsx")
        path.write_text("export const component = null\n")
        with patch("subprocess.run", return_value=_proc(0, stdout=CLEAN_OUTPUT)) as run:
            assert _checker().run([path, path.resolve(), Path("src/deleted.ts")]) == []
        args = run.call_args.args[0]
        assert args.count(str(path.resolve())) == 1
        assert not any("deleted.ts" in arg for arg in args)

    def test_parses_import_assist_and_filenames_with_spaces(self):
        output = "src/new component.tsx:2:1 assist/source/organizeImports  FIXABLE  ━━━━━\n"
        with patch("subprocess.run", return_value=_proc(1, stdout=output)):
            reports = _checker().run([Path("src/foo.ts")])
        assert len(reports) == 1
        assert reports[0].file == Path("src/new component.tsx")
        assert reports[0].line == 2
        assert "assist/source/organizeImports" in reports[0].message

    def test_stage_set_in_report(self):
        checker = BiomeFormatLint()
        with patch("subprocess.run", return_value=_proc(0, stdout=CLEAN_OUTPUT)):
            reports = checker.run([])
        assert len(reports) == 0

    def test_pre_commit_stage(self):
        assert BiomeFormatLint.stage == "pre-commit"


class TestBiomeFormatLintRegistration:
    def test_has_name(self):
        assert BiomeFormatLint.name == "biome_format_lint"

    def test_has_stages(self):
        assert BiomeFormatLint.stage == "pre-commit"

    def test_is_checker_subclass(self):
        assert issubclass(BiomeFormatLint, Checker)
