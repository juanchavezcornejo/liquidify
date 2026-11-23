"""Unit tests for scripts/checks/state_baselines.py · LQ-70B B9."""

from pathlib import Path

import pytest

from scripts.checks.state_baselines import (
    GRANDFATHERED,
    REQUIRED_STATES,
    StateBaselines,
)

REPO_ROOT = Path(__file__).resolve().parent.parent


def _component(tmp_path, name):
    d = tmp_path / "packages/@liquidify/react/src/components" / name
    d.mkdir(parents=True)
    (d / f"{name}.tsx").write_text("export const C = () => null\n")


def _baseline(tmp_path, name, arg):
    d = tmp_path / "tests/__screenshots__/packages/@liquidify/react/src/components" / name / f"{name}.e2e.spec.ts/visual"
    d.mkdir(parents=True, exist_ok=True)
    (d / f"{arg}.png").write_bytes(b"\x89PNG")


class TestRun:
    def test_grandfathered_component_passes(self, monkeypatch, tmp_path):
        _component(tmp_path, "toggle")  # grandfathered, no baselines needed
        monkeypatch.chdir(tmp_path)
        assert StateBaselines().run([]) == []

    def test_new_component_without_state_baselines_flagged(self, monkeypatch, tmp_path):
        _component(tmp_path, "checkbox")  # not grandfathered
        monkeypatch.chdir(tmp_path)
        reports = StateBaselines().run([])
        assert len(reports) == 1
        assert "disabled" in reports[0].message and "focused" in reports[0].message
        assert reports[0].severity == "warning"

    def test_new_component_with_state_baselines_passes(self, monkeypatch, tmp_path):
        _component(tmp_path, "checkbox")
        for state in REQUIRED_STATES:
            _baseline(tmp_path, "checkbox", f"checkbox-{state}-md")
        monkeypatch.chdir(tmp_path)
        assert StateBaselines().run([]) == []

    def test_partial_states_flags_only_missing(self, monkeypatch, tmp_path):
        _component(tmp_path, "checkbox")
        _baseline(tmp_path, "checkbox", "checkbox-disabled-md")  # focused still missing
        monkeypatch.chdir(tmp_path)
        reports = StateBaselines().run([])
        assert len(reports) == 1
        assert "focused" in reports[0].message
        assert "disabled" not in reports[0].message


@pytest.mark.parametrize("name", ["code-block", "navigation-stack"])
def test_focus_only_compositions_still_require_focus_proof(monkeypatch, tmp_path, name):
    _component(tmp_path, name)
    monkeypatch.chdir(tmp_path)
    reports = StateBaselines().run([])
    assert len(reports) == 1
    assert "focused" in reports[0].message
    assert "disabled" not in reports[0].message
    _baseline(tmp_path, name, f"{name}-focused")
    assert StateBaselines().run([]) == []


@pytest.mark.parametrize("name", ["code", "heading", "figure"])
def test_semantic_compositions_have_no_interactive_states(monkeypatch, tmp_path, name):
    _component(tmp_path, name)
    monkeypatch.chdir(tmp_path)
    assert StateBaselines().run([]) == []


class TestRealTree:
    def test_real_tree_green(self, monkeypatch):
        monkeypatch.chdir(REPO_ROOT)
        assert StateBaselines().run([]) == []


class TestMetadata:
    def test_name_stage_severity(self):
        assert StateBaselines.name == "state_baselines"
        assert StateBaselines.stage == "pre-push"
        assert StateBaselines.default_severity == "warning"

    def test_grandfathered_covers_the_eight(self):
        assert len(GRANDFATHERED) == 8
