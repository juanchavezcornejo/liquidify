"""Unit tests for scripts/checks/visual_threshold_contract.py (§12 gate table).

`visual_regression.py`'s own docstring documents the enforced screenshot
threshold contract as BOTH `maxDiffPixelRatio <= 0.002 AND maxDiffPixels
<= 50` — but no checker verifies individual `toHaveScreenshot()` call sites
actually set both. This is the checker that closes that gap: every
`toHaveScreenshot(...)` call must set BOTH options.
"""

from pathlib import Path

from scripts.checks.visual_threshold_contract import VisualThresholdContract

REPO_ROOT = Path(__file__).resolve().parent.parent


def _run(tmp_path: Path, content: str, name: str = "widget.e2e.spec.ts") -> list:
    comp_dir = tmp_path / "packages" / "@liquidify" / "react" / "src" / "components" / "widget"
    comp_dir.mkdir(parents=True, exist_ok=True)
    spec = comp_dir / name
    spec.write_text(content)
    return VisualThresholdContract(changed_files=[], stage="pre-commit").run([spec])


def test_both_thresholds_set_passes(tmp_path):
    content = """
    await expect(page).toHaveScreenshot('a.png', {
      maxDiffPixelRatio: 0.002,
      maxDiffPixels: 50,
    })
    """
    assert _run(tmp_path, content) == []


def test_missing_absolute_threshold_is_flagged(tmp_path):
    content = """
    await expect(page).toHaveScreenshot('a.png', {
      maxDiffPixelRatio: 0.005,
    })
    """
    reports = _run(tmp_path, content)
    assert len(reports) == 1
    assert "maxDiffPixels" in reports[0].message
    assert reports[0].severity == "error"


def test_missing_ratio_threshold_is_flagged(tmp_path):
    content = """
    await expect(page).toHaveScreenshot('a.png', {
      maxDiffPixels: 50,
    })
    """
    reports = _run(tmp_path, content)
    assert len(reports) == 1
    assert "maxDiffPixelRatio" in reports[0].message


def test_missing_both_thresholds_is_flagged(tmp_path):
    content = """
    await expect(page).toHaveScreenshot('a.png')
    """
    reports = _run(tmp_path, content)
    assert len(reports) == 1
    assert "maxDiffPixelRatio" in reports[0].message
    assert "maxDiffPixels" in reports[0].message


def test_multiple_calls_each_checked_independently(tmp_path):
    content = """
    await expect(page).toHaveScreenshot('a.png', { maxDiffPixelRatio: 0.002, maxDiffPixels: 50 })
    await expect(page).toHaveScreenshot('b.png', { maxDiffPixelRatio: 0.002 })
    """
    reports = _run(tmp_path, content)
    assert len(reports) == 1
    assert reports[0].line == 3


def test_fix_hint_present(tmp_path):
    content = "await expect(page).toHaveScreenshot('a.png', {})"
    reports = _run(tmp_path, content)
    assert reports[0].fix is not None
    assert "maxDiffPixelRatio" in reports[0].fix
    assert "maxDiffPixels" in reports[0].fix


class TestMetadata:
    def test_name_and_stage(self):
        assert VisualThresholdContract.name == "visual_threshold_contract"
        assert VisualThresholdContract.stage == "pre-commit"
