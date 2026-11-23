"""Unit tests for scripts/checks/story_sections.py · LQ-702 (ADR-0018)."""
from pathlib import Path

from scripts.checks.story_sections import StorySections

COMP = "packages/@liquidify/react/src/components"


def _run(files: dict[str, str], tmp_path: Path):
    paths = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    return StorySections(changed_files=paths, stage="pre-commit").run()


def _story(title: str, section: str) -> str:
    return (
        'import { StoryBlock } from "../../story-kit"\n'
        f'const meta = {{ title: "{title}" }}\n'
        "export default meta\n"
        f'export const D = {{ render: () => <StoryBlock title="{section}" details="x">x</StoryBlock> }}\n'
    )


class TestMetadata:
    def test_metadata(self) -> None:
        assert StorySections.name == "story_sections"
        assert StorySections.stages == ["pre-commit"]


class TestAllowed:
    def test_valid_category_and_section_passes(self, tmp_path: Path) -> None:
        assert _run({f"{COMP}/toggle/toggle.stories.tsx": _story("Controls/Toggle", "Sizes")}, tmp_path).passed

    def test_audit_regression_sections_keep_their_existing_titles(self, tmp_path: Path) -> None:
        for section in [
            "Caller action labels", "Segmented browser measurements", "Controlled requests",
            "Segmented pointer ownership", "Toggle request boundaries", "Pointer editing",
            "DatePicker bounds", "ColorPicker controlled requests",
        ]:
            assert _run({f"{COMP}/slider/slider.stories.tsx": _story("Controls/Slider", section)}, tmp_path).passed


    def test_composed_category_keeps_section_contract(self, tmp_path: Path) -> None:
        assert _run({f"{COMP}/heading/heading.stories.tsx": _story("Composed/Heading", "Content")}, tmp_path).passed
        assert not _run({f"{COMP}/heading/heading.stories.tsx": _story("Composed/Heading", "Bogus")}, tmp_path).passed


class TestBanned:
    def test_bad_category_blocked(self, tmp_path: Path) -> None:
        assert not _run({f"{COMP}/toggle/toggle.stories.tsx": _story("Components/Toggle", "Sizes")}, tmp_path).passed

    def test_off_vocabulary_section_blocked(self, tmp_path: Path) -> None:
        assert not _run({f"{COMP}/toggle/toggle.stories.tsx": _story("Controls/Toggle", "Bogus")}, tmp_path).passed
