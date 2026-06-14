"""Unit tests for scripts/checks/css_namespaced.py.

The library ships a single global stylesheet (glass.css + styles.css) into a
consumer's document. Every author-defined class selector and @keyframes name
must carry the `lq-` namespace prefix so the published CSS can never collide
with — or be clobbered by — the host app's own global classes/animations.
This is the deterministic enforcement of that contract.
"""

from pathlib import Path

from scripts.checks.css_namespaced import CssNamespaced

REPO_ROOT = Path(__file__).resolve().parent.parent


def _run(tmp_path: Path, content: str) -> list:
    src = tmp_path / "packages" / "x" / "src" / "probe.css"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(content)
    return CssNamespaced(changed_files=[], stage="pre-commit").run([src])


# --- happy paths -----------------------------------------------------------

NAMESPACED_BLOCK = """
.lq-glass {
  color: var(--lq-color-fg-primary);
}
.lq-button-label {
  font-weight: var(--lq-font-weight-semibold);
}
@keyframes lq-button-spin {
  to { transform: rotate(360deg); }
}
.lq-button {
  animation: lq-button-spin var(--lq-duration-lazy) linear infinite;
}
"""


def test_namespaced_selectors_pass(tmp_path):
    assert _run(tmp_path, NAMESPACED_BLOCK) == []


def test_root_and_data_and_pseudo_selectors_are_not_class_selectors(tmp_path):
    # :root, [data-*], pseudo-elements/classes, * and bare tag selectors carry
    # no class name to namespace — they must never be flagged.
    css = (
        ":root { color-scheme: light dark; }\n"
        ":where([data-lq-theme]) { color: var(--lq-color-fg-primary); }\n"
        "[data-glass-contrast=\"on\"] { --lq-color-accent: var(--lq-color-accent-ic); }\n"
        ".lq-glass::after { content: \"\"; }\n"
        ".lq-glass > * { z-index: 1; }\n"
        ".lq-button:hover:not(:disabled) { opacity: 1; }\n"
    )
    assert _run(tmp_path, css) == []


def test_attribute_selector_on_namespaced_class_passes(tmp_path):
    css = '.lq-button[data-variant="primary"] { color: var(--lq-color-on-action-primary); }\n'
    assert _run(tmp_path, css) == []


def test_class_token_inside_comment_is_ignored(tmp_path):
    # Comments mention dotted filenames (.css, .ts) — never selectors.
    css = "/* see styles.css and shape/index.ts */\n.lq-glass { color: red; }\n"
    assert _run(tmp_path, css) == []


def test_class_like_in_at_media_prelude_is_ignored(tmp_path):
    css = (
        "@media (prefers-reduced-motion: reduce) {\n"
        "  .lq-button { transition: none; }\n"
        "}\n"
    )
    assert _run(tmp_path, css) == []


def test_url_hash_filter_ref_is_not_an_id_selector(tmp_path):
    # url(#lq-glass-refraction-rect-low) is a property value, not a selector.
    css = ".lq-glass { backdrop-filter: url(#lq-glass-refraction-rect-low); }\n"
    assert _run(tmp_path, css) == []


# --- violations ------------------------------------------------------------

def test_unnamespaced_class_selector_is_flagged(tmp_path):
    css = ".button { color: red; }\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert ".button" in reports[0].message


def test_unnamespaced_class_in_compound_selector_is_flagged(tmp_path):
    css = ".lq-glass .panel { color: var(--lq-color-fg-primary); }\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert ".panel" in reports[0].message


def test_unnamespaced_keyframes_is_flagged(tmp_path):
    css = "@keyframes spin { to { transform: rotate(360deg); } }\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert "spin" in reports[0].message


def test_multiple_violations_each_reported(tmp_path):
    css = ".foo { color: red; }\n.bar { color: blue; }\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 2


def test_violation_reports_line_number(tmp_path):
    css = ".lq-glass { color: red; }\n\n.naked { color: blue; }\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert reports[0].line == 3


# --- real source CSS is already namespaced ---------------------------------

def test_real_glass_css_is_namespaced(tmp_path):
    glass = REPO_ROOT / "packages" / "@liquidify" / "glass" / "src" / "glass.css"
    reports = CssNamespaced(changed_files=[], stage="pre-commit").run([glass])
    assert reports == [], [r.message for r in reports]


def test_real_react_styles_css_is_namespaced(tmp_path):
    styles = REPO_ROOT / "packages" / "@liquidify" / "react" / "src" / "styles.css"
    reports = CssNamespaced(changed_files=[], stage="pre-commit").run([styles])
    assert reports == [], [r.message for r in reports]
