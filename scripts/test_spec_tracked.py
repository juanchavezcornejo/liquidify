"""Unit tests for scripts/checks/spec_tracked.py (A4 / F-7)."""

from pathlib import Path

import pytest

from scripts.checks import spec_tracked as mod
from scripts.checks.spec_tracked import SpecTracked

ROOT = "packages/@liquidify/react/src/components"


def _make_component(tmp_path: Path, name: str, files: list[str]) -> Path:
    comp = tmp_path / ROOT / name
    comp.mkdir(parents=True)
    for f in files:
        (comp / f).write_text("x")
    return comp


def _run(tmp_path, monkeypatch, name, wd_files, tracked):
    _make_component(tmp_path, name, wd_files)
    monkeypatch.chdir(tmp_path)
    monkeypatch.setattr(mod, "_tracked_files", lambda: set(tracked))
    return SpecTracked(changed_files=[], stage="pre-commit").run([])


def test_fully_tracked_component_passes(tmp_path, monkeypatch):
    files = ["toggle.tsx", "spec.md", "spec.lock"]
    tracked = [f"{ROOT}/toggle/{f}" for f in files]
    assert _run(tmp_path, monkeypatch, "toggle", files, tracked) == []


def test_untracked_spec_md_is_flagged(tmp_path, monkeypatch):
    files = ["toggle.tsx", "spec.md", "spec.lock"]
    tracked = [f"{ROOT}/toggle/toggle.tsx", f"{ROOT}/toggle/spec.lock"]
    reports = _run(tmp_path, monkeypatch, "toggle", files, tracked)
    assert len(reports) == 1
    assert "spec.md" in reports[0].message
    assert reports[0].severity == "error"


def test_untracked_spec_lock_is_flagged(tmp_path, monkeypatch):
    files = ["toggle.tsx", "spec.md", "spec.lock"]
    tracked = [f"{ROOT}/toggle/toggle.tsx", f"{ROOT}/toggle/spec.md"]
    reports = _run(tmp_path, monkeypatch, "toggle", files, tracked)
    assert len(reports) == 1
    assert "spec.lock" in reports[0].message


def test_both_untracked_yields_two_findings(tmp_path, monkeypatch):
    files = ["toggle.tsx", "spec.md", "spec.lock"]
    tracked = [f"{ROOT}/toggle/toggle.tsx"]
    reports = _run(tmp_path, monkeypatch, "toggle", files, tracked)
    assert len(reports) == 2


def test_draft_dir_without_tracked_tsx_is_skipped(tmp_path, monkeypatch):
    # Spec authored, scaffold not yet run: tsx not tracked → no obligation.
    files = ["spec.md"]
    reports = _run(tmp_path, monkeypatch, "toggle", files, tracked=[])
    assert reports == []


def test_real_tree_passes():
    # The committed components must all carry tracked specs today.
    repo_root = Path(__file__).resolve().parent.parent
    import os
    cwd = os.getcwd()
    try:
        os.chdir(repo_root)
        reports = SpecTracked(changed_files=[], stage="pre-commit").run([])
    finally:
        os.chdir(cwd)
    assert reports == [], [r.message for r in reports]
