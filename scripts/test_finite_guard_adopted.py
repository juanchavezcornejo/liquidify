"""Unit tests for scripts/checks/finite_guard_adopted.py · LQ-70B B12."""

from pathlib import Path

from scripts.checks.finite_guard_adopted import FiniteGuardAdopted

REPO_ROOT = Path(__file__).resolve().parent.parent


def _component(tmp_path, name, body):
    d = tmp_path / "packages/@liquidify/react/src/components" / name
    d.mkdir(parents=True)
    (d / f"{name}.tsx").write_text(body)


GUARD_WITH_IMPORT = (
    'import { clampFinite } from "../../shared/finite"\n'
    "export const C = ({ value }) => clampFinite(value, 0, 1)\n"
    "// residual policy guard stays inline:\n"
    "const ok = Number.isFinite(value)\n"
)

GUARD_NO_IMPORT = (
    "export const C = ({ value }) => (Number.isFinite(value) ? value : 0)\n"
)

NUMERIC_NO_GUARD = (
    # text-field-like: has numeric props but NO finite guard — must not be flagged.
    "interface LineLimit { min: number; max: number }\n"
    "export const C = ({ min, max }: LineLimit) => min + max\n"
)


class TestRun:
    def test_guard_with_import_passes(self, monkeypatch, tmp_path):
        _component(tmp_path, "slider", GUARD_WITH_IMPORT)
        monkeypatch.chdir(tmp_path)
        assert FiniteGuardAdopted().run([]) == []

    def test_guard_without_import_flagged(self, monkeypatch, tmp_path):
        _component(tmp_path, "gauge", GUARD_NO_IMPORT)
        monkeypatch.chdir(tmp_path)
        reports = FiniteGuardAdopted().run([])
        assert len(reports) == 1
        assert reports[0].severity == "error"
        assert "hand-rolls a finite guard" in reports[0].message

    def test_numeric_props_without_guard_not_flagged(self, monkeypatch, tmp_path):
        # The false-positive lock: numeric props alone (no Number.isFinite) are fine.
        _component(tmp_path, "text-field", NUMERIC_NO_GUARD)
        monkeypatch.chdir(tmp_path)
        assert FiniteGuardAdopted().run([]) == []

    def test_no_numeric_component_not_flagged(self, monkeypatch, tmp_path):
        _component(tmp_path, "button", "export const C = () => null\n")
        monkeypatch.chdir(tmp_path)
        assert FiniteGuardAdopted().run([]) == []

    def test_absent_root_is_noop(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        assert FiniteGuardAdopted().run([]) == []


class TestRealTree:
    def test_real_tree_green(self, monkeypatch):
        # Ship-green: slider/stepper/progress carry a residual Number.isFinite AND
        # import the shared util; no other component hand-rolls a guard.
        monkeypatch.chdir(REPO_ROOT)
        assert FiniteGuardAdopted().run([]) == []


class TestMetadata:
    def test_name_stage_severity(self):
        assert FiniteGuardAdopted.name == "finite_guard_adopted"
        assert FiniteGuardAdopted.stage == "pre-commit"
        assert FiniteGuardAdopted.default_severity == "error"
