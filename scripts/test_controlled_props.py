"""Unit tests for scripts/checks/controlled_props.py · LQ-702 (ADR-0017)."""
from pathlib import Path

from scripts.checks.controlled_props import ControlledProps

COMP = "packages/@liquidify/react/src/components"
SPEC_CONTROLLED = "## Interaction\ncontrolled: yes\n"

FULL_API = (
    'import { useGlass } from "@liquidify/glass"\n'
    "export interface FieldProps {\n"
    "  readonly value?: string\n"
    "  readonly defaultValue?: string\n"
    "  readonly onChange?: (v: string) => void\n"
    "  readonly ref?: unknown\n"
    "}\n"
    "export const Field = (_: FieldProps) => { useGlass({}); return <input /> }\n"
)


def _run(files: dict[str, str], tmp_path: Path):
    paths = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    return ControlledProps(changed_files=[p for p in paths if p.suffix == ".tsx"], stage="pre-commit").run()


class TestMetadata:
    def test_metadata(self) -> None:
        assert ControlledProps.name == "controlled_props"
        assert ControlledProps.stages == ["pre-commit"]


class TestSkipped:
    def test_no_spec_marker_skips(self, tmp_path: Path) -> None:
        # spec exists but no `controlled: yes` → not value-bearing → skip.
        src = "export const Field = () => <input />\nexport interface FieldProps {}\n"
        assert _run({f"{COMP}/field/field.tsx": src, f"{COMP}/field/spec.md": "## Interaction\nclicks.\n"}, tmp_path).passed


class TestAllowed:
    def test_full_controlled_api_passes(self, tmp_path: Path) -> None:
        files = {f"{COMP}/field/field.tsx": FULL_API, f"{COMP}/field/spec.md": SPEC_CONTROLLED}
        assert _run(files, tmp_path).passed


class TestBanned:
    def test_missing_onchange_and_default_blocked(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            "export interface FieldProps { readonly value?: string; readonly ref?: unknown }\n"
            "export const Field = (_: FieldProps) => { useGlass({}); return <input /> }\n"
        )
        r = _run({f"{COMP}/field/field.tsx": src, f"{COMP}/field/spec.md": SPEC_CONTROLLED}, tmp_path)
        assert not r.passed


class TestUnionPropsAlias:
    # LQ-audit Phase 3: `type <Name>Props = A | B` (discriminated union). The
    # controlled contract is satisfied by the union surface as a whole — the
    # union of the arms' own members (e.g. the charter's value-mode arm carries
    # `value`/`defaultValue`/`onChange`).
    def test_union_alias_with_controlled_arm_passes(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            "export interface FieldValueProps {\n"
            "  readonly value?: string\n"
            "  readonly defaultValue?: string\n"
            "  readonly onChange?: (v: string) => void\n"
            "}\n"
            "export interface FieldCallbackProps {\n"
            "  readonly onIncrement?: () => void\n"
            "}\n"
            "export type FieldProps = FieldValueProps | FieldCallbackProps\n"
            "export const Field = (_: FieldProps) => { useGlass({}); return <input /> }\n"
        )
        r = _run({f"{COMP}/field/field.tsx": src, f"{COMP}/field/spec.md": SPEC_CONTROLLED}, tmp_path)
        assert r.passed, [f.message for f in r.findings]

    def test_union_alias_missing_onchange_everywhere_blocked(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            "export interface FieldValueProps {\n"
            "  readonly value?: string\n"
            "  readonly defaultValue?: string\n"
            "}\n"
            "export interface FieldCallbackProps {\n"
            "  readonly onIncrement?: () => void\n"
            "}\n"
            "export type FieldProps = FieldValueProps | FieldCallbackProps\n"
            "export const Field = (_: FieldProps) => { useGlass({}); return <input /> }\n"
        )
        r = _run({f"{COMP}/field/field.tsx": src, f"{COMP}/field/spec.md": SPEC_CONTROLLED}, tmp_path)
        assert not r.passed


class TestSecondaryAxes:
    def test_complete_secondary_axis_passes(self, tmp_path: Path) -> None:
        src = FULL_API.replace("  readonly ref?", "  readonly sortOrder?: string\n  readonly defaultSortOrder?: string\n  readonly onSortOrderChange?: (v: string) => void\n  readonly ref?")
        spec = SPEC_CONTROLLED + "controlled-axis: sortOrder / defaultSortOrder / onSortOrderChange\n"
        assert _run({f"{COMP}/field/field.tsx": src, f"{COMP}/field/spec.md": spec}, tmp_path).passed

    def test_incomplete_secondary_axis_is_rejected(self, tmp_path: Path) -> None:
        spec = SPEC_CONTROLLED + "controlled-axis: sortOrder / defaultSortOrder / onSortOrderChange\n"
        report = _run({f"{COMP}/field/field.tsx": FULL_API, f"{COMP}/field/spec.md": spec}, tmp_path)
        assert not report.passed
        assert len(report.findings) == 3

    def test_secondary_axis_does_not_require_form_value(self, tmp_path: Path) -> None:
        src = FULL_API.replace("defaultValue", "defaultOpen").replace("value", "open").replace("onChange", "onOpenChange")
        spec = "## Interaction\ncontrolled-axis: open / defaultOpen / onOpenChange\n"
        assert _run({f"{COMP}/field/field.tsx": src, f"{COMP}/field/spec.md": spec}, tmp_path).passed

    def test_primary_contract_cannot_be_bypassed_by_secondary_axis(self, tmp_path: Path) -> None:
        src = FULL_API.replace("defaultValue", "defaultOpen").replace("value", "open").replace("onChange", "onOpenChange")
        spec = SPEC_CONTROLLED + "controlled-axis: open / defaultOpen / onOpenChange\n"
        assert not _run({f"{COMP}/field/field.tsx": src, f"{COMP}/field/spec.md": spec}, tmp_path).passed


    def test_malformed_secondary_axis_is_rejected(self, tmp_path: Path) -> None:
        spec = "## Interaction\ncontrolled-axis: open / defaultOpen\n"
        assert not _run({f"{COMP}/field/field.tsx": FULL_API, f"{COMP}/field/spec.md": spec}, tmp_path).passed

    def test_secondary_axis_names_cannot_repurpose_unrelated_props(self, tmp_path: Path) -> None:
        spec = "## Interaction\ncontrolled-axis: value / ref / onChange\n"
        assert not _run({f"{COMP}/field/field.tsx": FULL_API, f"{COMP}/field/spec.md": spec}, tmp_path).passed
