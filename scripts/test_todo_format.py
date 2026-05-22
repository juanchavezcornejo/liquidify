"""Unit tests for scripts/checks/todo_format.py — LQ-216."""
import subprocess
from pathlib import Path
from unittest.mock import MagicMock

import pytest

from scripts.lib.report import CheckReport


class TestAllowedRegex:
    def test_matches_valid_todo(self):
        from scripts.checks.todo_format import ALLOWED_TODO_RE
        assert ALLOWED_TODO_RE.match("TODO(LQ-216): build the thing")
        assert ALLOWED_TODO_RE.match("FIXME(LQ-100): fix this bug")
        assert ALLOWED_TODO_RE.match("TODO(LQ-100): x")

    def test_matches_minimum_three_digits(self):
        from scripts.checks.todo_format import ALLOWED_TODO_RE
        assert ALLOWED_TODO_RE.match("TODO(LQ-999): ok")

    def test_rejects_missing_lq(self):
        from scripts.checks.todo_format import ALLOWED_TODO_RE
        assert not ALLOWED_TODO_RE.match("TODO: do something")
        assert not ALLOWED_TODO_RE.match("FIXME: fix later")

    def test_rejects_too_few_digits(self):
        from scripts.checks.todo_format import ALLOWED_TODO_RE
        assert not ALLOWED_TODO_RE.match("TODO(LQ-12): too few")
        assert not ALLOWED_TODO_RE.match("FIXME(LQ-1): single digit")

    def test_rejects_missing_colon_after_paren(self):
        from scripts.checks.todo_format import ALLOWED_TODO_RE
        assert not ALLOWED_TODO_RE.match("TODO(LQ-216) no colon")

    def test_rejects_missing_desc_after_colon(self):
        from scripts.checks.todo_format import ALLOWED_TODO_RE
        assert not ALLOWED_TODO_RE.match("TODO(LQ-216): ")

    def test_rejects_missing_space_after_colon(self):
        from scripts.checks.todo_format import ALLOWED_TODO_RE
        assert not ALLOWED_TODO_RE.match("TODO(LQ-216):no space")

    def test_rejects_non_lq_ticket(self):
        from scripts.checks.todo_format import ALLOWED_TODO_RE
        assert not ALLOWED_TODO_RE.match("TODO(JIRA-123): description")

    def test_rejects_word_todo_in_url(self):
        from scripts.checks.todo_format import ALLOWED_TODO_RE
        assert not ALLOWED_TODO_RE.match("TODO list today")

    def test_rejects_lowercase(self):
        from scripts.checks.todo_format import ALLOWED_TODO_RE
        assert not ALLOWED_TODO_RE.match("todo(LQ-216): desc")
        assert not ALLOWED_TODO_RE.match("fixme(LQ-216): desc")


class TestKeywordRegex:
    def test_finds_todo_and_fixme(self):
        from scripts.checks.todo_format import TODO_KEYWORD_RE
        assert TODO_KEYWORD_RE.search("// TODO: fix this")
        assert TODO_KEYWORD_RE.search("# FIXME: broken")
        assert TODO_KEYWORD_RE.search("// TODO(LQ-216): valid")

    def test_case_sensitive(self):
        from scripts.checks.todo_format import TODO_KEYWORD_RE
        assert not TODO_KEYWORD_RE.search("// todo: not uppercase")
        assert not TODO_KEYWORD_RE.search("# fixme: not uppercase")


class TestSkipGlobs:
    def test_skip_globs_include_lq_218_generated_dirs(self):
        from scripts.checks.todo_format import SKIP_GLOBS
        lq_218_dirs = {
            "packages/*/dist/**",
            "packages/tokens/build/**",
            "packages/tokens/css/**",
            "packages/*/coverage/**",
            ".turbo/**",
            "coverage/**",
            "playwright-report/**",
            "test-results/**",
            "node_modules/**",
        }
        assert lq_218_dirs.issubset(set(SKIP_GLOBS))

    def test_skip_globs_exempt_self_and_generated_html(self):
        from scripts.checks.todo_format import SKIP_GLOBS
        assert "scripts/checks/todo_format.py" in SKIP_GLOBS
        assert "scripts/test_todo_format.py" in SKIP_GLOBS
        assert "docs/html/**" in SKIP_GLOBS


class TestScanGlobs:
    def test_scan_globs_match_lq_216(self):
        from scripts.checks.todo_format import SCAN_GLOBS
        expected = {
            "packages/*/src/**",
            "apps/*/src/**",
            "scripts/**",
            "docs/**",
        }
        assert set(SCAN_GLOBS) == expected


