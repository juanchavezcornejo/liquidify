"""Unit tests for scripts/checks/no_raw_css_units.py (LQ-325 follow-ups).

Covers the two LQ-325 corrections to LQ-320:
  - F-1 inline-style false-positive: ``style={{ '--lq-*': 'var(--lq-*)' }}``
    is exempt; any other shape still fails.
  - F-3 property-aware suggester: ``border-radius: 8px`` resolves to
    ``var(--lq-radius-8)`` rather than ``var(--lq-space-8)``.
"""

from pathlib import Path

import pytest

from scripts.checks.no_raw_css_units import _inline_style_is_exempt, _text_row_style_lines


class TestTextRowRuntimeGeometry:
    @pytest.mark.parametrize('component,bounds', [('text-field', 'rowBounds?.'), ('text-editor', 'bounds.')])
    def test_exact_normalized_bounds_support_formatter_line_breaks(self, component, bounds):
        owner = Path(f'packages/@liquidify/react/src/components/{component}/{component}.tsx')
        source = (f'\nstyle={{{{\n "--lq-{component}-rows-min": {bounds}min,\n'
                  f' "--lq-{component}-rows-max": {bounds}max,\n}} as CSSProperties}}')
        assert _text_row_style_lines(source, owner) == {2}

    @pytest.mark.parametrize('replacement', ['arbitrary', 'getBounds()', '3'])
    def test_other_expressions_are_rejected(self, replacement):
        owner = Path('packages/@liquidify/react/src/components/text-field/text-field.tsx')
        source = f'style={{{{ "--lq-text-field-rows-min": {replacement}, "--lq-text-field-rows-max": rowBounds?.max }} as CSSProperties}}'
        assert _text_row_style_lines(source, owner) == set()

    def test_other_keys_and_owners_are_rejected(self):
        source = 'style={{ "--lq-text-field-rows-min": rowBounds?.min, "--lq-text-field-rows-max": rowBounds?.max } as CSSProperties}'
        owner = Path('packages/@liquidify/react/src/components/text-field/text-field.tsx')
        assert _text_row_style_lines(source.replace(' } as', ', width: rowBounds?.min } as'), owner) == set()
        assert _text_row_style_lines(source.replace(' } as', ', "--lq-other": rowBounds?.min } as'), owner) == set()
        assert _text_row_style_lines(source, Path('packages/@liquidify/react/src/components/button/button.tsx')) == set()


class TestStatusBarRuntimeGeometry:
    owner = Path('packages/@liquidify/react/src/shared/status-bar.tsx')

    def test_normalized_percentage_is_serializable_for_ssr(self):
        assert _inline_style_is_exempt('style={{ "--lq-sb-fill-w": fillWidth } as CSSProperties}', self.owner)

    @pytest.mark.parametrize('expression', [
        'style={{ "--lq-sb-fill-w": value } as CSSProperties}',
        'style={{ "--lq-sb-fill-w": getWidth() } as CSSProperties}',
        'style={{ "--lq-sb-fill-w": fillWidth, width: fillWidth } as CSSProperties}',
        'style={{ "--lq-sb-fill-w": fillWidth, "--lq-other": fillWidth } as CSSProperties}',
        'style={{ "--lq-sb-fill-w": fillWidth } as CSSProperties} style={arbitrary}',
    ])
    def test_other_expressions_and_properties_are_rejected(self, expression):
        assert not _inline_style_is_exempt(expression, self.owner)

    @pytest.mark.parametrize('owner', [
        'packages/@liquidify/react/src/components/button/button.tsx',
        'xpackages/@liquidify/react/src/shared/status-bar.tsx',
    ])
    def test_other_sources_do_not_gain_an_exception(self, owner):
        assert not _inline_style_is_exempt('style={{ "--lq-sb-fill-w": fillWidth } as CSSProperties}', Path(owner))


