"""Unit tests for scripts/checks/react_styles_composed_fresh.py — LQ-audit Phase 4."""
from pathlib import Path

import pytest

from scripts import compose_react_styles as gen
from scripts.checks.react_styles_composed_fresh import ReactStylesComposedFresh


class TestGenerator:
    def test_progress_indicator_includes_its_text_label_dependency(self) -> None:
        outputs = gen.build()
        module = outputs[gen.COMPONENTS_DIR / "progress-indicator.css"]
        assert '@import "./text.css";' in module

    def test_partition_recomposes_aggregate_byte_for_byte(self) -> None:
        # The core invariant: the ordered line partition IS the aggregate.
        assert gen.recompose(gen.partition()) == gen.STYLES.read_text(encoding="utf-8")

    def test_boundary_inside_a_rule_is_rejected(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        source = tmp_path / "styles.css"
        source.write_text(".a {\n  color: red;\n}\n.b { color: blue; }\n", encoding="utf-8")
        monkeypatch.setattr(gen, "STYLES", source)
        monkeypatch.setattr(gen, "SECTIONS", [(1, "a"), (3, "b")])
        # Recomposition alone accepts this cut, but emitted modules are invalid.
        with pytest.raises(SystemExit, match="inside a CSS block"):
            gen.build()

    def test_boundary_scanner_ignores_comment_and_string_braces(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        source = tmp_path / "styles.css"
        source.write_text('/* { */\n.a { content: "}\\\"{"; }\n.b { color: blue; }\n', encoding="utf-8")
        monkeypatch.setattr(gen, "STYLES", source)
        monkeypatch.setattr(gen, "SECTIONS", [(1, "a"), (3, "b")])
        gen.build()

    def test_build_emits_shared_plus_component_modules(self) -> None:
        outputs = gen.build()
        assert gen.OUT_DIR / "shared.css" in outputs
        # Every component module imports the shared layer.
        for path, text in outputs.items():
            if path.parent.name == "components":
                assert '@import "../shared.css";' in text


class TestChecker:
    def test_metadata(self) -> None:
        assert ReactStylesComposedFresh.name == "react_styles_composed_fresh"
        assert ReactStylesComposedFresh.stage == "pre-commit"

    def test_committed_tree_is_fresh(self) -> None:
        assert ReactStylesComposedFresh().run([]) == []

    def test_stale_module_flagged(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        stale = tmp_path / "shared.css"
        stale.write_text("actual on disk", encoding="utf-8")
        monkeypatch.setattr(gen, "build", lambda: {stale: "freshly generated"})
        monkeypatch.setattr(gen, "REPO", tmp_path)
        reports = ReactStylesComposedFresh().run([])
        assert len(reports) == 1
        assert "stale" in reports[0].message

    def test_missing_module_flagged(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        missing = tmp_path / "components" / "button.css"
        monkeypatch.setattr(gen, "build", lambda: {missing: "expected"})
        monkeypatch.setattr(gen, "REPO", tmp_path)
        reports = ReactStylesComposedFresh().run([])
        assert len(reports) == 1
        assert "missing" in reports[0].message
