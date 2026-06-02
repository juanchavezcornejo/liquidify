"""Unit tests for scripts/checks/tdd_ordering.py.

Builds throwaway git repos in tmp_path so the checker exercises real
``git log`` / ``git cat-file`` calls — the order-of-add invariant only
exists in commit history, so simulating it with mocks would hide bugs
in the SHA / index parsing.
"""

from __future__ import annotations

import os
import subprocess
from pathlib import Path

import pytest

from scripts.checks.tdd_ordering import (
    COMPONENT_ROOT,
    TddOrdering,
    _added_index_by_path,
    _resolve_base,
)


def _git(repo: Path, *args: str, check: bool = True) -> str:
    proc = subprocess.run(
        ["git", *args],
        cwd=repo,
        capture_output=True,
        text=True,
        check=check,
    )
    return proc.stdout


def _init_repo(tmp_path: Path) -> Path:
    repo = tmp_path / "repo"
    repo.mkdir()
    _git(repo, "init", "-q", "-b", "main")
    _git(repo, "config", "user.email", "t@t")
    _git(repo, "config", "user.name", "t")
    (repo / "README.md").write_text("base\n")
    _git(repo, "add", "README.md")
    _git(repo, "commit", "-q", "-m", "base")
    _git(repo, "checkout", "-q", "-b", "feat")
    return repo


def _write(repo: Path, rel: str, content: str = "x\n") -> None:
    p = repo / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content)


def _commit(repo: Path, paths: list[str], msg: str) -> None:
    for p in paths:
        _git(repo, "add", p)
    _git(repo, "commit", "-q", "-m", msg)


def _run(repo: Path, monkeypatch: pytest.MonkeyPatch) -> list:
    monkeypatch.chdir(repo)
    monkeypatch.setenv("LQ_TDD_BASE_REF", "main")
    checker = TddOrdering(changed_files=[], stage="pre-push")
    return checker.run([])


def _impl_path(name: str) -> str:
    return f"{COMPONENT_ROOT}/{name}/{name}.tsx"


def _test_path(name: str) -> str:
    return f"{COMPONENT_ROOT}/{name}/{name}.test.tsx"


class TestResolveBase:
    def test_env_override(self, tmp_path, monkeypatch):
        repo = _init_repo(tmp_path)
        _write(repo, "branch.txt", "x")
        _commit(repo, ["branch.txt"], "advance feat")
        monkeypatch.chdir(repo)
        monkeypatch.setenv("LQ_TDD_BASE_REF", "main")
        base = _resolve_base()
        main_sha = subprocess.run(
            ["git", "rev-parse", "main"],
            cwd=repo, capture_output=True, text=True, check=True,
        ).stdout.strip()
        assert base == main_sha

    def test_no_history_returns_none(self, tmp_path, monkeypatch):
        monkeypatch.chdir(tmp_path)
        monkeypatch.delenv("LQ_TDD_BASE_REF", raising=False)
        assert _resolve_base() is None


class TestAddedIndex:
    def test_indexes_chronological(self, tmp_path, monkeypatch):
        repo = _init_repo(tmp_path)
        _write(repo, "a.txt", "1")
        _commit(repo, ["a.txt"], "c0")
        _write(repo, "b.txt", "1")
        _commit(repo, ["b.txt"], "c1")
        monkeypatch.chdir(repo)
        base = subprocess.run(
            ["git", "rev-parse", "main"],
            cwd=repo, capture_output=True, text=True, check=True,
        ).stdout.strip()
        idx = _added_index_by_path(base)
        assert idx["a.txt"] == 0
        assert idx["b.txt"] == 1


class TestCheckerRun:
    def test_test_first_then_impl_passes(self, tmp_path, monkeypatch):
        repo = _init_repo(tmp_path)
        name = "Button"
        _write(repo, _test_path(name), "// test\n")
        _commit(repo, [_test_path(name)], "test: button")
        _write(repo, _impl_path(name), "// impl\n")
        _commit(repo, [_impl_path(name)], "impl: button")
        reports = _run(repo, monkeypatch)
        assert reports == []

    def test_impl_first_then_test_fails(self, tmp_path, monkeypatch):
        repo = _init_repo(tmp_path)
        name = "Button"
        _write(repo, _impl_path(name), "// impl\n")
        _commit(repo, [_impl_path(name)], "impl: button")
        _write(repo, _test_path(name), "// test\n")
        _commit(repo, [_test_path(name)], "test: button")
        reports = _run(repo, monkeypatch)
        assert len(reports) == 1
        assert reports[0].severity == "error"
        assert "AFTER impl" in reports[0].message

    def test_same_commit_passes(self, tmp_path, monkeypatch):
        repo = _init_repo(tmp_path)
        name = "Button"
        _write(repo, _test_path(name), "// test\n")
        _write(repo, _impl_path(name), "// impl\n")
        _commit(repo, [_test_path(name), _impl_path(name)], "scaffold: button")
        reports = _run(repo, monkeypatch)
        assert reports == []

    def test_impl_without_any_test_fails(self, tmp_path, monkeypatch):
        repo = _init_repo(tmp_path)
        name = "Button"
        _write(repo, _impl_path(name), "// impl\n")
        _commit(repo, [_impl_path(name)], "impl: button")
        reports = _run(repo, monkeypatch)
        assert len(reports) == 1
        assert "was not" in reports[0].message

    def test_test_preexisting_at_base_passes(self, tmp_path, monkeypatch):
        repo = _init_repo(tmp_path)
        name = "Button"
        _git(repo, "checkout", "-q", "main")
        _write(repo, _test_path(name), "// test\n")
        _commit(repo, [_test_path(name)], "test: button on main")
        _git(repo, "checkout", "-q", "feat")
        _git(repo, "merge", "-q", "main", "-m", "merge")
        _write(repo, _impl_path(name), "// impl\n")
        _commit(repo, [_impl_path(name)], "impl: button")
        reports = _run(repo, monkeypatch)
        assert reports == []

    def test_no_branch_diff_skips(self, tmp_path, monkeypatch):
        repo = _init_repo(tmp_path)
        reports = _run(repo, monkeypatch)
        assert reports == []

    def test_non_component_changes_ignored(self, tmp_path, monkeypatch):
        repo = _init_repo(tmp_path)
        _write(repo, "scripts/foo.py", "x")
        _commit(repo, ["scripts/foo.py"], "tool")
        reports = _run(repo, monkeypatch)
        assert reports == []

    def test_multiple_components_independent(self, tmp_path, monkeypatch):
        repo = _init_repo(tmp_path)
        _write(repo, _test_path("Foo"), "")
        _commit(repo, [_test_path("Foo")], "test: foo")
        _write(repo, _impl_path("Foo"), "")
        _commit(repo, [_impl_path("Foo")], "impl: foo")
        _write(repo, _impl_path("Bar"), "")
        _commit(repo, [_impl_path("Bar")], "impl: bar (no test)")
        reports = _run(repo, monkeypatch)
        assert len(reports) == 1
        assert "Bar" in reports[0].message
