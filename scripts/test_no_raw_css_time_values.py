"""Unit tests for scripts/checks/no_raw_css_time_values.py (§12 gate table).

ADR-0003 tokens-only extends to CSS TIME values: raw `s`/`ms` literals in
`transition-duration`, `animation-delay`, or a `--lq-*-duration`/`-period`
custom property must come from `var(--lq-duration-*)` tokens, the same rule
`no_raw_css_units.py` already enforces for lengths and colors.
"""

from pathlib import Path

import pytest

from scripts.checks import no_raw_css_time_values as mod
from scripts.checks.no_raw_css_time_values import NoRawCssTimeValues


@pytest.fixture(autouse=True)
def _reset_token_cache():
    from scripts.checks import no_raw_css_units as units_mod
    units_mod._TOKEN_CACHE = None
    yield
    units_mod._TOKEN_CACHE = None


@pytest.fixture
def fake_tokens(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    manifest = {
        "duration": {"quick": "150ms", "standard": "0.3s"},
    }
    tokens_dir = tmp_path / "packages" / "@liquidify" / "tokens" / "build" / "web"
    tokens_dir.mkdir(parents=True)
    (tokens_dir / "tokens.json").write_text(__import__("json").dumps(manifest))
    monkeypatch.chdir(tmp_path)
    return tokens_dir / "tokens.json"


def _run_on(content: str, fake_tokens: Path, suffix: str = ".css") -> list:
    src = fake_tokens.parent.parent.parent.parent / "src" / f"probe{suffix}"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(content)
    return NoRawCssTimeValues(changed_files=[], stage="pre-commit").run([src])


class TestRawMs:
    def test_raw_ms_is_forbidden(self, fake_tokens: Path):
        content = ".x { transition-delay: 350ms; }\n"
        reports = _run_on(content, fake_tokens)
        assert len(reports) == 1
        assert "350ms" in reports[0].message
        assert reports[0].severity == "error"

    def test_suggests_matching_duration_token(self, fake_tokens: Path):
        content = ".x { transition-duration: 150ms; }\n"
        reports = _run_on(content, fake_tokens)
        assert len(reports) == 1
        assert "var(--lq-duration-quick)" in (reports[0].fix or "")


class TestRawSeconds:
    def test_raw_seconds_is_forbidden(self, fake_tokens: Path):
        content = ".x { --lq-progress-spinner-period: 1s; }\n"
        reports = _run_on(content, fake_tokens)
        assert len(reports) == 1
        assert "1s" in reports[0].message

    def test_seconds_suggests_matching_duration_token(self, fake_tokens: Path):
        content = ".x { animation-duration: 0.3s; }\n"
        reports = _run_on(content, fake_tokens)
        assert len(reports) == 1
        assert "var(--lq-duration-standard)" in (reports[0].fix or "")


class TestZeroExempt:
    def test_zero_seconds_is_exempt(self, fake_tokens: Path):
        content = ".x { transition-duration: 0s; }\n"
        assert _run_on(content, fake_tokens) == []

    def test_zero_ms_is_exempt(self, fake_tokens: Path):
        content = ".x { transition-delay: 0ms; }\n"
        assert _run_on(content, fake_tokens) == []

    def test_var_zero_fallback_is_exempt(self, fake_tokens: Path):
        content = ".x { animation-delay: var(--lq-stagger, 0ms); }\n"
        assert _run_on(content, fake_tokens) == []


class TestTokenReferencesUnaffected:
    def test_duration_token_reference_is_not_flagged(self, fake_tokens: Path):
        content = ".x { transition-duration: var(--lq-duration-quick); }\n"
        assert _run_on(content, fake_tokens) == []

    def test_no_false_positive_on_plain_selector(self, fake_tokens: Path):
        content = ".lq-status { color: var(--lq-color-accent); }\n"
        assert _run_on(content, fake_tokens) == []


class TestNoDoubleCounting:
    def test_ms_value_not_also_flagged_as_seconds(self, fake_tokens: Path):
        content = ".x { transition-delay: 500ms; }\n"
        reports = _run_on(content, fake_tokens)
        assert len(reports) == 1


class TestMetadata:
    def test_name_and_stage(self):
        assert NoRawCssTimeValues.name == "no_raw_css_time_values"
        assert NoRawCssTimeValues.stage == "pre-commit"


class TestLineCommentStripping:
    """Prose in // line comments is not a CSS time value (LQ-747)."""

    def test_ts_line_comment_prose_not_flagged(self, tmp_path):
        from scripts.checks.no_raw_css_time_values import LINE_COMMENT_RE
        line = "  // damping 26 / mass 1 ≈ 300–360ms, slight overshoot"
        assert LINE_COMMENT_RE.split(line, maxsplit=1)[0].strip() == ""

    def test_protocol_relative_string_survives(self):
        from scripts.checks.no_raw_css_time_values import LINE_COMMENT_RE
        line = '  const url = "https://example.com/a"'
        assert LINE_COMMENT_RE.split(line, maxsplit=1)[0] == line

    def test_code_before_comment_still_checked(self):
        from scripts.checks.no_raw_css_time_values import LINE_COMMENT_RE
        line = 'const t = "350ms" // real code value stays'
        assert '"350ms"' in LINE_COMMENT_RE.split(line, maxsplit=1)[0]