class TestCheckLine:
    def test_valid_todo_passes(self):
        from scripts.checks.todo_format import TodoFormat
        checker = TodoFormat(stage="pre-commit")
        report = CheckReport(stage="pre-commit")
        checker._check_line(report, Path("src/foo.ts"), 10, "// TODO(LQ-216): do the thing")
        assert report.passed

    def test_valid_fixme_passes(self):
        from scripts.checks.todo_format import TodoFormat
        checker = TodoFormat(stage="pre-commit")
        report = CheckReport(stage="pre-commit")
        checker._check_line(report, Path("src/bar.ts"), 5, "# FIXME(LQ-300): urgent bug")
        assert report.passed

    def test_bare_todo_fails(self):
        from scripts.checks.todo_format import TodoFormat
        checker = TodoFormat(stage="pre-commit")
        report = CheckReport(stage="pre-commit")
        checker._check_line(report, Path("src/bad.ts"), 3, "// TODO: do something")
        assert not report.passed
        assert len(report.findings) == 1
        f = report.findings[0]
        assert f.file == "src/bad.ts"
        assert f.line == 3
        assert "LQ-NNN backlink" in f.message

    def test_bare_fixme_fails(self):
        from scripts.checks.todo_format import TodoFormat
        checker = TodoFormat(stage="pre-commit")
        report = CheckReport(stage="pre-commit")
        checker._check_line(report, Path("scripts/bad.py"), 7, "# FIXME: urgent")
        assert not report.passed

    def test_line_without_todo_or_fixme_passes(self):
        from scripts.checks.todo_format import TodoFormat
        checker = TodoFormat(stage="pre-commit")
        report = CheckReport(stage="pre-commit")
        checker._check_line(report, Path("src/normal.ts"), 1, "const x = 42;")
        assert report.passed
        assert len(report.findings) == 0

    def test_python_comment_style(self):
        from scripts.checks.todo_format import TodoFormat
        checker = TodoFormat(stage="pre-commit")
        report = CheckReport(stage="pre-commit")
        checker._check_line(report, Path("scripts/test.py"), 2, "# TODO(LQ-216): python style")
        assert report.passed

    def test_js_ts_comment_style(self):
        from scripts.checks.todo_format import TodoFormat
        checker = TodoFormat(stage="pre-commit")
        report = CheckReport(stage="pre-commit")
        checker._check_line(report, Path("src/foo.ts"), 4, "// TODO(LQ-216): js style")
        assert report.passed

    def test_extra_todo_after_valid_one(self):
        from scripts.checks.todo_format import TodoFormat
        checker = TodoFormat(stage="pre-commit")
        report = CheckReport(stage="pre-commit")
        checker._check_line(report, Path("src/edge.ts"), 1,
                            "// TODO(LQ-216): valid entry TODO bare trailing")
        assert not report.passed

    def test_only_first_violation_per_line(self):
        from scripts.checks.todo_format import TodoFormat
        checker = TodoFormat(stage="pre-commit")
        report = CheckReport(stage="pre-commit")
        checker._check_line(report, Path("src/multi.ts"), 1,
                            "// TODO: first TODO: second")
        assert not report.passed
        assert len(report.findings) == 1


