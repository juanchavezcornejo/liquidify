"""Unit tests for scripts/checks/themed_style.py · LQ-70B B16."""

from pathlib import Path

from scripts.checks.themed_style import ThemedStyle

REPO_ROOT = Path(__file__).resolve().parent.parent
STORY_KIT = "packages/@liquidify/react/src/story-kit"


def _run(tmp_path: Path, content: str, name: str = "primitives.tsx") -> list:
    d = tmp_path / STORY_KIT
    d.mkdir(parents=True, exist_ok=True)
    p = d / name
    p.write_text(content)
    return ThemedStyle().run([p])


class TestRejections:
    def test_raw_border_rgba_is_flagged(self, tmp_path):
        # The exact L155/L156 case: a raw rgba() on a *border* (not color:).
        reports = _run(tmp_path, 'const s = { border: "1px solid rgba(60,60,67,0.29)" }\n')
        assert len(reports) == 1
        assert reports[0].severity == "error"

    def test_raw_background_hex_is_flagged(self, tmp_path):
        reports = _run(tmp_path, 'const s = { background: "#1c1c1e" }\n')
        assert len(reports) == 1

    def test_raw_box_shadow_color_is_flagged(self, tmp_path):
        reports = _run(tmp_path, 'const s = { boxShadow: "0 1px 2px rgba(0,0,0,0.2)" }\n')
        assert len(reports) == 1


class TestAllowed:
    def test_token_values_pass(self, tmp_path):
        css = (
            'const s = { border: "1px solid var(--lq-color-separator)",'
            ' background: "var(--lq-color-surface)" }\n'
        )
        assert _run(tmp_path, css) == []

    def test_light_dark_stops_pass(self, tmp_path):
        css = 'const s = { background: "light-dark(rgba(0,0,0,.04), rgba(255,255,255,.06))" }\n'
        assert _run(tmp_path, css) == []

    def test_test_file_skipped(self, tmp_path):
        reports = _run(tmp_path, 'expect(s.border).toBe("#000")\n', name="primitives.test.tsx")
        assert reports == []


class TestRealTree:
    def test_real_story_kit_is_clean(self):
        checker = ThemedStyle()
        files = [f for f in (REPO_ROOT / STORY_KIT).glob("*.tsx") if not f.name.endswith(".test.tsx")]
        reports = checker.run(files)
        assert reports == [], [(str(r.file), r.line, r.message) for r in reports]


class TestMetadata:
    def test_name_stage_severity(self):
        assert ThemedStyle.name == "themed_style"
        assert ThemedStyle.stage == "pre-commit"
        assert ThemedStyle.default_severity == "error"

    def test_matches_story_kit(self):
        assert ThemedStyle().matches(Path(f"{STORY_KIT}/primitives.tsx")) is True
        assert ThemedStyle().matches(Path("packages/@liquidify/react/src/components/button/button.tsx")) is False
