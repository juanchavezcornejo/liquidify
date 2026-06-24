"""Unit tests for scripts/checks/theme_aware_color.py (ADR-0022, LQ-534)."""

from pathlib import Path

from scripts.checks.theme_aware_color import ThemeAwareColor

REPO_ROOT = Path(__file__).resolve().parent.parent


def _run(tmp_path: Path, content: str, name: str = "Demo.tsx") -> list:
    src = tmp_path / name
    src.write_text(content)
    return ThemeAwareColor(changed_files=[], stage="pre-commit").run([src])


def test_raw_hex_text_color_is_flagged(tmp_path):
    reports = _run(tmp_path, 'const s = { color: "#ffffff" }\n')
    assert len(reports) == 1
    assert "#ffffff" in reports[0].message


def test_raw_rgba_text_color_is_flagged(tmp_path):
    reports = _run(tmp_path, 'const s = { color: "rgba(60,60,67,0.5)", fontSize: "13px" }\n')
    assert len(reports) == 1


def test_light_dark_text_color_passes(tmp_path):
    # Raw literals INSIDE light-dark() are theme-aware and allowed.
    css = 'const s = { color: "light-dark(rgba(0,0,0,0.88), rgba(255,255,255,0.92))" }\n'
    assert _run(tmp_path, css) == []


def test_token_text_color_passes(tmp_path):
    css = 'const s = { color: "var(--lq-color-on-action-primary)" }\n'
    assert _run(tmp_path, css) == []


def test_background_color_and_color_scheme_are_not_text_color(tmp_path):
    # backgroundColor (camelCase) and colorScheme must not be flagged.
    css = 'const s = { backgroundColor: "#ffffff", colorScheme: "dark" }\n'
    assert _run(tmp_path, css) == []


def test_engine_motion_tokens_are_out_of_scope():
    checker = ThemeAwareColor(changed_files=[], stage="pre-commit")
    for name in ("Engine", "Motion", "Tokens"):
        assert checker.matches(Path(f"apps/playground/src/stories/{name}.stories.tsx")) is False
    assert checker.matches(Path("apps/playground/src/lab/GlassPanelStack.tsx")) is True


def test_test_and_generated_files_are_skipped(tmp_path):
    # A literal in a .test.tsx is an assertion fixture, not a rendered colour.
    reports = _run(tmp_path, 'expect(s.color).toBe("#ffffff")\n', name="Demo.test.tsx")
    assert reports == []


def test_story_kit_primitives_are_in_scope():
    # B16: the path-axis widening — primitives.tsx is now scanned for raw color:.
    checker = ThemeAwareColor(changed_files=[], stage="pre-commit")
    assert checker.matches(Path("packages/@liquidify/react/src/story-kit/primitives.tsx")) is True


def test_real_story_kit_is_theme_aware():
    checker = ThemeAwareColor(changed_files=[], stage="pre-commit")
    p = REPO_ROOT / "packages/@liquidify/react/src/story-kit/primitives.tsx"
    reports = checker.run([p])
    assert reports == [], [(str(r.file), r.line, r.message) for r in reports]


def test_real_lab_and_catalog_sources_are_theme_aware():
    checker = ThemeAwareColor(changed_files=[], stage="pre-commit")
    targets = [
        *(REPO_ROOT / "apps/playground/src/lab").rglob("*.tsx"),
        *(REPO_ROOT / "apps/playground/src/stories/components").glob("*.stories.tsx"),
        REPO_ROOT / "packages/@liquidify/react/src/components/button/button.stories.tsx",
    ]
    reports = checker.run(targets)
    assert reports == [], [(str(r.file), r.line, r.message) for r in reports]
