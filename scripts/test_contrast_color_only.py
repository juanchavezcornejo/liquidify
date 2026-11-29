"""Unit tests for scripts/checks/contrast_color_only.py (ADR-0021, LQ-534)."""

from pathlib import Path

from scripts.checks.contrast_color_only import ContrastColorOnly

REPO_ROOT = Path(__file__).resolve().parent.parent


def _run(tmp_path: Path, content: str) -> list:
    src = tmp_path / "packages" / "x" / "src" / "probe.css"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(content)
    return ContrastColorOnly(changed_files=[], stage="pre-commit").run([src])


COLOUR_ONLY_BLOCK = """
[data-glass-contrast="on"] {
  --lq-color-accent: var(--lq-color-accent-ic);
  --lq-color-label-primary-light: var(--lq-color-label-primary-ic-light);
  color: var(--lq-color-fg-primary);
}
@media (prefers-contrast: more) {
  :root {
    --lq-color-separator: var(--lq-color-separator-ic);
  }
}
"""


def test_colour_only_contrast_blocks_pass(tmp_path):
    assert _run(tmp_path, COLOUR_ONLY_BLOCK) == []


def test_opaque_scope_cannot_change_the_engine(tmp_path):
    assert _run(tmp_path, '[data-lq-contrast="off"] { --lq-color-accent: var(--lq-contrast-base-accent); }') == []
    assert len(_run(tmp_path, '[data-lq-contrast="on"] { filter: blur(2px); }')) == 1


def test_backdrop_filter_in_data_contrast_is_flagged(tmp_path):
    css = '[data-glass-contrast="on"] {\n  backdrop-filter: blur(20px);\n}\n'
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert "backdrop-filter" in reports[0].message


def test_engine_prop_in_prefers_contrast_media_is_flagged(tmp_path):
    css = "@media (prefers-contrast: more) {\n  .lq-glass { filter: saturate(2); }\n}\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert "filter" in reports[0].message


def test_glass_custom_prop_in_contrast_scope_is_flagged(tmp_path):
    css = '[data-glass-contrast="on"] {\n  --lq-glass-material-blur: 30px;\n}\n'
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert "--lq-glass-material-blur" in reports[0].message


def test_reduced_transparency_demotion_is_flagged(tmp_path):
    css = "@media (prefers-reduced-transparency: reduce) {\n  [data-glass-material] { backdrop-filter: blur(40px); }\n}\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1


def test_forced_colors_backdrop_none_is_not_a_scope(tmp_path):
    # forced-colors legitimately strips the material — not the contrast path.
    css = "@media (forced-colors: active) {\n  .lq-glass { backdrop-filter: none; background-color: Canvas; }\n}\n"
    assert _run(tmp_path, css) == []


def test_engine_props_outside_contrast_scope_pass(tmp_path):
    css = ".lq-glass {\n  backdrop-filter: blur(20px) saturate(1.8);\n  box-shadow: var(--lq-glass-specular);\n}\n"
    assert _run(tmp_path, css) == []


def test_real_glass_css_is_colour_only(tmp_path):
    glass = REPO_ROOT / "packages" / "@liquidify" / "glass" / "src" / "glass.css"
    reports = ContrastColorOnly(changed_files=[], stage="pre-commit").run([glass])
    assert reports == [], [r.message for r in reports]


def test_opaque_readability_fill_is_allowed(tmp_path):
    assert _run(tmp_path, '\n'.join([
        '[data-glass-contrast="on"] { background-color: light-dark(var(--lq-color-bg-primary), var(--lq-color-fg-primary)); }',
        '@media (prefers-contrast: more) { .lq-glass { background-color: light-dark(var(--lq-color-bg-primary), var(--lq-color-fg-primary)); } }',
    ])) == []
