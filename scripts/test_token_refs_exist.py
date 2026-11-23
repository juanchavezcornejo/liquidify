"""Unit tests for scripts/checks/token_refs_exist.py.

Covers the design-token resolution and the A1/F-4 follow-up: once the glob fix
lets the checker SEE ``styles.css``, component-local custom properties
(``--lq-slider-rest-x``, ``--lq-segmented-bloom-w``) referenced bare must
resolve against their own declaration — they are runtime vars, not design
tokens, so they are absent from tokens.json yet valid at paint.
"""

import json
from pathlib import Path

import pytest

from scripts.checks import token_refs_exist as mod
from scripts.checks.token_refs_exist import TokenRefsExist


@pytest.fixture(autouse=True)
def _reset_cache():
    mod._TOKEN_KEYS_CACHE = None
    yield
    mod._TOKEN_KEYS_CACHE = None


@pytest.fixture
def fake_tokens(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    manifest = {"space": {"8": "0.5rem"}, "color": {"accent": "#007aff"}}
    tokens_dir = tmp_path / "packages" / "@liquidify" / "tokens" / "build" / "web"
    tokens_dir.mkdir(parents=True)
    (tokens_dir / "tokens.json").write_text(json.dumps(manifest))
    monkeypatch.chdir(tmp_path)
    return tokens_dir / "tokens.json"


def _run_on(content: str, fake_tokens: Path, suffix: str = ".css") -> list:
    src = fake_tokens.parent.parent.parent.parent / "src" / f"probe{suffix}"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(content)
    return TokenRefsExist(changed_files=[], stage="pre-commit").run([src])


def test_runtime_row_bounds_require_a_real_call_and_both_writer_operations(fake_tokens: Path):
    source = fake_tokens.parent.parent.parent.parent / "src"
    writer = source / "shared/use-row-bounds.ts"
    writer.parent.mkdir(parents=True, exist_ok=True)
    writer.write_text('el.style.setProperty(`${prefix}-min`, min); el.style.setProperty(`${prefix}-max`, max);')
    component = source / "components/field/field.tsx"
    component.parent.mkdir(parents=True, exist_ok=True)
    component.write_text('import { useRowBounds } from "../../shared/use-row-bounds"; useRowBounds(ref, "--lq-field-rows", bounds);')
    assert not _run_on('.field { height: var(--lq-field-rows-min); max-height: var(--lq-field-rows-max); }', fake_tokens)
    assert _run_on('.field { height: var(--lq-unknown-rows-min); }', fake_tokens)
    component.write_text('import { useRowBounds } from "../../shared/use-row-bounds"; // useRowBounds(ref, "--lq-field-rows", bounds);')
    assert _run_on('.field { height: var(--lq-field-rows-min); }', fake_tokens)
    component.write_text('import { useRowBounds } from "../../shared/use-row-bounds"; useRowBounds(ref, "--lq-field-rows", bounds);')
    writer.write_text('el.style.setProperty(`${prefix}-min`, min);')
    assert _run_on('.field { height: var(--lq-field-rows-min); }', fake_tokens)


def test_known_design_token_resolves(fake_tokens: Path):
    # TOKEN_REF_RE only captures letter-led keys (``color-accent``), not
    # numeric ones (``space-8``), so the probe uses a letter-led token.
    assert _run_on(".x { color: var(--lq-color-accent); }\n", fake_tokens) == []


def test_unknown_token_is_flagged(fake_tokens: Path):
    reports = _run_on(".x { color: var(--lq-color-ghost); }\n", fake_tokens)
    assert len(reports) == 1
    assert "--lq-color-ghost" in reports[0].message


def test_local_custom_prop_definition_resolves_its_own_reference(fake_tokens: Path):
    # Defined and used in the same file — a runtime var, not a design token.
    content = (
        ".slider {\n"
        "  --lq-slider-rest-x: 1rem;\n"
        "  left: var(--lq-slider-rest-x);\n"
        "}\n"
    )
    assert _run_on(content, fake_tokens) == []


def test_bare_reference_without_definition_still_flagged(fake_tokens: Path):
    # No declaration anywhere → genuinely unresolved.
    reports = _run_on(".x { left: var(--lq-slider-ghost-x); }\n", fake_tokens)
    assert len(reports) == 1
    assert "--lq-slider-ghost-x" in reports[0].message


def test_system_colour_palette_resolves(fake_tokens: Path):
    # The --lq-color-system-<hue>-{default,ic}-* palette is generated into the
    # gitignored system-color-classes.css; the checker reads the NAMES from the
    # tracked codegen SOURCE (src/raw/ios/system-color.json) so the contrast
    # block's refs resolve in a fresh CI checkout (T1).
    tokens_root = fake_tokens.parent.parent.parent  # …/@liquidify/tokens
    src = tokens_root / "src" / "raw" / "ios" / "system-color.json"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(
        json.dumps(
            {
                "color": {
                    "system-blue-ic-light": {"$value": "#1E6EF4"},
                    "system-blue-ic-dark": {"$value": "#5CB8FF"},
                }
            }
        )
    )
    content = ".x { color: var(--lq-color-system-blue-ic-light); }\n"
    assert _run_on(content, fake_tokens) == []


def test_reference_inside_block_comment_is_not_flagged(fake_tokens: Path):
    # A /* … */ note mentioning a (now-removed) token is prose, not a live
    # reference — it must not flag as unresolved (parity with no_raw_css_units).
    content = (
        ".x {\n"
        "  /* historical: var(--lq-color-removed) used to back this */\n"
        "  color: var(--lq-color-accent);\n"
        "}\n"
    )
    assert _run_on(content, fake_tokens) == []


def test_definition_inside_block_comment_does_not_resolve_a_real_reference(fake_tokens: Path):
    # A commented-out definition is not a real definition, so a live bare
    # reference to it stays unresolved (the strip is applied before BOTH passes).
    content = (
        ".x {\n"
        "  /* --lq-slider-ghost-x: 1rem; (removed) */\n"
        "  left: var(--lq-slider-ghost-x);\n"
        "}\n"
    )
    reports = _run_on(content, fake_tokens)
    assert len(reports) == 1
    assert "--lq-slider-ghost-x" in reports[0].message


def test_value_reference_is_not_mistaken_for_a_definition(fake_tokens: Path):
    # A ``var(--lq-foo)`` on the value side must not count as defining --lq-foo;
    # only a leading ``--lq-foo:`` declaration does.
    content = ".x { left: var(--lq-undef-a); width: var(--lq-undef-a); }\n"
    reports = _run_on(content, fake_tokens)
    assert len(reports) == 2


def test_real_styles_css_resolves(fake_tokens, monkeypatch):
    # Against the REAL manifest + real styles.css: every bare var() reference
    # resolves (design token or local custom prop). Run from the repo root.
    repo_root = Path(__file__).resolve().parent.parent
    styles = repo_root / "packages" / "@liquidify" / "react" / "src" / "styles.css"
    if not styles.exists():  # pragma: no cover - environment guard
        return
    # The real manifest is a build artifact. The CI "checker unit tests" job
    # runs this suite WITHOUT building tokens (cheap, Python-only), so the
    # manifest is absent there — every ref would falsely read as unresolved.
    # Skip when it is missing; the structural / verify jobs (which download the
    # built manifest) exercise the real resolution.
    manifest = repo_root / "packages" / "@liquidify" / "tokens" / "build" / "web" / "tokens.json"
    if not manifest.exists():  # pragma: no cover - environment guard
        pytest.skip("tokens.json not built (no manifest in this job)")
    monkeypatch.chdir(repo_root)
    mod._TOKEN_KEYS_CACHE = None
    reports = TokenRefsExist(changed_files=[], stage="pre-commit").run([styles])
    assert reports == [], [f"{r.line}: {r.message}" for r in reports]
