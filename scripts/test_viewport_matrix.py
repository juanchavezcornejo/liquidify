"""Unit tests for scripts/checks/viewport_matrix.py."""

from scripts.checks.viewport_matrix import (
    CANONICAL_VIEWPORTS,
    REQUIRED_PLATFORMS,
    ViewportMatrix,
)

FULL_MATRIX = """## Purpose

A button.

## Platforms

| Platform | sm | md | lg | xl | 2xl |
|----------|----|----|----|----|-----|
| macos    | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios      | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados   | ✓  | ✓  | ✓  | ✓  | ✓   |
"""


def _make_component(tmp_path, name, spec_body):
    comp_dir = tmp_path / "packages/@liquidify/react/src/components" / name
    comp_dir.mkdir(parents=True)
    (comp_dir / "spec.md").write_text(spec_body)
    return comp_dir


class TestConstants:
    def test_canonical_viewports(self):
        assert CANONICAL_VIEWPORTS == ["sm", "md", "lg", "xl", "2xl"]

    def test_required_platforms(self):
        assert set(REQUIRED_PLATFORMS) == {"macos", "ios", "ipados"}


class TestClean:
    def test_no_components_dir_passes(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        assert ViewportMatrix().run([]) == []

    def test_full_matrix_passes(self, monkeypatch, tmp_path):
        _make_component(tmp_path, "Button", FULL_MATRIX)
        monkeypatch.chdir(tmp_path)
        assert ViewportMatrix().run([]) == []

    def test_missing_spec_is_not_this_checkers_failure(self, monkeypatch, tmp_path):
        comp_dir = tmp_path / "packages/@liquidify/react/src/components/Button"
        comp_dir.mkdir(parents=True)
        monkeypatch.chdir(tmp_path)
        assert ViewportMatrix().run([]) == []


class TestRejections:
    def test_missing_platforms_section_rejected(self, monkeypatch, tmp_path):
        _make_component(tmp_path, "Button", "## Purpose\n\nA button.\n")
        monkeypatch.chdir(tmp_path)
        reports = ViewportMatrix().run([])
        assert len(reports) == 1
        assert "Platforms" in reports[0].message

    def test_no_table_rejected(self, monkeypatch, tmp_path):
        _make_component(tmp_path, "Button", "## Platforms\n\nmacOS only, no table.\n")
        monkeypatch.chdir(tmp_path)
        reports = ViewportMatrix().run([])
        assert any("test matrix table" in r.message for r in reports)

    def test_missing_platform_row_rejected(self, monkeypatch, tmp_path):
        body = FULL_MATRIX.replace("| ipados   | ✓  | ✓  | ✓  | ✓  | ✓   |\n", "")
        _make_component(tmp_path, "Button", body)
        monkeypatch.chdir(tmp_path)
        reports = ViewportMatrix().run([])
        assert any("missing a row for platform 'ipados'" in r.message for r in reports)

    def test_empty_cell_rejected(self, monkeypatch, tmp_path):
        body = FULL_MATRIX.replace("| ios      | ✓  | ✓  | ✓  | ✓  | ✓   |", "| ios      | ✓  | -  | ✓  | ✓  | ✓   |")
        _make_component(tmp_path, "Button", body)
        monkeypatch.chdir(tmp_path)
        reports = ViewportMatrix().run([])
        assert any("ios × md is empty" in r.message for r in reports)

    def test_missing_viewport_column_rejected(self, monkeypatch, tmp_path):
        body = FULL_MATRIX.replace(" 2xl |", " |").replace("| ✓   |", "|")
        _make_component(tmp_path, "Button", body)
        monkeypatch.chdir(tmp_path)
        reports = ViewportMatrix().run([])
        assert any("missing viewport column" in r.message and "2xl" in r.message for r in reports)