class TestRunFullTree:
    def test_scans_tracked_files(self, monkeypatch):
        from scripts.checks.todo_format import TodoFormat

        def fake_subprocess_run(args, **kwargs):
            if "ls-files" in args:
                result = MagicMock()
                result.returncode = 0
                result.stdout = "packages/foo/src/index.ts\npackages/foo/src/bar.ts\n"
                result.stderr = ""
                return result
            if "rev-parse" in args:
                result = MagicMock()
                result.returncode = 0
                result.stdout = "/fake/repo"
                result.stderr = ""
                return result
            return subprocess.run(args, **kwargs)

        monkeypatch.setattr(subprocess, "run", fake_subprocess_run)

        read_calls = {}

        def fake_read_text(self, **kwargs):
            read_calls[str(self)] = True
            return "// just normal code\nconst x = 1;\n"

        monkeypatch.setattr(Path, "read_text", fake_read_text)

        checker = TodoFormat(stage="pre-commit")
        report = checker.run()
        assert report.passed
        assert "/fake/repo/packages/foo/src/index.ts" in read_calls
        assert "/fake/repo/packages/foo/src/bar.ts" in read_calls

    def test_skips_generated_dirs(self, monkeypatch):
        from scripts.checks.todo_format import TodoFormat

        def fake_subprocess_run(args, **kwargs):
            if "ls-files" in args:
                result = MagicMock()
                result.returncode = 0
                result.stdout = (
                    "packages/foo/src/real.ts\n"
                    "packages/foo/dist/generated.js\n"
                    "node_modules/pkg/index.js\n"
                    ".turbo/log.txt\n"
                )
                result.stderr = ""
                return result
            if "rev-parse" in args:
                result = MagicMock()
                result.returncode = 0
                result.stdout = "/fake/repo"
                result.stderr = ""
                return result
            return subprocess.run(args, **kwargs)

        monkeypatch.setattr(subprocess, "run", fake_subprocess_run)

        read_calls = {}

        def fake_read_text(self, **kwargs):
            read_calls[str(self)] = True
            return "const x = 1;\n"

        monkeypatch.setattr(Path, "read_text", fake_read_text)

        checker = TodoFormat(stage="pre-commit")
        report = checker.run()
        assert report.passed
        assert "/fake/repo/packages/foo/src/real.ts" in read_calls
        assert "/fake/repo/packages/foo/dist/generated.js" not in read_calls
        assert "/fake/repo/node_modules/pkg/index.js" not in read_calls
        assert "/fake/repo/.turbo/log.txt" not in read_calls

    def test_skips_non_scan_paths(self, monkeypatch):
        from scripts.checks.todo_format import TodoFormat

        def fake_subprocess_run(args, **kwargs):
            if "ls-files" in args:
                result = MagicMock()
                result.returncode = 0
                result.stdout = (
                    "packages/foo/src/real.ts\n"
                    "README.md\n"
                    "packages/foo/package.json\n"
                )
                result.stderr = ""
                return result
            if "rev-parse" in args:
                result = MagicMock()
                result.returncode = 0
                result.stdout = "/fake/repo"
                result.stderr = ""
                return result
            return subprocess.run(args, **kwargs)

        monkeypatch.setattr(subprocess, "run", fake_subprocess_run)

        read_calls = {}

        def fake_read_text(self, **kwargs):
            read_calls[str(self)] = True
            return "const x = 1;\n"

        monkeypatch.setattr(Path, "read_text", fake_read_text)

        checker = TodoFormat(stage="pre-commit")
        report = checker.run()
        assert report.passed
        assert "/fake/repo/packages/foo/src/real.ts" in read_calls
        assert "/fake/repo/README.md" not in read_calls
        assert "/fake/repo/packages/foo/package.json" not in read_calls

    def test_reports_violations(self, monkeypatch):
        from scripts.checks.todo_format import TodoFormat

        def fake_subprocess_run(args, **kwargs):
            if "ls-files" in args:
                result = MagicMock()
                result.returncode = 0
                result.stdout = "packages/foo/src/bad.ts\n"
                result.stderr = ""
                return result
            if "rev-parse" in args:
                result = MagicMock()
                result.returncode = 0
                result.stdout = "/fake/repo"
                result.stderr = ""
                return result
            return subprocess.run(args, **kwargs)

        monkeypatch.setattr(subprocess, "run", fake_subprocess_run)

        def fake_read_text(self, **kwargs):
            return "// TODO: bare todo\nconst x = 1;\n"

        monkeypatch.setattr(Path, "read_text", fake_read_text)

        checker = TodoFormat(stage="pre-commit")
        report = checker.run()
        assert not report.passed
        assert len(report.findings) == 1
        assert report.findings[0].file == "packages/foo/src/bad.ts"
        assert report.findings[0].line == 1

    def test_git_ls_files_failure(self, monkeypatch):
        from scripts.checks.todo_format import TodoFormat

        def fake_subprocess_run(args, **kwargs):
            if "ls-files" in args:
                result = MagicMock()
                result.returncode = 1
                result.stdout = ""
                result.stderr = "fatal: not a git repository"
                return result
            if "rev-parse" in args:
                result = MagicMock()
                result.returncode = 0
                result.stdout = "/fake/repo"
                result.stderr = ""
                return result
            return subprocess.run(args, **kwargs)

        monkeypatch.setattr(subprocess, "run", fake_subprocess_run)

        checker = TodoFormat(stage="pre-commit")
        report = checker.run()
        assert not report.passed
        assert any("Failed to list tracked files" in f.message for f in report.findings)


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "todo_format" in names

    def test_checker_has_correct_stages(self):
        from scripts.checks.todo_format import TodoFormat
        assert "pre-commit" in TodoFormat.stages
        assert "commit-msg" not in TodoFormat.stages
        assert "pre-push" not in TodoFormat.stages

    def test_checker_has_full_tree(self):
        from scripts.checks.todo_format import TodoFormat
        assert getattr(TodoFormat, "full_tree", False) is True
