"""Unit tests for scripts/checks/rtl_pointer_math.py · LQ-70B B10 (lint half)."""

from pathlib import Path

from scripts.checks.rtl_pointer_math import GRANDFATHERED, RtlPointerMath

REPO_ROOT = Path(__file__).resolve().parent.parent


def _impl(tmp_path, name, body):
    d = tmp_path / "packages/@liquidify/react/src/components" / name
    d.mkdir(parents=True)
    (d / f"{name}.tsx").write_text(body)
    return Path("packages/@liquidify/react/src/components") / name / f"{name}.tsx"


class TestRun:
    def test_new_component_physical_math_flagged(self, monkeypatch, tmp_path):
        rel = _impl(tmp_path, "checkbox", "const f = (clientX - rect.left) / width\n")
        monkeypatch.chdir(tmp_path)
        reports = RtlPointerMath().run([rel])
        assert len(reports) == 1
        assert "dir=rtl" in reports[0].message
        assert reports[0].severity == "warning"

    def test_right_minus_clientx_flagged(self, monkeypatch, tmp_path):
        rel = _impl(tmp_path, "checkbox", "const f = rect.right - clientX\n")
        monkeypatch.chdir(tmp_path)
        assert len(RtlPointerMath().run([rel])) == 1

    def test_grandfathered_component_passes(self, monkeypatch, tmp_path):
        rel = _impl(tmp_path, "slider", "const f = (clientX - rect.left) / width\n")
        monkeypatch.chdir(tmp_path)
        assert RtlPointerMath().run([rel]) == []

    def test_flow_relative_math_passes(self, monkeypatch, tmp_path):
        rel = _impl(tmp_path, "checkbox", "const f = (clientX - rect.insetInlineStart) / width\n")
        monkeypatch.chdir(tmp_path)
        assert RtlPointerMath().run([rel]) == []


class TestRealTree:
    def test_real_tree_green(self, monkeypatch):
        monkeypatch.chdir(REPO_ROOT)
        import glob
        files = [Path(f) for f in glob.glob("packages/@liquidify/react/src/components/*/*.tsx")]
        assert RtlPointerMath().run(files) == []


class TestMetadata:
    def test_name_stage_severity(self):
        assert RtlPointerMath.name == "rtl_pointer_math"
        assert RtlPointerMath.stage == "pre-commit"
        assert RtlPointerMath.default_severity == "warning"

    def test_grandfathered_set(self):
        assert GRANDFATHERED == {"picker", "segmented-control", "slider", "toggle"}
