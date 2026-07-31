"""Unit tests for scripts/checks/css_selector_leakage.py — LQ-audit Phase 4."""
from pathlib import Path

from scripts.checks.css_selector_leakage import (
    CssSelectorLeakage,
    _owner_of,
    _subject_root,
    find_leaks,
)


def _mods(tmp_path: Path, files: dict[str, str]) -> list[Path]:
    d = tmp_path / "components"
    d.mkdir(parents=True, exist_ok=True)
    paths: list[Path] = []
    for name, css in files.items():
        p = d / f"{name}.css"
        p.write_text(css, encoding="utf-8")
        paths.append(p)
    return paths


class TestMetadata:
    def test_metadata(self) -> None:
        assert CssSelectorLeakage.name == "css_selector_leakage"
        assert CssSelectorLeakage.stage == "pre-push"


class TestSubjectResolution:
    def test_subject_is_last_class_of_final_group(self) -> None:
        assert _subject_root(".lq-toggle .lq-icon") == "lq-icon"
        assert _subject_root(".lq-alert .lq-button") == "lq-button"
        # Compound: rightmost class in the final (only) group.
        assert _subject_root(".lq-button.lq-alert-action") == "lq-alert-action"
        # Attribute / pseudo without a class → no subject.
        assert _subject_root('[data-tint="accent"]') is None

    def test_owner_longest_prefix(self) -> None:
        comps = ["disclosure-group", "date-picker", "picker", "toggle"]
        assert _owner_of("lq-picker--wheel", comps) == "picker"
        assert _owner_of("lq-disclosure-group-chevron", comps) == "disclosure-group"
        # Shared-primitive class owned by no component.
        assert _owner_of("lq-glass", comps) is None


class TestLeakage:
    def test_own_selectors_pass(self, tmp_path: Path) -> None:
        mods = _mods(tmp_path, {
            "button": ".lq-button { color: red; }",
            "toggle": ".lq-toggle { color: blue; }",
        })
        assert find_leaks(mods, {}) == []

    def test_shared_primitive_subject_allowed(self, tmp_path: Path) -> None:
        # `.lq-glass` / `.lq-solid` belong to no component (shared layer).
        mods = _mods(tmp_path, {
            "alert": ".lq-alert-accessory .lq-glass { opacity: 1; }",
            "button": ".lq-button { color: red; }",
        })
        assert find_leaks(mods, {}) == []

    def test_ancestor_context_ignored(self, tmp_path: Path) -> None:
        # Icon rule scoped under a Toggle: subject is `.lq-icon` (own), not leakage.
        mods = _mods(tmp_path, {
            "icon": ".lq-toggle[data-variant] .lq-icon { width: 1rem; }",
            "toggle": ".lq-toggle { color: blue; }",
        })
        assert find_leaks(mods, {}) == []

    def test_foreign_subject_flagged(self, tmp_path: Path) -> None:
        mods = _mods(tmp_path, {
            "segmented-control": ".lq-segmented-control-indicator .lq-toggle-coat { opacity: 0; }",
            "toggle": ".lq-toggle-coat { opacity: 1; }",
        })
        leaks = find_leaks(mods, {})  # no declared dependency
        assert len(leaks) == 1
        assert "toggle" in leaks[0].message

    def test_declared_dependency_allowed(self, tmp_path: Path) -> None:
        mods = _mods(tmp_path, {
            "segmented-control": ".lq-segmented-control-indicator .lq-toggle-coat { opacity: 0; }",
            "toggle": ".lq-toggle-coat { opacity: 1; }",
        })
        leaks = find_leaks(mods, {"segmented-control": ["toggle"]})
        assert leaks == []

    def test_comments_and_imports_ignored(self, tmp_path: Path) -> None:
        mods = _mods(tmp_path, {
            "button": '@import "../shared.css";\n/* mentions .lq-toggle in prose */\n.lq-button { color: red; }',
            "toggle": ".lq-toggle { color: blue; }",
        })
        assert find_leaks(mods, {}) == []


class TestDeletedModules:
    """A pre-push changed-file list carries DELETIONS as well as edits.

    `git diff --name-only <remote>..<local>` — what the pre-push hook feeds the
    orchestrator — names a module that the branch removed, so the checker is
    handed a path that is not on disk. Reading it must not crash the gate.
    """

    def test_deleted_module_in_the_changed_set_is_skipped(self, tmp_path: Path) -> None:
        mods = _mods(tmp_path, {"button": ".lq-button { color: red; }"})
        removed = mods[0].parent / "combobox.css"  # never written: the branch deleted it
        assert find_leaks([*mods, removed], {}) == []

    def test_a_changed_set_of_only_deletions_is_skipped(self, tmp_path: Path) -> None:
        d = tmp_path / "components"
        d.mkdir(parents=True, exist_ok=True)
        assert find_leaks([d / "combobox.css", d / "search-field.css"], {}) == []


class TestRealModules:
    def test_committed_modules_have_no_leakage(self) -> None:
        # The generated tree in the repo must be clean.
        assert CssSelectorLeakage().run([]) == []
