"""Unit tests for scripts/checks/browser_floor.py · LQ-70B B6."""

import json
from pathlib import Path

from scripts.checks.browser_floor import (
    MIN_FLOOR,
    BrowserFloor,
    _parse_browserslist,
)

GOOD_BROWSERSLIST = [f"{b} >= {v:g}" for b, v in MIN_FLOOR.items()]
GUARDED_CSS = (
    "textarea { field-sizing: fixed; }\n"
    "@supports (field-sizing: content) {\n  textarea { field-sizing: content; }\n}\n"
)


def _setup(tmp_path, browserslist, styles_css=GUARDED_CSS, glass_css=""):
    (tmp_path / "package.json").write_text(json.dumps({"browserslist": browserslist}))
    sd = tmp_path / "packages/@liquidify/react/src"
    sd.mkdir(parents=True)
    (sd / "styles.css").write_text(styles_css)
    gd = tmp_path / "packages/@liquidify/glass/src"
    gd.mkdir(parents=True)
    (gd / "glass.css").write_text(glass_css)


class TestParse:
    def test_parses_entries(self):
        assert _parse_browserslist(["Safari >= 17.5", "Chrome >= 123"]) == {"Safari": 17.5, "Chrome": 123.0}


class TestFloor:
    def test_at_baseline_passes(self, monkeypatch, tmp_path):
        _setup(tmp_path, GOOD_BROWSERSLIST)
        monkeypatch.chdir(tmp_path)
        assert BrowserFloor().run([]) == []

    def test_above_baseline_passes(self, monkeypatch, tmp_path):
        bl = ["Safari >= 18", "iOS >= 18", "Chrome >= 124", "Edge >= 124", "Firefox >= 125"]
        _setup(tmp_path, bl)
        monkeypatch.chdir(tmp_path)
        assert BrowserFloor().run([]) == []

    def test_lowering_chrome_blocks(self, monkeypatch, tmp_path):
        bl = ["Safari >= 17.5", "iOS >= 17.5", "Chrome >= 120", "Edge >= 123", "Firefox >= 120"]
        _setup(tmp_path, bl)
        monkeypatch.chdir(tmp_path)
        reports = BrowserFloor().run([])
        assert any("lowers 'Chrome' to 120" in r.message for r in reports)
        assert all(r.severity == "error" for r in reports)

    def test_dropping_browser_blocks(self, monkeypatch, tmp_path):
        bl = ["Safari >= 17.5", "iOS >= 17.5", "Chrome >= 123", "Edge >= 123"]  # no Firefox
        _setup(tmp_path, bl)
        monkeypatch.chdir(tmp_path)
        reports = BrowserFloor().run([])
        assert any("drops 'Firefox'" in r.message for r in reports)

    def test_missing_browserslist_blocks(self, monkeypatch, tmp_path):
        (tmp_path / "package.json").write_text(json.dumps({"name": "x"}))
        monkeypatch.chdir(tmp_path)
        reports = BrowserFloor().run([])
        assert any("no `browserslist`" in r.message for r in reports)


class TestAboveFloorFeatures:
    def test_guarded_field_sizing_passes(self, monkeypatch, tmp_path):
        _setup(tmp_path, GOOD_BROWSERSLIST, styles_css=GUARDED_CSS)
        monkeypatch.chdir(tmp_path)
        assert BrowserFloor().run([]) == []

    def test_unguarded_field_sizing_blocks(self, monkeypatch, tmp_path):
        unguarded = "textarea { field-sizing: content; }\n"  # no @supports
        _setup(tmp_path, GOOD_BROWSERSLIST, styles_css=unguarded)
        monkeypatch.chdir(tmp_path)
        reports = BrowserFloor().run([])
        assert any("without its" in r.message and "field-sizing" in r.message for r in reports)


class TestMetadata:
    def test_name_stage_severity(self):
        assert BrowserFloor.name == "browser_floor"
        assert BrowserFloor.stage == "pre-push"
        assert BrowserFloor.default_severity == "error"
