"""Unit tests for scripts/checks/component_api.py · LQ-702 (ADR-0018)."""
from pathlib import Path

from scripts.checks.component_api import ComponentApi

COMP = "packages/@liquidify/react/src/components"


def _run(files: dict[str, str], tmp_path: Path):
    paths = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    return ComponentApi(changed_files=paths, stage="pre-commit").run()


GOOD = (
    'import { useGlass } from "@liquidify/glass"\n'
    "export interface ToggleProps { readonly ref?: unknown }\n"
    "export const Toggle = (_: ToggleProps) => { useGlass({}); return <button data-checked /> }\n"
)


class TestMetadata:
    def test_metadata(self) -> None:
        assert ComponentApi.name == "component_api"
        assert ComponentApi.stages == ["pre-commit"]


class TestAllowed:
    def test_well_formed_component_passes(self, tmp_path: Path) -> None:
        assert _run({f"{COMP}/toggle/toggle.tsx": GOOD}, tmp_path).passed

    def test_non_impl_files_ignored(self, tmp_path: Path) -> None:
        assert _run({f"{COMP}/toggle/toggle.stories.tsx": "export const x = 1\n"}, tmp_path).passed


class TestBanned:
    def test_missing_props_export_blocked(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            "interface ToggleProps { readonly ref?: unknown }\n"
            "export const Toggle = (_: ToggleProps) => { useGlass({}); return <button /> }\n"
        )
        assert not _run({f"{COMP}/toggle/toggle.tsx": src}, tmp_path).passed

    def test_missing_ref_blocked(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            "export interface ToggleProps { readonly checked?: boolean }\n"
            "export const Toggle = (_: ToggleProps) => { useGlass({}); return <button /> }\n"
        )
        assert not _run({f"{COMP}/toggle/toggle.tsx": src}, tmp_path).passed

    def test_data_glass_attribute_blocked(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            "export interface ToggleProps { readonly ref?: unknown }\n"
            'export const Toggle = (_: ToggleProps) => { useGlass({}); return <button data-glass-material="x" /> }\n'
        )
        assert not _run({f"{COMP}/toggle/toggle.tsx": src}, tmp_path).passed
