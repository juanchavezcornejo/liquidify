"""Unit tests for scripts/checks/spec_impl_drift.py · LQ-70B B2."""

from pathlib import Path

from scripts.checks.spec_impl_drift import SpecImplDrift, _spec_declared_base

REPO_ROOT = Path(__file__).resolve().parent.parent


def _component(tmp_path, name, spec, impl):
    d = tmp_path / "packages/@liquidify/react/src/components" / name
    d.mkdir(parents=True)
    (d / "spec.md").write_text(spec)
    (d / f"{name}.tsx").write_text(impl)
    # a sibling props base module the impl can import from
    return d


class TestSpecExtractor:
    def test_plain_extends(self):
        assert _spec_declared_base("SliderProps extends ControlProps", "Slider") == "ControlProps"

    def test_backticked_extends(self):
        assert _spec_declared_base("`SliderProps` extends `ControlProps`", "Slider") == "ControlProps"

    def test_omit_wrapper(self):
        assert _spec_declared_base("SegmentedControlProps extends Omit<SizedControlProps, 'tint'>", "SegmentedControl") == "SizedControlProps"

    def test_no_base(self):
        assert _spec_declared_base("ToggleProps is a switch", "Toggle") is None


class TestRun:
    def test_direct_base_match_passes(self, monkeypatch, tmp_path):
        _component(
            tmp_path, "stepper",
            "## Anatomy\nStepperProps extends ControlProps.\n",
            "interface StepperProps extends ControlProps { value?: number }\n",
        )
        monkeypatch.chdir(tmp_path)
        assert SpecImplDrift().run([]) == []

    def test_transitive_base_match_passes(self, monkeypatch, tmp_path):
        # spec says ControlProps; impl extends TintableControlProps which is-a ControlProps.
        _component(
            tmp_path, "slider",
            "## Anatomy\nSliderProps extends `ControlProps`.\n",
            "interface TintableControlProps extends ControlProps { tint?: string }\n"
            "interface SliderProps extends TintableControlProps { value?: number }\n",
        )
        monkeypatch.chdir(tmp_path)
        assert SpecImplDrift().run([]) == []

    def test_real_drift_flagged(self, monkeypatch, tmp_path):
        # spec claims SizedControlProps; impl extends TintableControlProps (NOT a SizedControlProps).
        _component(
            tmp_path, "slider",
            "## Anatomy\nSliderProps extends SizedControlProps.\n",
            "interface TintableControlProps extends ControlProps { tint?: string }\n"
            "interface SliderProps extends TintableControlProps { value?: number }\n",
        )
        monkeypatch.chdir(tmp_path)
        reports = SpecImplDrift().run([])
        assert len(reports) == 1
        assert "base-class drift" in reports[0].message
        assert reports[0].severity == "warning"

    def test_spec_states_no_base_is_skipped(self, monkeypatch, tmp_path):
        _component(
            tmp_path, "toggle",
            "## Anatomy\nToggle is a switch with a thumb.\n",
            "interface ToggleProps extends TintableControlProps { checked?: boolean }\n",
        )
        monkeypatch.chdir(tmp_path)
        assert SpecImplDrift().run([]) == []


class TestRealTree:
    def test_real_specs_have_no_base_class_drift(self, monkeypatch):
        monkeypatch.chdir(REPO_ROOT)
        reports = SpecImplDrift().run([])
        assert reports == [], [r.message for r in reports]


class TestMetadata:
    def test_name_stage_severity(self):
        assert SpecImplDrift.name == "spec_impl_drift"
        assert SpecImplDrift.stage == "pre-push"
        assert SpecImplDrift.default_severity == "warning"
