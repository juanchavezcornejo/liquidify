"""Unit tests for scripts/checks/token_category.py (checker: token_category).

The raw token source files at
``packages/@liquidify/tokens/src/raw/<platform>/<category>.json`` are the
single source of truth for the Style Dictionary build. The canonical category
vocabulary is declared once in ``style-dictionary.config.ts`` (the ``CATEGORIES``
array). The build glob ``src/raw/<platform>/**/*.json`` swallows *every* JSON
file in the tree, so a typo'd category filename (``colour.json``) or a wrong
top-level key (a ``color.json`` whose root key got renamed to ``colors``) is
emitted silently as ``--lq-colour-*`` / ``--lq-colors-*`` and no other checker
catches it. This checker pins the category vocabulary so source can only ever
declare a known category.
"""

import json
from pathlib import Path

from scripts.checks.token_category import TokenCategory

REPO_ROOT = Path(__file__).resolve().parent.parent
RAW_ROOT = REPO_ROOT / "packages" / "@liquidify" / "tokens" / "src" / "raw"


def _run(tmp_path: Path, rel: str, payload) -> list:
    """Write *payload* (dict, serialised to JSON) at *rel* under tmp_path and scan."""
    src = tmp_path / rel
    src.parent.mkdir(parents=True, exist_ok=True)
    if isinstance(payload, (dict, list)):
        src.write_text(json.dumps(payload))
    else:
        src.write_text(payload)
    return TokenCategory(changed_files=[], stage="pre-commit").run([src])


RAW = "packages/@liquidify/tokens/src/raw/ios"


# --- passing cases ---------------------------------------------------------


def test_known_category_with_matching_top_key_passes(tmp_path):
    reports = _run(tmp_path, f"{RAW}/space.json", {"space": {"$type": "dimension"}})
    assert reports == [], [r.message for r in reports]


def test_system_color_alias_top_key_passes(tmp_path):
    # system-color.json deliberately carries the `color` top-level key.
    reports = _run(
        tmp_path, f"{RAW}/system-color.json", {"color": {"$type": "color"}}
    )
    assert reports == [], [r.message for r in reports]


def test_material_codegen_category_passes(tmp_path):
    # material.json is a codegen-only source: `material` (+ optional `vibrant`).
    reports = _run(
        tmp_path,
        f"{RAW}/material.json",
        {"material": {"regular": {}}, "vibrant": {"fills": {}}},
    )
    assert reports == [], [r.message for r in reports]


def test_non_raw_token_json_is_ignored(tmp_path):
    # Files outside src/raw/<platform>/ are out of scope (figma extracts, etc.).
    reports = _run(
        tmp_path,
        "packages/@liquidify/tokens/src/figma/ios-26-colors-default.json",
        {"colors": {}, "semantic": {}},
    )
    assert reports == []


# --- failing cases (the bugs the checker exists to catch) ------------------


def test_unknown_category_filename_is_flagged(tmp_path):
    # `colour.json` is a typo'd category — SD would emit --lq-colour-*.
    reports = _run(tmp_path, f"{RAW}/colour.json", {"colour": {"accent": {}}})
    assert len(reports) >= 1
    assert any("colour" in r.message for r in reports)
    assert all(r.severity == "error" for r in reports)


def test_unknown_filename_with_known_top_key_still_flagged(tmp_path):
    # filename `spacing.json` is not a category even though the data shape is fine.
    reports = _run(tmp_path, f"{RAW}/spacing.json", {"space": {}})
    assert len(reports) >= 1
    assert any("spacing" in r.message for r in reports)


def test_top_level_key_mismatch_is_flagged(tmp_path):
    # color.json whose root key got renamed to `colors` — emits --lq-colors-*.
    reports = _run(tmp_path, f"{RAW}/color.json", {"colors": {"accent": {}}})
    assert len(reports) >= 1
    assert any("colors" in r.message for r in reports)


def test_unknown_top_level_key_in_known_file_is_flagged(tmp_path):
    # space.json gains a stray non-category top-level key.
    reports = _run(
        tmp_path, f"{RAW}/space.json", {"space": {}, "spaces": {"xl": {}}}
    )
    assert len(reports) >= 1
    assert any("spaces" in r.message for r in reports)


def test_invalid_json_is_flagged(tmp_path):
    reports = _run(tmp_path, f"{RAW}/space.json", "{ this is not json ")
    assert len(reports) >= 1
    assert all(r.severity == "error" for r in reports)


# --- guard: the real token tree must satisfy the rule ----------------------


def test_real_raw_token_files_pass():
    files = sorted(RAW_ROOT.glob("*/*.json"))
    assert files, f"no raw token files found under {RAW_ROOT}"
    reports = TokenCategory(changed_files=[], stage="pre-commit").run(files)
    assert reports == [], [f"{r.file}:{r.line}: {r.message}" for r in reports]


def test_canonical_categories_are_loaded():
    # The vocabulary must be sourced from style-dictionary.config.ts, not a
    # frozen copy — adding a category there should not require editing the
    # checker. Sanity-check a few known members resolve.
    cats = TokenCategory._canonical_categories()
    for expected in ("color", "space", "radius", "glass-engine", "system-color"):
        assert expected in cats, f"{expected!r} missing from canonical set {cats}"
