"""Tests for material_tokens_generated_fresh checker."""
import shutil
from pathlib import Path

import pytest

# Get repo root dynamically (scripts/ is 1 level up from test_*.py)
REPO = Path(__file__).resolve().parent.parent

# The two integration tests shell out to the Node generator, which calls
# `pnpm exec biome format`. The `checks-self-test` CI job is Python-only
# (no pnpm, no Node toolchain setup) by design — skip there rather than fail.
_requires_pnpm = pytest.mark.skipif(
    shutil.which("pnpm") is None,
    reason="pnpm not on PATH — integration tests require pnpm for biome formatting",
)


def test_checker_is_importable():
    from scripts.checks.material_tokens_generated_fresh import MaterialTokensGeneratedFresh
    assert MaterialTokensGeneratedFresh.name == "material_tokens_generated_fresh"
    assert MaterialTokensGeneratedFresh.stage == "pre-commit"


def test_file_globs_cover_all_inputs():
    from scripts.checks.material_tokens_generated_fresh import MaterialTokensGeneratedFresh
    globs = MaterialTokensGeneratedFresh.file_globs
    assert any("ios/material.json" in g for g in globs), "Must watch ios/material.json"
    assert any("ipados/material.json" in g for g in globs), "Must watch ipados/material.json"
    assert any("macos/material.json" in g for g in globs), "Must watch macos/material.json"
    assert any("material-tokens.generated" in g for g in globs), "Must watch generated outputs"
    assert any("material-tokens.mjs" in g for g in globs), "Must watch the generator itself"


@_requires_pnpm
def test_checker_passes_when_fresh(monkeypatch):
    """Should return no reports when codegen output is up-to-date."""
    monkeypatch.chdir(REPO)
    from scripts.checks.material_tokens_generated_fresh import MaterialTokensGeneratedFresh
    checker = MaterialTokensGeneratedFresh()
    reports = checker.run([])
    assert reports == [], f"Expected no reports when fresh, got: {[r.message for r in reports]}"


@_requires_pnpm
def test_checker_fails_when_stale(monkeypatch):
    """Should return an error report when generated files are stale."""
    monkeypatch.chdir(REPO)
    from scripts.checks.material_tokens_generated_fresh import MaterialTokensGeneratedFresh
    stale_file = REPO / "packages/@liquidify/glass/src/layers/generated/material-tokens.generated.ts"
    original = stale_file.read_text()
    stale_file.write_text(original + "\n// stale\n")
    try:
        checker = MaterialTokensGeneratedFresh()
        reports = checker.run([stale_file])
        assert len(reports) == 1
        assert reports[0].severity == "error"
        assert "material-tokens" in reports[0].message.lower() or "stale" in reports[0].message.lower()
    finally:
        stale_file.write_text(original)
