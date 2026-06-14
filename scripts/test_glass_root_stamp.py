"""Unit tests for scripts/checks/glass_root_stamp.py (LQ-534, ADR-0011/0020).

The engine's scheme wiring rests on one CSS invariant: the scheme stamp lives
ONLY at the document root. `glass.css` seeds `color-scheme: light dark` on
`:root` (the zero-config default that lets every `light-dark()` token resolve to
dark when no `<Theme>` is present), and `<Theme>` re-scopes the scheme per
subtree via an inline `color-scheme` on its wrapper. The moment any below-root
CSS rule (`.lq-glass`, `[data-lq-theme]`, a component class, …) ALSO declares
`color-scheme`, that declaration outranks the scheme `<Theme>` set on an
ancestor — `light-dark()` then follows the OS instead of the provider, and the
recurring "black text in dark mode" regression returns catalog-wide.

This checker is the deterministic, build-time twin of the `glass-css.test.ts`
runtime assertions ("seeds color-scheme: light dark at :root" /
"does not pin color-scheme on .lq-glass"). Two halves:

  - presence — the engine root stylesheet must seed the `:root` stamp; and
  - exclusivity — no below-root selector block may re-declare `color-scheme`.
"""

from pathlib import Path

from scripts.checks.glass_root_stamp import GlassRootStamp

REPO_ROOT = Path(__file__).resolve().parent.parent


def _run(tmp_path: Path, content: str, *, name: str = "glass.css") -> list:
    src = tmp_path / "packages" / "@liquidify" / "glass" / "src" / name
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(content)
    return GlassRootStamp(changed_files=[], stage="pre-commit").run([src])


ROOT_OK = """
:root {
  color-scheme: light dark;
}
.lq-glass {
  isolation: isolate;
  color: light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark));
}
:where([data-lq-theme]) {
  color: light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark));
}
"""


def test_root_stamp_present_and_no_below_root_passes(tmp_path):
    assert _run(tmp_path, ROOT_OK) == []


def test_missing_root_stamp_is_flagged(tmp_path):
    # glass.css owns the :root scheme seed; a :root with no color-scheme means
    # light-dark() never resolves to dark with no <Theme> present.
    css = ":root {\n  --lq-x: 1;\n}\n.lq-glass {\n  isolation: isolate;\n}\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert "color-scheme: light dark" in reports[0].message


def test_root_with_wrong_scheme_value_is_flagged(tmp_path):
    # `color-scheme: light` (not `light dark`) does not opt the document into
    # dark, so the zero-config default is broken.
    css = ":root {\n  color-scheme: light;\n}\n"
    reports = _run(tmp_path, css)
    assert any("color-scheme: light dark" in r.message for r in reports)


def test_color_scheme_on_lq_glass_is_flagged(tmp_path):
    # A color-scheme on .lq-glass outranks the scheme <Theme> sets on an
    # ancestor — the recurring dark-mode regression.
    css = ":root {\n  color-scheme: light dark;\n}\n.lq-glass {\n  color-scheme: light;\n}\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert "color-scheme" in reports[0].message
    assert ".lq-glass" in reports[0].message


def test_color_scheme_on_theme_stamp_selector_is_flagged(tmp_path):
    # Re-pinning color-scheme on the [data-lq-theme] cascade rule would freeze
    # the scheme that <Theme>'s inline style is meant to vary.
    css = ":root {\n  color-scheme: light dark;\n}\n[data-lq-theme] {\n  color-scheme: dark;\n}\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert "[data-lq-theme]" in reports[0].message


def test_color_scheme_inside_media_block_below_root_is_flagged(tmp_path):
    css = (
        ":root {\n  color-scheme: light dark;\n}\n"
        "@media (prefers-color-scheme: dark) {\n  .lq-glass {\n    color-scheme: dark;\n  }\n}\n"
    )
    reports = _run(tmp_path, css)
    assert any(".lq-glass" in r.message for r in reports)


def test_color_scheme_in_nested_root_inside_media_passes(tmp_path):
    # A `:root` nested inside an @media still IS the root stamp, not a below-root
    # re-pin — opting the document into a scheme conditionally is legitimate.
    css = (
        ":root {\n  color-scheme: light dark;\n}\n"
        "@media (prefers-contrast: more) {\n  :root {\n    color-scheme: light dark;\n  }\n}\n"
    )
    assert _run(tmp_path, css) == []


def test_non_root_file_without_color_scheme_passes(tmp_path):
    # styles.css (the react component sheet) need not seed :root — only the file
    # that owns a :root must carry the stamp. With no color-scheme at all and no
    # :root, there is nothing to flag.
    css = ".lq-button {\n  display: inline-flex;\n  color: light-dark(var(--a), var(--b));\n}\n"
    assert _run(tmp_path, css, name="styles.css") == []


def test_generated_css_is_skipped(tmp_path):
    # Generated token CSS is codegen output, not hand-authored engine wiring.
    src = tmp_path / "packages" / "@liquidify" / "glass" / "src" / "layers" / "generated" / "material-tokens.generated.css"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(".lq-glass {\n  color-scheme: light;\n}\n")
    assert GlassRootStamp(changed_files=[], stage="pre-commit").run([src]) == []


def test_real_glass_css_satisfies_the_stamp(tmp_path):
    glass = REPO_ROOT / "packages" / "@liquidify" / "glass" / "src" / "glass.css"
    reports = GlassRootStamp(changed_files=[], stage="pre-commit").run([glass])
    assert reports == [], [r.message for r in reports]


def test_real_react_styles_css_passes(tmp_path):
    styles = REPO_ROOT / "packages" / "@liquidify" / "react" / "src" / "styles.css"
    reports = GlassRootStamp(changed_files=[], stage="pre-commit").run([styles])
    assert reports == [], [r.message for r in reports]
