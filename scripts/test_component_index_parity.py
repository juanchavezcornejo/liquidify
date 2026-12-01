"""Unit tests for scripts/checks/component_index_parity.py · LQ-70B B3."""

from scripts.checks.component_index_parity import ComponentIndexParity, _index_exports


def _setup(tmp_path, components: dict[str, bool], index_body: str):
    """Build a fake react package tree.

    `components` maps dir-name → has_impl (whether to write `<name>.tsx`).
    `index_body` is the literal contents of src/index.ts.
    """
    src = tmp_path / "packages/@liquidify/react/src"
    comp_root = src / "components"
    for name, has_impl in components.items():
        d = comp_root / name
        d.mkdir(parents=True)
        if has_impl:
            (d / f"{name}.tsx").write_text(f"export const {name} = () => null\n")
    src.mkdir(parents=True, exist_ok=True)
    (src / "index.ts").write_text(index_body)


class TestIndexExports:
    def test_value_and_type_clauses(self):
        text = (
            'export { Button } from "./components/button/button"\n'
            'export type { ButtonProps } from "./components/button/button"\n'
        )
        assert _index_exports(text) == {"Button", "ButtonProps"}

    def test_inline_type_qualifier_and_alias(self):
        text = "export { type FooProps, Bar as Baz } from './x'\n"
        assert _index_exports(text) == {"FooProps", "Baz"}

    def test_multiline_clause(self):
        text = "export type {\n  AProps,\n  BProps,\n} from './y'\n"
        assert _index_exports(text) == {"AProps", "BProps"}


class TestParity:
    def test_exported_component_passes(self, monkeypatch, tmp_path):
        _setup(
            tmp_path,
            {"button": True},
            'export { Button } from "./components/button/button"\n'
            'export type { ButtonProps } from "./components/button/button"\n',
        )
        monkeypatch.chdir(tmp_path)
        assert ComponentIndexParity().run([]) == []

    def test_missing_value_export_flagged(self, monkeypatch, tmp_path):
        # The Stepper / L1 case: dir built, barrel never exports it.
        _setup(
            tmp_path,
            {"stepper": True},
            "// barrel forgot the stepper\n",
        )
        monkeypatch.chdir(tmp_path)
        reports = ComponentIndexParity().run([])
        assert any("'Stepper' is not exported" in r.message for r in reports)
        assert all(r.severity == "error" for r in reports)

    def test_missing_props_type_flagged(self, monkeypatch, tmp_path):
        _setup(
            tmp_path,
            {"stepper": True},
            'export { Stepper } from "./components/stepper/stepper"\n',
        )
        monkeypatch.chdir(tmp_path)
        reports = ComponentIndexParity().run([])
        assert len(reports) == 1
        assert "'StepperProps'" in reports[0].message

    def test_kebab_name_pascalised(self, monkeypatch, tmp_path):
        _setup(
            tmp_path,
            {"segmented-control": True},
            'export { SegmentedControl } from "./x"\n'
            'export type { SegmentedControlProps } from "./x"\n',
        )
        monkeypatch.chdir(tmp_path)
        assert ComponentIndexParity().run([]) == []

    def test_dir_without_impl_is_ignored(self, monkeypatch, tmp_path):
        # A bare directory (no <name>.tsx) is not a component — not flagged.
        _setup(tmp_path, {"shared": False}, "// empty barrel\n")
        monkeypatch.chdir(tmp_path)
        assert ComponentIndexParity().run([]) == []

    def test_no_package_layout_is_noop(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        assert ComponentIndexParity().run([]) == []


class TestMetadata:
    def test_name_and_stage(self):
        assert ComponentIndexParity.name == "component_index_parity"
        assert ComponentIndexParity.stage == "pre-push"
        assert ComponentIndexParity.default_severity == "error"


def test_parent_qualified_app_bar_regions(monkeypatch, tmp_path):
    _setup(tmp_path, {"expandable-bar-region": True},
           'export { AppBar } from "./families/app-bar"\nexport type { AppBarExpandableRegionProps } from "./components/expandable-bar-region/expandable-bar-region"')
    monkeypatch.chdir(tmp_path)
    family = tmp_path / "packages/@liquidify/react/src/families/app-bar.ts"
    family.parent.mkdir()
    family.write_text("ExpandableRegion: ExpandableBarRegion,")
    assert ComponentIndexParity().run([]) == []
    family.write_text("ExpandableRegion: AnotherComponent,")
    assert len(ComponentIndexParity().run([])) == 1
