"""Unit tests for scripts/checks/component_sizes.py · LQ-702 (ADR-0020)."""
from pathlib import Path

from scripts.checks.component_sizes import ComponentSizes

COMP = "packages/@liquidify/react/src/components"


def _run(files: dict[str, str], tmp_path: Path):
    paths = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    return ComponentSizes(changed_files=paths, stage="pre-commit").run()


class TestMetadata:
    def test_metadata(self) -> None:
        assert ComponentSizes.name == "component_sizes"
        assert ComponentSizes.stages == ["pre-commit"]


class TestAllowed:
    def test_subset_of_scale_passes(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            'import type { Size } from "../../sizing"\n'
            'export type ToggleSize = Extract<Size, "small" | "regular">\n'
            "export const Toggle = () => { useGlass({}); return <div /> }\n"
        )
        assert _run({f"{COMP}/toggle/toggle.tsx": src}, tmp_path).passed

    def test_no_size_union_passes(self, tmp_path: Path) -> None:
        src = 'import { useGlass } from "@liquidify/glass"\nexport const Card = () => { useGlass({}); return <div /> }\n'
        assert _run({f"{COMP}/card/card.tsx": src}, tmp_path).passed


class TestBanned:
    def test_legacy_sm_md_lg_blocked(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            'export type CardSize = "sm" | "md" | "lg"\n'
            "export const Card = () => { useGlass({}); return <div /> }\n"
        )
        assert not _run({f"{COMP}/card/card.tsx": src}, tmp_path).passed

    def test_inline_size_union_off_scale_blocked(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            'export interface CardProps { readonly size?: "compact" | "regular" }\n'
            "export const Card = (_: CardProps) => { useGlass({}); return <div /> }\n"
        )
        assert not _run({f"{COMP}/card/card.tsx": src}, tmp_path).passed
