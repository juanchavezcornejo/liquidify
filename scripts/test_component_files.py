"""Unit tests for scripts/checks/component_files.py."""

from pathlib import Path

from scripts.checks.component_files import (
    ALLOWED_SIBLINGS,
    COMPONENT_ROOTS,
    DRAFT_ONLY_FILES,
    REQUIRED_FILES,
    ComponentFiles,
)


def _make_component(comp_root, name, files):
    import os
    comp_dir = comp_root / name
    comp_dir.mkdir(parents=True)
    for f in files:
        (comp_dir / f).write_text("")
    return comp_dir


class TestConstants:
    def test_required_files_count(self):
        assert len(REQUIRED_FILES) == 5

    def test_required_files_canonical_set(self):
        assert set(REQUIRED_FILES) == {
            "spec.md",
            "{name}.tsx",
            "{name}.test.tsx",
            "{name}.stories.tsx",
            "{name}.e2e.spec.ts",
        }

    def test_required_files_spec_literal(self):
        assert "spec.md" in REQUIRED_FILES
        assert "{" not in "spec.md"

    def test_required_files_all_templates_use_name(self):
        for entry in REQUIRED_FILES:
            if "{" in entry:
                assert "{name}" in entry

    def test_component_roots_not_empty(self):
        assert len(COMPONENT_ROOTS) > 0


class TestCleanScenarios:
    def test_no_components_dir_passes(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) == 0

    def test_valid_component_passes(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        _make_component(comp_root, "Button", [
            "spec.md", "Button.tsx", "Button.test.tsx",
            "Button.stories.tsx", "Button.e2e.spec.ts",
        ])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) == 0

    def test_multiple_valid_components_pass(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        for name in ("Button", "Slider", "Toggle"):
            _make_component(comp_root, name, [
                "spec.md", f"{name}.tsx", f"{name}.test.tsx",
                f"{name}.stories.tsx", f"{name}.e2e.spec.ts",
            ])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) == 0


class TestMissingFiles:
    def test_missing_e2e(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        _make_component(comp_root, "Button", [
            "spec.md", "Button.tsx", "Button.test.tsx", "Button.stories.tsx",
        ])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) > 0

    def test_missing_spec(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        _make_component(comp_root, "Button", [
            "Button.tsx", "Button.test.tsx", "Button.stories.tsx",
            "Button.e2e.spec.ts",
        ])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) > 0

    def test_only_one_file(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        _make_component(comp_root, "Button", ["Button.tsx"])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) > 0

    def test_empty_component_dir(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        (comp_root / "Empty").mkdir(parents=True)
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) > 0


class TestDraftAndSiblings:
    def test_spec_lock_is_allowed_sibling(self):
        assert "spec.lock" in ALLOWED_SIBLINGS

    def test_draft_only_recognises_spec_md(self):
        assert "spec.md" in DRAFT_ONLY_FILES

    def test_draft_component_with_only_spec_passes(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        _make_component(comp_root, "Button", ["spec.md"])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) == 0

    def test_draft_with_spec_lock_sibling_passes(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        _make_component(comp_root, "Button", ["spec.md", "spec.lock"])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) == 0

    def test_full_scaffold_with_spec_lock_sibling_passes(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        _make_component(comp_root, "Button", [
            "spec.md", "spec.lock", "Button.tsx", "Button.test.tsx",
            "Button.stories.tsx", "Button.e2e.spec.ts",
        ])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) == 0

    def test_partial_scaffold_with_spec_and_one_other_still_errors(self, monkeypatch, tmp_path):
        # Spec + tsx but missing tests/stories/e2e — not draft, must error.
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        _make_component(comp_root, "Button", ["spec.md", "Button.tsx"])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) > 0


class TestExtraFiles:
    def test_extra_file(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        _make_component(comp_root, "Button", [
            "spec.md", "Button.tsx", "Button.test.tsx",
            "Button.stories.tsx", "Button.e2e.spec.ts",
            "Button.css",
        ])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) > 0

    def test_extra_and_missing(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        _make_component(comp_root, "Button", [
            "spec.md", "Button.tsx", "Button.test.tsx",
            "Button.css", "utils.ts",
        ])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) > 0


class TestFileInRoot:
    def test_file_in_components_root(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        comp_root.mkdir(parents=True)
        (comp_root / "index.ts").write_text("")
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) > 0


class TestWrongName:
    def test_files_with_wrong_component_name(self, monkeypatch, tmp_path):
        comp_root = tmp_path / "packages/@liquidify/react/src/components"
        _make_component(comp_root, "Button", [
            "spec.md", "Card.tsx", "Card.test.tsx",
            "Card.stories.tsx", "Card.e2e.spec.ts",
        ])
        monkeypatch.chdir(tmp_path)
        checker = ComponentFiles()
        reports = checker.run([])
        assert len(reports) > 0


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        discover_checkers()
        from scripts.checks._base import REGISTRY
        assert "component_files" in REGISTRY

    def test_checker_stage(self):
        assert ComponentFiles.stage == "pre-commit"
