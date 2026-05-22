"""Unit tests for scripts/checks/loc_limits.py."""
import os
import shutil
import tempfile
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from scripts.checks._base import REGISTRY
from scripts.checks.loc_limits import LocLimits, _classify, _non_blank_lines
from scripts.lib.report import Report, aggregate


@contextmanager
def _repo_root_tempdir() -> Iterator[Path]:
    """Create a temp dir and chdir into it so relative paths mimic repo-root paths."""
    old = os.getcwd()
    tmp = Path(tempfile.mkdtemp())
    try:
        os.chdir(str(tmp))
        yield tmp
    finally:
        os.chdir(old)
        shutil.rmtree(str(tmp), ignore_errors=True)


def _write(path: Path, content: str) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content)
    return path


class TestClassify:
    def test_subagent_patterns(self):
        assert _classify(Path(".claude/agents/test.md")) == ("subagent", 60)
        assert _classify(Path(".opencode/agents/test.md")) == ("subagent", 60)

    def test_command_patterns(self):
        assert _classify(Path(".claude/commands/test.md")) == ("command", 30)
        assert _classify(Path(".opencode/commands/test.md")) == ("command", 30)

    def test_readme_pattern(self):
        assert _classify(Path("packages/core/README.md")) == ("README", 25)
        assert _classify(Path("packages/@liquidify/react/README.md")) == ("README", 25)

    def test_claude_md_pattern(self):
        assert _classify(Path("CLAUDE.md")) == ("CLAUDE.md", 80)

    def test_adr_pattern(self):
        assert _classify(Path("docs/adr/0001-hooks.md")) == ("ADR", 200)

    def test_unclassified(self):
        assert _classify(Path("src/index.ts")) == (None, None)
        assert _classify(Path("scripts/check.py")) == (None, None)
        assert _classify(Path("README.md")) == (None, None)
        assert _classify(Path("packages/core/src/index.ts")) == (None, None)

    def test_exact_claude_md_not_confused_with_adr(self):
        assert _classify(Path("CLAUDE.md")) == ("CLAUDE.md", 80)
        assert _classify(Path("docs/adr/CLAUDE.md")) == ("ADR", 200)


class TestNonBlankLines:
    def test_counts_non_blank_only(self):
        tmp = Path(tempfile.mkdtemp())
        f = _write(tmp / "test.md", "line1\n\nline2\n\n\nline3\n")
        assert _non_blank_lines(f) == 3

    def test_whitespace_only_is_blank(self):
        tmp = Path(tempfile.mkdtemp())
        f = _write(tmp / "test.md", "  line1  \n\n  \nline2\n")
        assert _non_blank_lines(f) == 2

    def test_empty_file_zero(self):
        tmp = Path(tempfile.mkdtemp())
        f = _write(tmp / "test.md", "")
        assert _non_blank_lines(f) == 0

    def test_all_blank_lines_zero(self):
        tmp = Path(tempfile.mkdtemp())
        f = _write(tmp / "test.md", "\n\n\n")
        assert _non_blank_lines(f) == 0

    def test_comments_counted(self):
        tmp = Path(tempfile.mkdtemp())
        f = _write(tmp / "test.md", "<!-- comment -->\n\nreal line\n")
        assert _non_blank_lines(f) == 2

    def test_single_line(self):
        tmp = Path(tempfile.mkdtemp())
        f = _write(tmp / "test.md", "one line\n")
        assert _non_blank_lines(f) == 1


class TestLocLimitsRun:
    def _write_and_check(self, rel_path: str, n_lines: int):
        with _repo_root_tempdir() as tmp:
            f = _write(tmp / rel_path, "\n".join(f"line {i}" for i in range(n_lines)))
            relative = Path(rel_path)
            checker = LocLimits()
            return checker.run([relative])

    def test_over_ceiling_flagged(self):
        reports = self._write_and_check(".claude/commands/test.md", 35)
        assert len(reports) == 1
        assert reports[0].severity == "warning"
        assert "35" in reports[0].message
        assert "30" in reports[0].message
        assert "command" in reports[0].message

    def test_under_ceiling_passes(self):
        reports = self._write_and_check(".claude/commands/test.md", 10)
        assert len(reports) == 0
        assert len(reports) == 0

    def test_exact_ceiling_passes(self):
        reports = self._write_and_check(".claude/commands/test.md", 30)
        assert len(reports) == 0
        assert len(reports) == 0

    def test_subagent_over_ceiling(self):
        reports = self._write_and_check(".claude/agents/test.md", 65)
        assert len(reports) == 1
        assert "65" in reports[0].message
        assert "subagent" in reports[0].message

    def test_claude_md_over_ceiling(self):
        reports = self._write_and_check("CLAUDE.md", 90)
        assert len(reports) == 1
        assert "90" in reports[0].message
        assert "80" in reports[0].message

    def test_adr_over_ceiling(self):
        reports = self._write_and_check("docs/adr/0001.md", 210)
        assert len(reports) == 1
        assert "210" in reports[0].message
        assert "200" in reports[0].message

    def test_readme_over_ceiling(self):
        reports = self._write_and_check("packages/core/README.md", 30)
        assert len(reports) == 1
        assert "30" in reports[0].message
        assert "25" in reports[0].message

    def test_unclassified_file_skipped(self):
        reports = self._write_and_check("src/index.ts", 999)
        assert len(reports) == 0
        assert len(reports) == 0

    def test_nonexistent_file_skipped(self):
        checker = LocLimits()
        reports = checker.run([Path("/nonexistent/file.md")])
        assert len(reports) == 0

    def test_passed_stays_true_for_warnings(self):
        reports = self._write_and_check(".claude/commands/test.md", 35)
        assert len(reports) == 1
        assert aggregate(reports) == 0

    def test_strict_escalates_warning(self):
        reports = self._write_and_check(".claude/commands/test.md", 35)
        assert aggregate(reports, strict=True) == 1

    def test_multiple_over_ceiling_files(self):
        with _repo_root_tempdir() as tmp:
            _write(tmp / ".claude/commands/a.md", "\n".join(f"l{i}" for i in range(35)))
            _write(tmp / ".claude/commands/b.md", "\n".join(f"l{i}" for i in range(40)))
            checker = LocLimits()
            reports = checker.run([Path(".claude/commands/a.md"), Path(".claude/commands/b.md")])
        assert len(reports) == 2

    def test_mixed_over_and_under(self):
        with _repo_root_tempdir() as tmp:
            _write(tmp / ".claude/commands/over.md", "\n".join(f"l{i}" for i in range(35)))
            _write(tmp / ".claude/commands/under.md", "\n".join(f"l{i}" for i in range(5)))
            _write(tmp / ".claude/commands/unclass.ts", "\n".join(f"l{i}" for i in range(999)))
            checker = LocLimits()
            reports = checker.run([
                    Path(".claude/commands/over.md"),
                    Path(".claude/commands/under.md"),
                    Path(".claude/commands/unclass.ts"),
                ])
        assert len(reports) == 1

    def test_no_changed_files_passes(self):
        checker = LocLimits()
        reports = checker.run([])
        assert len(reports) == 0


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        discover_checkers()
        assert "loc_limits" in REGISTRY

    def test_checker_has_correct_stages(self):
        assert LocLimits.stage == "pre-commit"

    def test_checker_severity_is_warning(self):
        assert LocLimits.default_severity == "warning"
