"""Unit tests for scripts/checks/no_raw_css_units.py (LQ-325 follow-ups).

Covers the two LQ-325 corrections to LQ-320:
  - F-1 inline-style false-positive: ``style={{ '--lq-*': 'var(--lq-*)' }}``
    is exempt; any other shape still fails.
  - F-3 property-aware suggester: ``border-radius: 8px`` resolves to
    ``var(--lq-radius-8)`` rather than ``var(--lq-space-8)``.
"""

from pathlib import Path

import pytest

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
