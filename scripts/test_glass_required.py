"""Unit tests for scripts/checks/glass_required.py · LQ-520 (ADR-0014, D3)."""
from pathlib import Path

from scripts.checks.glass_required import GlassRequired


def _run(files: dict[str, str], tmp_path: Path) -> "object":
    paths: list[Path] = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    return GlassRequired(changed_files=paths, stage="pre-commit").run()


COMP = "packages/@liquidify/react/src/components"


class TestMetadata:
    def test_checker_metadata(self) -> None:
        assert GlassRequired.name == "glass_required"
        assert GlassRequired.stages == ["pre-commit"]


class TestBanned:
    def test_component_without_glass_blocked(self, tmp_path: Path) -> None:
        r = _run({f"{COMP}/card/card.tsx": "export const Card = () => <div />\n"}, tmp_path)
        assert not r.passed


class TestAllowed:
    def test_component_importing_useglass_passes(self, tmp_path: Path) -> None:
        r = _run(
            {f"{COMP}/card/card.tsx": 'import { useGlass } from "@liquidify/glass"\nexport const Card = () => null\n'},
            tmp_path,
        )
        assert r.passed

    def test_component_applying_lq_glass_class_passes(self, tmp_path: Path) -> None:
        r = _run({f"{COMP}/card/card.tsx": 'export const Card = () => <div className="lq-glass" />\n'}, tmp_path)
        assert r.passed

    def test_non_impl_files_ignored(self, tmp_path: Path) -> None:
        # tests / stories / e2e are not component impls.
        r = _run(
            {
                f"{COMP}/card/card.test.tsx": "export const x = 1\n",
                f"{COMP}/card/card.stories.tsx": "export const x = 1\n",
            },
            tmp_path,
        )
        assert r.passed

    def test_files_outside_components_ignored(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/react/src/Theme.tsx": "export const Theme = () => null\n"}, tmp_path)
        assert r.passed


class TestNonGlassExemptRegistry:
    """LQ-747 Phase 3 (audit §7): a registered component needs no useGlass call at all."""

    def test_registered_component_with_no_glass_markers_passes(self, tmp_path: Path) -> None:
        r = _run(
            {f"{COMP}/empty-state/empty-state.tsx": "export const EmptyState = () => <section />\n"},
            tmp_path,
        )
        assert r.passed

    def test_unregistered_component_with_no_glass_markers_still_blocked(self, tmp_path: Path) -> None:
        r = _run(
            {f"{COMP}/card/card.tsx": "export const Card = () => <section />\n"},
            tmp_path,
        )
        assert not r.passed

    def test_document_primitives_do_not_require_an_artificial_glass_call(self, tmp_path: Path) -> None:
        names = ("code", "code-block", "figure", "heading", "navigation-stack", "table")
        r = _run({f"{COMP}/{name}/{name}.tsx": "export const Primitive = () => <div />\n" for name in names}, tmp_path)
        assert r.passed
