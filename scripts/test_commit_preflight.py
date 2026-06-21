"""Unit tests for scripts/tools/commit_preflight.py (B4)."""

from scripts.tools.commit_preflight import preflight

CO = "Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"


def test_valid_feat_passes():
    passed, errors, _ = preflight(f"feat: add the thing · LQ-710\n\n{CO}")
    assert passed and errors == []


def test_subject_too_long_rejected():
    passed, errors, _ = preflight(f"feat: {'x' * 80} · LQ-710")
    assert not passed
    assert any("max 72" in e for e in errors)


def test_unparseable_subject_rejected():
    passed, errors, _ = preflight("just some words")
    assert not passed
    assert any("type[(scope)]" in e for e in errors)


def test_feat_without_lq_rejected():
    passed, errors, _ = preflight("feat: add the thing")
    assert not passed
    assert any("LQ-NNN" in e for e in errors)


def test_docs_without_lq_passes():
    # docs is not in NEEDS_LQ.
    passed, errors, _ = preflight(f"docs: tweak the readme\n\n{CO}")
    assert passed, errors


def test_bad_scope_rejected():
    # An uppercase/underscore scope is not captured by SUBJECT_RE's scope group,
    # so the whole subject reads as unparseable format — still rejected.
    passed, errors, _ = preflight("feat(Bad_Scope): x · LQ-710")
    assert not passed and errors


def test_test_file_without_probe_rejected():
    passed, errors, _ = preflight("test: add a test · LQ-710", has_test_file=True)
    assert not passed
    assert any("Mutation-Probe" in e for e in errors)


def test_test_file_with_probe_passes():
    msg = f"test: add a test · LQ-710\n\nMutation-Probe: flip the assert\n{CO}"
    passed, errors, _ = preflight(msg, has_test_file=True)
    assert passed, errors


def test_missing_co_author_is_warning_not_error():
    passed, errors, warnings = preflight("feat: add the thing · LQ-710")
    assert passed  # the gate ignores Co-Authored-By
    assert errors == []
    assert any("Co-Authored-By" in w for w in warnings)


def test_empty_message_rejected():
    passed, errors, _ = preflight("   ")
    assert not passed and errors