class TestSliderRuntimeGeometry:
    owner = Path('packages/@liquidify/react/src/components/slider/slider.tsx')

    def test_normalized_fraction_is_serializable_for_ssr(self):
        assert _inline_style_is_exempt('style={{ "--lq-slider-fraction": fraction } as CSSProperties}', self.owner)

    @pytest.mark.parametrize('expression', [
        'style={{ "--lq-slider-fraction": value } as CSSProperties}',
        'style={{ "--lq-slider-fraction": getFraction() } as CSSProperties}',
        'style={{ "--lq-slider-fraction": fraction, width: fraction } as CSSProperties}',
        'style={{ "--lq-slider-fraction": fraction, "--lq-other": fraction } as CSSProperties}',
        'style={{ "--lq-slider-fraction": fraction } as CSSProperties} style={arbitrary}',
    ])
    def test_other_expressions_and_properties_are_rejected(self, expression):
        assert not _inline_style_is_exempt(expression, self.owner)

    def test_other_sources_do_not_gain_an_exception(self):
        assert not _inline_style_is_exempt('style={{ "--lq-slider-fraction": fraction } as CSSProperties}', Path('packages/@liquidify/react/src/components/button/button.tsx'))


class TestGaugeRuntimeGeometry:
    owner = Path('packages/@liquidify/react/src/components/gauge/gauge.tsx')

    def test_normalized_fraction_is_serializable_for_ssr(self):
        assert _inline_style_is_exempt('style={{ "--lq-gauge-fraction": fraction } as CSSProperties}', self.owner)

    @pytest.mark.parametrize('expression', [
        'style={{ "--lq-gauge-fraction": value } as CSSProperties}',
        'style={{ "--lq-gauge-fraction": getFraction() } as CSSProperties}',
        'style={{ "--lq-gauge-fraction": fraction, color: tint } as CSSProperties}',
        'style={{ "--lq-gauge-fraction": fraction, "--lq-other": fraction } as CSSProperties}',
        'style={{ "--lq-gauge-fraction": fraction } as CSSProperties} style={arbitrary}',
    ])
    def test_other_expressions_and_properties_are_rejected(self, expression):
        assert not _inline_style_is_exempt(expression, self.owner)

    def test_other_sources_do_not_gain_an_exception(self):
        assert not _inline_style_is_exempt('style={{ "--lq-gauge-fraction": fraction } as CSSProperties}', Path('packages/@liquidify/react/src/components/button/button.tsx'))


class TestColorPickerRuntimeColor:
    owner = Path('packages/@liquidify/react/src/components/color-picker/color-picker.tsx')

    def test_normalized_color_is_serializable_for_ssr(self):
        assert _inline_style_is_exempt('style={{ "--lq-color-picker-value": colour } as CSSProperties}', self.owner)

    @pytest.mark.parametrize('expression', [
        'style={{ "--lq-color-picker-value": arbitrary } as CSSProperties}',
        'style={{ "--lq-color-picker-value": getColor() } as CSSProperties}',
        'style={{ "--lq-color-picker-value": colour, color: colour } as CSSProperties}',
        'style={{ "--lq-color-picker-value": colour, "--lq-other": colour } as CSSProperties}',
        'style={{ "--lq-color-picker-value": colour, "--lq-other": "var(--lq-space-8)" } as CSSProperties}',
        'style={{ "--lq-color-picker-value": colour } as CSSProperties} style={arbitrary}',
    ])
    def test_other_expressions_and_properties_are_rejected(self, expression):
        assert not _inline_style_is_exempt(expression, self.owner)

    def test_other_sources_do_not_gain_an_exception(self):
        assert not _inline_style_is_exempt('style={{ "--lq-color-picker-value": colour } as CSSProperties}', Path('packages/@liquidify/react/src/components/button/button.tsx'))
        assert not _inline_style_is_exempt('style={{ "--lq-color-picker-value": colour } as CSSProperties}', Path('xpackages/@liquidify/react/src/components/color-picker/color-picker.tsx'))

from scripts.checks import no_raw_css_units as mod
from scripts.checks.no_raw_css_units import NoRawCssUnits


@pytest.fixture(autouse=True)
def _reset_token_cache():
    """Force a re-read of build/web/tokens.json per test."""
    mod._TOKEN_CACHE = None
    yield
    mod._TOKEN_CACHE = None


