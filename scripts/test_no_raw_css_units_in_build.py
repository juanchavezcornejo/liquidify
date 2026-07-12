"""Unit tests for scripts/checks/no_raw_css_units_in_build.py (LQ-324).

The checker scans the *emitted* token CSS for raw px / em / pt.
These tests redirect BUILD_GLOB_ROOT to a pytest tmp_path tree and
assert each unit family produces a finding with a useful fix hint.
"""

from pathlib import Path

import pytest

from scripts.checks import no_raw_css_units_in_build as mod
from scripts.checks.no_raw_css_units_in_build import NoRawCssUnitsInBuild


def _run(tmp_root: Path) -> list:
    checker = NoRawCssUnitsInBuild(changed_files=[], stage="pre-commit")
    return checker.run([])


@pytest.fixture
def fake_build(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Point the checker at an isolated build/web tree under tmp_path."""
    root = tmp_path / "build" / "web"
    root.mkdir(parents=True)
    monkeypatch.setattr(mod, "BUILD_GLOB_ROOT", root)
    return root


class TestCleanBuild:
    def test_rem_only_passes(self, fake_build: Path):
        (fake_build / "variables.css").write_text(
            ":root { --lq-space-8: 0.5rem; --lq-radius-4: 0.25rem; }\n"
        )
        assert _run(fake_build) == []

    def test_unitless_passes(self, fake_build: Path):
        (fake_build / "variables.css").write_text(
            ":root { --lq-font-weight-bold: 700; --lq-z-modal: 1000; }\n"
        )
        assert _run(fake_build) == []


class TestMissingBuild:
    def test_missing_build_dir_fails_not_warns(
        self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
    ):
        # P0.B3 (A's corroborating half): several tokens build-output tests
        # `return` a bare warning when the built CSS is missing — a partially
        # failed or never-run build stays green instead of blocking the gate.
        # This checker's whole purpose is asserting the EMITTED CSS is
        # ADR-0003-clean; if there's no emitted CSS to scan, it cannot have
        # verified that, so it must fail (error), not silently pass/warn.
        absent = tmp_path / "does-not-exist" / "build" / "web"
        monkeypatch.setattr(mod, "BUILD_GLOB_ROOT", absent)
        reports = _run(absent)
        assert len(reports) == 1
        assert reports[0].severity == "error"
        assert "not present" in reports[0].message


class TestRawUnitsDetected:
    def test_raw_px_fails(self, fake_build: Path):
        (fake_build / "variables.css").write_text(
            ":root { --lq-leak: 8px; }\n"
        )
        reports = _run(fake_build)
        assert len(reports) == 1
        r = reports[0]
        assert r.severity == "error"
        assert "8px" in r.message
        assert "rem-only" in r.message

    def test_raw_em_fails(self, fake_build: Path):
        (fake_build / "variables.css").write_text(
            ":root { --lq-leak: 1.5em; }\n"
        )
        reports = _run(fake_build)
        assert len(reports) == 1
        assert "1.5em" in reports[0].message
        assert "em is banned" in reports[0].message

    def test_raw_pt_fails(self, fake_build: Path):
        """F2 — pt is source-only and must not survive into emitted CSS."""
        (fake_build / "variables.css").write_text(
            ":root { --lq-leak: 13pt; }\n"
        )
        reports = _run(fake_build)
        assert len(reports) == 1
        r = reports[0]
        assert "13pt" in r.message
        assert "source-only" in r.message
        assert "pt-to-rem" in r.fix

    def test_multi_unit_leak_reports_each(self, fake_build: Path):
        (fake_build / "variables.css").write_text(
            ":root {\n"
            "  --lq-a: 8px;\n"
            "  --lq-b: 1.5em;\n"
            "  --lq-c: 13pt;\n"
            "}\n"
        )
        reports = _run(fake_build)
        # 3 findings, one per unit family, with stable line numbers.
        assert len(reports) == 3
        assert {r.line for r in reports} == {2, 3, 4}

    def test_nested_variant_dirs_scanned(self, fake_build: Path):
        (fake_build / "macos").mkdir()
        (fake_build / "macos" / "variables.css").write_text(
            ":root { --lq-leak: 16px; }\n"
        )
        reports = _run(fake_build)
        assert len(reports) == 1
        assert reports[0].file is not None
        assert "macos" in str(reports[0].file)
