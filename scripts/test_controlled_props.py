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