@pytest.fixture
def fake_tokens(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Redirect token-manifest lookup to a deterministic tmp file.

    Both ``space-8`` and ``radius-8`` resolve to 0.5rem so the F-3
    property-aware logic is the only thing that can distinguish them.
    """
    manifest = {
        "space": {"8": "0.5rem", "16": "1rem"},
        "radius": {"4": "0.25rem", "8": "0.5rem"},
        "font-size": {"body": "0.8125rem"},
        "hit-target": {"min": "2.75rem"},
        "bp": {"sm": "40rem"},
        "color": {"accent": "#007aff"},
    }
    tokens_dir = tmp_path / "packages" / "@liquidify" / "tokens" / "build" / "web"
    tokens_dir.mkdir(parents=True)
    (tokens_dir / "tokens.json").write_text(
        __import__("json").dumps(manifest)
    )
    monkeypatch.chdir(tmp_path)
    return tokens_dir / "tokens.json"


def _run_on(content: str, fake_tokens: Path, suffix: str = ".tsx") -> list:
    src = fake_tokens.parent.parent.parent.parent / "src" / f"probe{suffix}"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(content)
    checker = NoRawCssUnits(changed_files=[], stage="pre-commit")
    return checker.run([src])


# ---------------------------------------------------------------------------
# F-1 — inline style={{}} false-positive
# ---------------------------------------------------------------------------


class TestStyleWordBoundaryTightening:
    """§6.8/§12 gate table: tighten the inline-style word-boundary regex.

    `INLINE_STYLE_RE = re.compile(r'\\bstyle\\s*=\\s*\\{')` matches on a
    `\\b` boundary that fires between a hyphen and a following word char —
    so a plain DOM data-attribute name like `data-gauge-style={variant}`
    (an attribute NAME, not the banned `style=` prop) trips the same regex
    as a real `style={{...}}` object literal. Gauge dodges this false
    positive today with an object-spread contortion
    (`{...{"data-gauge-style": variant}}`, `gauge.tsx:264`) purely so the
    "-style" substring never sits next to `={` in source text. Once the
    regex requires `style` to be a whole, non-compound attribute name, that
    contortion has no reason to exist and can be removed.
    """

    def test_compound_dash_attribute_named_style_is_not_flagged(self, fake_tokens: Path):
        content = '<div data-gauge-style={variant} />\n'
        reports = _run_on(content, fake_tokens)
        assert reports == [], [r.message for r in reports]

    def test_other_compound_dash_style_attribute_is_not_flagged(self, fake_tokens: Path):
        content = '<div data-foo-style={x} />\n'
        reports = _run_on(content, fake_tokens)
        assert reports == [], [r.message for r in reports]

    def test_real_inline_style_prop_is_still_flagged(self, fake_tokens: Path):
        # Regression guard: the tightened regex must not stop catching the
        # actual banned prop.
        content = "<div style={{ color: 'red' }} />\n"
        reports = _run_on(content, fake_tokens)
        assert any('Inline style' in r.message for r in reports)

    def test_gauge_plain_jsx_attribute_form_needs_no_spread_contortion(self, fake_tokens: Path):
        # Pins the actual deletion this fix enables: Gauge can go back to
        # writing `data-gauge-style={variant}` as an ordinary JSX attribute
        # instead of routing it through an object-spread purely to dodge this
        # checker (gauge.tsx:257-267 "Built as a spread object ... purely so
        # the -style suffix ... never sits directly next to an equals-brace
        # pair").
        content = (
            "<div\n"
            "  data-gauge-style={variant}\n"
            '  data-tint={isCapacity ? tint : undefined}\n'
            "  className=\"lq-gauge\"\n"
            "/>\n"
        )
        reports = _run_on(content, fake_tokens)
        assert reports == [], [r.message for r in reports]


class TestInlineStyleException:
    def test_token_only_inline_style_is_exempt(self, fake_tokens: Path):
        content = (
            "export const Glass = (p) => (\n"
            "  <div style={{ '--lq-glass-tint': 'var(--lq-color-glass-tint-light)' }} />\n"
            ");\n"
        )
        reports = _run_on(content, fake_tokens)
        inline_findings = [r for r in reports if 'Inline style' in r.message]
        assert inline_findings == []

    def test_multi_token_inline_style_is_exempt(self, fake_tokens: Path):
        content = (
            "<div style={{ '--lq-a': 'var(--lq-color-accent)', "
            "'--lq-b': 'var(--lq-space-8)' }} />\n"
        )
        reports = _run_on(content, fake_tokens)
        inline_findings = [r for r in reports if 'Inline style' in r.message]
        assert inline_findings == []

    def test_inline_style_with_nontoken_key_fails(self, fake_tokens: Path):
        content = (
            "<div style={{ '--lq-tint': 'var(--lq-color-accent)', "
            "color: 'red' }} />\n"
        )
        reports = _run_on(content, fake_tokens)
        inline_findings = [r for r in reports if 'Inline style' in r.message]
        assert len(inline_findings) == 1

    def test_inline_style_without_token_pair_still_fails(self, fake_tokens: Path):
        content = "<div style={{ padding: 8 }} />\n"
        reports = _run_on(content, fake_tokens)
        inline_findings = [r for r in reports if 'Inline style' in r.message]
        assert len(inline_findings) == 1


# ---------------------------------------------------------------------------
# F-3 — property-aware suggester
# ---------------------------------------------------------------------------


class TestPropertyAwareSuggester:
    def test_border_radius_8px_suggests_radius_token(self, fake_tokens: Path):
        content = ".x { border-radius: 8px; }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        px = [r for r in reports if '8px' in r.message]
        assert len(px) == 1
        assert 'var(--lq-radius-8)' in (px[0].fix or '')

    def test_padding_8px_suggests_space_token(self, fake_tokens: Path):
        content = ".x { padding: 8px; }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        px = [r for r in reports if '8px' in r.message]
        assert len(px) == 1
        assert 'var(--lq-space-8)' in (px[0].fix or '')

    def test_camelcase_borderradius_suggests_radius(self, fake_tokens: Path):
        content = "const s = { borderRadius: '8px' };\n"
        reports = _run_on(content, fake_tokens)
        px = [r for r in reports if '8px' in r.message]
        assert len(px) == 1
        assert 'var(--lq-radius-8)' in (px[0].fix or '')

    def test_unknown_property_falls_back_to_default_order(self, fake_tokens: Path):
        # ``letter-spacing`` is not in PROPERTY_CATEGORY → default order picks
        # the first matching category (``space``).
        content = ".x { letter-spacing: 8px; }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        px = [r for r in reports if '8px' in r.message]
        assert len(px) == 1
        assert 'var(--lq-space-8)' in (px[0].fix or '')


# ---------------------------------------------------------------------------
# Absolute length units — px/pt are covered above; cm/mm/pc/in close the rule
# (R1, LQ-710): every length must be a var(--lq-*) token, no absolute unit.
# ---------------------------------------------------------------------------


class TestAbsoluteLengthUnits:
    @pytest.mark.parametrize("unit", ["cm", "mm", "pc", "in"])
    def test_absolute_unit_is_forbidden(self, unit: str, fake_tokens: Path):
        content = f".x {{ width: 2{unit}; }}\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        hits = [r for r in reports if f'"2{unit}"' in r.message]
        assert len(hits) == 1, [r.message for r in reports]
        assert hits[0].severity == "error"

    def test_in_does_not_match_inside_words(self, fake_tokens: Path):
        # `margin`, `inset` and a `var(--lq-*)` token must NOT trip the `in`
        # rule — it requires a digit immediately abutting `in`.
        content = ".x { margin: var(--lq-space-8); inset: 0; }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        in_hits = [r for r in reports if 'Raw in value' in r.message]
        assert in_hits == [], [r.message for r in in_hits]

    def test_mm_does_not_swallow_a_token_name(self, fake_tokens: Path):
        # A token reference like `--lq-comment-...` (contains "mm") must not
        # be flagged — the unit rule needs a leading number.
        content = ".x { color: var(--lq-color-summary); }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        mm_hits = [r for r in reports if 'Raw mm value' in r.message]
        assert mm_hits == []

    def test_toggle_styles_stay_green_for_abs_units(self):
        # The shipped Toggle CSS lives in src/styles.css and uses tokens only;
        # tightening the unit rule must not flag it.
        repo_root = Path(__file__).resolve().parent.parent
        styles = (
            repo_root
            / "packages" / "@liquidify" / "react" / "src" / "styles.css"
        )
        if not styles.exists():  # pragma: no cover - environment guard
            return
        checker = NoRawCssUnits(changed_files=[], stage="pre-commit")
        reports = checker.run([styles])
        abs_hits = [
            r for r in reports
            if any(f'Raw {u} value' in r.message for u in ("cm", "mm", "pc", "in"))
        ]
        assert abs_hits == [], [r.message for r in abs_hits]


# ---------------------------------------------------------------------------
# A2 (F-4/F-5) — once the glob fix lets this checker SEE styles.css, the file
# must pass: pt/px/colors quoted in /* … */ measurement notes are prose, not
# shipped values, and ``var(--lq-*, 0px)`` engine fallbacks are sanctioned.
# ---------------------------------------------------------------------------


class TestBlockCommentStripping:
    def test_raw_values_inside_block_comment_are_ignored(self, fake_tokens: Path):
        content = (
            ".x {\n"
            "  /* the reference reads ≈#E6E6E6; a 44pt hit target, inset 2px */\n"
            "  color: var(--lq-color-accent);\n"
            "}\n"
        )
        reports = _run_on(content, fake_tokens, suffix=".css")
        assert reports == [], [r.message for r in reports]

    def test_raw_value_outside_comment_still_flagged(self, fake_tokens: Path):
        content = ".x { color: #abcabc; /* but #E6E6E6 here is prose */ }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        colors = [r for r in reports if 'Raw color' in r.message]
        assert len(colors) == 1
        assert '#abcabc' in colors[0].message

    def test_line_numbers_survive_multiline_comment(self, fake_tokens: Path):
        content = (
            ".x {\n"            # 1
            "  /* 44pt\n"       # 2
            "     28pt */\n"    # 3
            "  width: 9px;\n"   # 4
            "}\n"               # 5
        )
        reports = _run_on(content, fake_tokens, suffix=".css")
        px = [r for r in reports if '9px' in r.message]
        assert len(px) == 1
        assert px[0].line == 4


class TestZeroFallback:
    def test_var_zero_px_fallback_is_exempt(self, fake_tokens: Path):
        content = ".x { transform: translate(calc(var(--lq-lens-x, 0px) - 50%)); }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        assert [r for r in reports if 'px' in r.message] == []

    def test_var_unitless_zero_fallback_is_exempt(self, fake_tokens: Path):
        content = ".x { opacity: var(--lq-lens-progress, 0); }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        assert reports == []

    def test_bare_zero_px_outside_fallback_still_flagged(self, fake_tokens: Path):
        content = ".x { padding: 0px; }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        px = [r for r in reports if '0px' in r.message]
        assert len(px) == 1

    def test_nonzero_var_fallback_still_flagged(self, fake_tokens: Path):
        content = ".x { width: var(--lq-lens-x, 4px); }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        px = [r for r in reports if '4px' in r.message]
        assert len(px) == 1

class TestMaskLuminanceCarveOut:
    """A3 — #000/#fff are luminance stops in a mask gradient, not theme colours."""

    def test_mask_image_black_white_exempt(self, fake_tokens: Path):
        content = (
            ".x { -webkit-mask-image: "
            "linear-gradient(to bottom, transparent 0%, #000 40%, #fff 60%); }\n"
        )
        reports = _run_on(content, fake_tokens, suffix=".css")
        colors = [r for r in reports if 'color' in r.message.lower()]
        assert colors == []

    def test_mask_shorthand_black_exempt(self, fake_tokens: Path):
        content = ".x { mask: linear-gradient(#000, transparent); }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        colors = [r for r in reports if 'color' in r.message.lower()]
        assert colors == []

    def test_tinted_color_on_mask_line_still_flagged(self, fake_tokens: Path):
        content = ".x { mask-image: linear-gradient(#3af, transparent); }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        colors = [r for r in reports if 'color' in r.message.lower()]
        assert len(colors) == 1

    def test_black_outside_mask_still_flagged(self, fake_tokens: Path):
        content = ".x { color: #000; }\n"
        reports = _run_on(content, fake_tokens, suffix=".css")
        colors = [r for r in reports if 'color' in r.message.lower()]
        assert len(colors) == 1

    def test_multiline_mask_black_exempt(self, fake_tokens: Path):
        # The #000 luminance stop wraps onto a continuation line of a multi-line
        # mask declaration (the gauge track pattern) — still exempt.
        content = (
            ".x {\n"
            "  mask: radial-gradient(\n"
            "    circle at 50% 50%,\n"
            "    transparent var(--lq-space-8),\n"
            "    #000 var(--lq-space-8)\n"
            "  );\n"
            "}\n"
        )
        reports = _run_on(content, fake_tokens, suffix=".css")
        colors = [r for r in reports if 'color' in r.message.lower()]
        assert colors == []

    def test_multiline_mask_tinted_still_flagged(self, fake_tokens: Path):
        # A tinted stop on a mask continuation line is a real colour mistake —
        # the multi-line carve-out must not launder it through.
        content = (
            ".x {\n"
            "  mask: radial-gradient(\n"
            "    circle at 50% 50%,\n"
            "    transparent 0,\n"
            "    #3af 100%\n"
            "  );\n"
            "}\n"
        )
        reports = _run_on(content, fake_tokens, suffix=".css")
        colors = [r for r in reports if 'color' in r.message.lower()]
        assert len(colors) == 1

    def test_black_after_mask_decl_closed_still_flagged(self, fake_tokens: Path):
        # Once the mask declaration's ``;`` closes, a later raw colour is NOT
        # exempt — the carry-state must reset at the semicolon.
        content = (
            ".x {\n"
            "  mask: radial-gradient(transparent, #000);\n"
            "  color: #000;\n"
            "}\n"
        )
        reports = _run_on(content, fake_tokens, suffix=".css")
        colors = [r for r in reports if 'color' in r.message.lower()]
        assert len(colors) == 1


class TestRealStylesCss:
    def test_real_styles_css_has_zero_errors(self):
        # The whole A1+A2 acceptance: with the glob fixed so styles.css IS
        # scanned, the shipped file produces no error-severity finding.
        repo_root = Path(__file__).resolve().parent.parent
        styles = (
            repo_root
            / "packages" / "@liquidify" / "react" / "src" / "styles.css"
        )
        if not styles.exists():  # pragma: no cover - environment guard
            return
        checker = NoRawCssUnits(changed_files=[], stage="pre-commit")
        errors = [r for r in checker.run([styles]) if r.severity == "error"]
        assert errors == [], [f"{r.line}: {r.message}" for r in errors]


class TestThemeEngineScheme:
    owner = Path('packages/@liquidify/glass/src/Theme.tsx')
    declaration = 'export function Theme({ children, type = "light" }: ThemeProps): ReactElement {'
    wrapper = '<div data-lq-theme={type} style={{ display: "contents", colorScheme }}>'

    def findings(self, line, owner=None):
        checker = NoRawCssUnits(changed_files=[], stage="pre-commit")
        reports = []
        checker._check_line(reports, self.owner if owner is None else owner, 1, line)
        return reports

    def test_existing_provider_scheme_is_not_tailwind_or_design_geometry(self):
        assert self.findings(self.declaration) == []
        assert self.findings(self.wrapper) == []

    @pytest.mark.parametrize('line', [
        wrapper.replace('colorScheme', 'colorScheme, opacity: 0.5'),
        wrapper.replace('colorScheme', 'background: "red"'),
        declaration + ' theme("colors.red")',
    ])
    def test_other_styles_and_tailwind_remain_rejected(self, line):
        assert self.findings(line)

    def test_exception_is_limited_to_theme_engine_source(self):
        other = Path('packages/@liquidify/react/src/components/button/button.tsx')
        assert self.findings(self.wrapper, other)
        assert self.findings(self.declaration, other)
