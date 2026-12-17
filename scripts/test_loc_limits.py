"""Unit tests for scripts/checks/loc_limits.py · LQ-212."""
from pathlib import Path

import pytest

from scripts.checks.loc_limits import CEILINGS, LocLimits, classify, count_non_blank


def _run(files: list[Path]) -> "object":
    checker = LocLimits(changed_files=files, stage="pre-commit")
    return checker.run()


class TestClassify:
    def test_subagent_md(self) -> None:
        assert classify(Path(".claude/agents/foo.md")) == ("subagent", 60)

    def test_opencode_subagent(self) -> None:
        assert classify(Path(".opencode/agents/bar.md")) == ("subagent", 60)

    def test_command_md(self) -> None:
        assert classify(Path(".claude/commands/x.md")) == ("command", 30)

    def test_readme(self) -> None:
        assert classify(Path("packages/react/README.md")) == ("readme", 25)

    def test_nested_readme_keeps_short_limit(self) -> None:
        assert classify(Path("packages/@liquidify/tokens/src/raw/README.md")) == ("readme", 25)

    def test_other_scope_keeps_short_limit(self) -> None:
        assert classify(Path("packages/@other/lib/README.md")) == ("readme", 25)

    def test_claude_md_root(self) -> None:
        assert classify(Path("CLAUDE.md")) == ("claudemd", 80)

    def test_adr(self) -> None:
        assert classify(Path("docs/adr/0001-hooks.md")) == ("adr", 200)

    def test_unclassified_path(self) -> None:
        assert classify(Path("packages/react/src/index.ts")) is None


class TestCountNonBlank:
    def test_counts_only_non_blank(self, tmp_path: Path) -> None:
        p = tmp_path / "a.md"
        p.write_text("one\n\ntwo\n   \nthree\n")
        assert count_non_blank(p) == 3

    def test_comments_count(self, tmp_path: Path) -> None:
        p = tmp_path / "b.md"
        p.write_text("# comment\n\n```code```\n")
        assert count_non_blank(p) == 2

    def test_missing_file_returns_zero(self, tmp_path: Path) -> None:
        assert count_non_blank(tmp_path / "missing.md") == 0


class TestRun:
    @pytest.mark.parametrize("package", ["tokens", "motion", "glass", "react", "mcp"])
    def test_package_readme_budget(self, package, tmp_path, monkeypatch):
        readme = Path("packages/@liquidify") / package / "README.md"
        monkeypatch.chdir(Path(__file__).resolve().parents[1])
        assert readme.is_file() and _run([readme]).passed
        monkeypatch.chdir(tmp_path)
        readme.parent.mkdir(parents=True)
        readme.write_text("line\n\n" * 150)
        assert _run([readme]).passed
        readme.write_text("line\n" * 151)
        assert not _run([readme]).passed

    def test_under_ceiling_passes(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        agents = tmp_path / ".claude" / "agents"
        agents.mkdir(parents=True)
        target = agents / "tiny.md"
        target.write_text("one\ntwo\n")

        r = _run([Path(".claude/agents/tiny.md")])
        assert r.passed

    def test_over_ceiling_blocks(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        cmds = tmp_path / ".claude" / "commands"
        cmds.mkdir(parents=True)
        target = cmds / "big.md"
        target.write_text("\n".join(f"line {i}" for i in range(40)))

        r = _run([Path(".claude/commands/big.md")])
        assert not r.passed
        assert "max 30 for command" in r.findings[0].message

    def test_unclassified_files_ignored(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        src = tmp_path / "packages" / "react" / "src"
        src.mkdir(parents=True)
        target = src / "index.ts"
        target.write_text("\n".join(f"line {i}" for i in range(500)))

        r = _run([Path("packages/react/src/index.ts")])
        assert r.passed

    def test_message_includes_actual_and_ceiling(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        adr_dir = tmp_path / "docs" / "adr"
        adr_dir.mkdir(parents=True)
        target = adr_dir / "0001-x.md"
        target.write_text("\n".join(f"l{i}" for i in range(250)))

        r = _run([Path("docs/adr/0001-x.md")])
        assert not r.passed
        assert "250 non-blank lines" in r.findings[0].message
        assert "max 200" in r.findings[0].message
        assert "adr" in r.findings[0].message


class TestMetadata:
    def test_checker_name(self) -> None:
        assert LocLimits.name == "loc_limits"

    def test_stage(self) -> None:
        assert LocLimits.stages == ["pre-commit"]

    def test_ceilings_count(self) -> None:
        assert len(CEILINGS) == 5
