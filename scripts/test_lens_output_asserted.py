"""Unit tests for scripts/checks/lens_output_asserted.py · LQ-70B B1 (keystone)."""

from pathlib import Path

import pytest

from scripts.checks.lens_output_asserted import LensOutputAsserted

REPO_ROOT = Path(__file__).resolve().parent.parent
COMPONENT_ROOT = REPO_ROOT / "packages/@liquidify/react/src/components"

LENS_IMPL = "const lens = useLiquidLens(); lens.moveTo(x); // writes --lq-lens-x\n"
GOOD_TEST = (
    "it('repositions on controlled change', () => {\n"
    "  const before = getComputedStyle(el).getPropertyValue('--lq-lens-x')\n"
    "  rerender(<C value={0.8} />)\n"
    "  expect(getComputedStyle(el).getPropertyValue('--lq-lens-x')).not.toBe(before)\n"
    "})\n"
)
ARIA_ONLY_TEST = "it('updates aria', () => { expect(el).toHaveAttribute('aria-checked','true') })\n"


def _make(tmp_path, name, files):
    d = tmp_path / "packages/@liquidify/react/src/components" / name
    d.mkdir(parents=True)
    for fn, content in files.items():
        (d / fn).write_text(content)


class TestGate:
    def test_lens_driven_with_assertion_passes(self, monkeypatch, tmp_path):
        _make(tmp_path, "toggle", {"toggle.tsx": LENS_IMPL, "toggle.test.tsx": GOOD_TEST})
        monkeypatch.chdir(tmp_path)
        assert LensOutputAsserted().run([]) == []

    def test_lens_driven_aria_only_is_flagged(self, monkeypatch, tmp_path):
        _make(tmp_path, "toggle", {"toggle.tsx": LENS_IMPL, "toggle.test.tsx": ARIA_ONLY_TEST})
        monkeypatch.chdir(tmp_path)
        reports = LensOutputAsserted().run([])
        assert len(reports) == 1
        assert "RENDERED lens position" in reports[0].message
        assert reports[0].severity == "warning"

    def test_assertion_in_e2e_also_counts(self, monkeypatch, tmp_path):
        _make(tmp_path, "slider", {"slider.tsx": LENS_IMPL, "slider.e2e.spec.ts": GOOD_TEST})
        monkeypatch.chdir(tmp_path)
        assert LensOutputAsserted().run([]) == []

    def test_non_lens_component_exempt(self, monkeypatch, tmp_path):
        _make(tmp_path, "text-field", {
            "text-field.tsx": "export const TextField = () => <input />\n",
            "text-field.test.tsx": ARIA_ONLY_TEST,
        })
        monkeypatch.chdir(tmp_path)
        assert LensOutputAsserted().run([]) == []

    def test_lens_driven_without_test_file_flagged(self, monkeypatch, tmp_path):
        _make(tmp_path, "toggle", {"toggle.tsx": LENS_IMPL})
        monkeypatch.chdir(tmp_path)
        reports = LensOutputAsserted().run([])
        assert len(reports) == 1
        assert "no test file" in reports[0].message


class TestRealTreeRegressionLock:
    """The four shipped lens components must keep their output assertion.

    This pins Bucket A's L90 fix: deleting the rendered-lens assertion from any
    of these turns THIS pytest red in checks-self-test, before the gate ever
    runs on a PR.
    """

    @pytest.mark.parametrize("name", ["toggle", "slider", "segmented-control", "picker"])
    def test_real_lens_component_asserts_output(self, name):
        comp = COMPONENT_ROOT / name
        impl = (comp / f"{name}.tsx").read_text()
        assert ".moveTo(" in impl and "--lq-lens-x" in impl, f"{name} expected to drive the lens"
        tests = (comp / f"{name}.test.tsx").read_text()
        for sig in ("getPropertyValue", "--lq-lens-x", "rerender"):
            assert sig in tests, f"{name}.test.tsx missing the rendered-lens assertion signal '{sig}'"

    def test_gate_is_green_on_real_tree(self, monkeypatch):
        monkeypatch.chdir(REPO_ROOT)
        assert LensOutputAsserted().run([]) == []


class TestMetadata:
    def test_name_stage_severity(self):
        assert LensOutputAsserted.name == "lens_output_asserted"
        assert LensOutputAsserted.stage == "pre-push"
        assert LensOutputAsserted.default_severity == "warning"
