"""Unit tests for scripts/checks/conventional_commit.py."""
from pathlib import Path

import pytest

from scripts.checks.conventional_commit import (
    ALLOWED_TYPES,
    MAX_HEADER_LENGTH,
    MAX_SUBJECT_LENGTH,
    NEEDS_LQ,
    LQ_SUFFIX_RE,
    SCOPE_CHARS_RE,
    SUBJECT_RE,
    ConventionalCommit,
)
from scripts.tools.commit_preflight import preflight


def _run_checker(message, tmp_path):
    git_dir = tmp_path / ".git"
    git_dir.mkdir(parents=True, exist_ok=True)
    (git_dir / "COMMIT_EDITMSG").write_text(message)


class TestConstants:
    def test_allowed_types_includes_required(self):
        for t in ("feat", "fix", "refactor", "perf", "docs", "test",
                   "build", "ci", "chore", "style", "revert"):
            assert t in ALLOWED_TYPES

    def test_needs_lq_types(self):
        assert "feat" in NEEDS_LQ
        assert "fix" in NEEDS_LQ
        assert "refactor" in NEEDS_LQ
        assert "docs" not in NEEDS_LQ
        assert "chore" not in NEEDS_LQ

    def test_max_subject_length_is_72(self):
        assert MAX_SUBJECT_LENGTH == 72
        assert MAX_HEADER_LENGTH == 100


class TestLQSuffixRegex:
    def test_matches_valid(self):
        assert LQ_SUFFIX_RE.match("add feature · LQ-100")
        assert LQ_SUFFIX_RE.match("fix bug · LQ-999")
        assert LQ_SUFFIX_RE.match("something · LQ-1000")

    def test_matches_bucket_ticket(self):
        # Triage-bucket ids carry an uppercase letter suffix (LQ-70A / LQ-70B).
        assert LQ_SUFFIX_RE.match("fix bug · LQ-70A")
        assert LQ_SUFFIX_RE.match("add gate · LQ-70B")

    def test_rejects_missing_space_before_dot(self):
        assert not LQ_SUFFIX_RE.match("add feature· LQ-100")

    def test_rejects_no_lq(self):
        assert not LQ_SUFFIX_RE.match("add feature")

    def test_rejects_lq_with_too_few_digits(self):
        assert not LQ_SUFFIX_RE.match("add feature · LQ-12")


class TestScopeRegex:
    def test_valid_simple(self):
        assert SCOPE_CHARS_RE.match("infra")

    def test_valid_kebab(self):
        assert SCOPE_CHARS_RE.match("my-scope")

    def test_rejects_uppercase(self):
        assert not SCOPE_CHARS_RE.match("MyScope")

    def test_rejects_leading_hyphen(self):
        assert not SCOPE_CHARS_RE.match("-bad")

    def test_rejects_trailing_hyphen(self):
        assert not SCOPE_CHARS_RE.match("bad-")


class TestSubjectRegex:
    def test_simple_feat(self):
        m = SUBJECT_RE.match("feat: add thing")
        assert m
        assert m.group("type") == "feat"
        assert m.group("scope") is None
        assert m.group("breaking") is None
        assert m.group("description") == "add thing"

    def test_feat_with_scope(self):
        m = SUBJECT_RE.match("feat(infra): add thing")
        assert m
        assert m.group("type") == "feat"
        assert m.group("scope") == "infra"
        assert m.group("breaking") is None

    def test_breaking_bang(self):
        m = SUBJECT_RE.match("feat!: breaking change")
        assert m
        assert m.group("breaking") == "!"

    def test_breaking_bang_with_scope(self):
        m = SUBJECT_RE.match("feat(core)!: breaking change")
        assert m
        assert m.group("type") == "feat"
        assert m.group("scope") == "core"
        assert m.group("breaking") == "!"

    def test_all_types_match(self):
        for t in ALLOWED_TYPES:
            m = SUBJECT_RE.match(f"{t}: description")
            assert m, f"Type {t} should match"

    def test_rejects_unknown_type(self):
        assert not SUBJECT_RE.match("unknown: description")

    def test_rejects_missing_colon(self):
        assert not SUBJECT_RE.match("feat add thing")

    def test_rejects_no_space_after_colon(self):
        assert not SUBJECT_RE.match("feat:no space")

    def test_rejects_empty_description(self):
        assert not SUBJECT_RE.match("feat: ")


class TestValidMessages:
    def test_simple_feat_with_lq(self, monkeypatch, tmp_path):
        _run_checker("feat: add feature · LQ-100", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) == 0

    def test_fix_with_lq(self, monkeypatch, tmp_path):
        _run_checker("fix: resolve bug · LQ-200", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) == 0

    def test_refactor_with_lq(self, monkeypatch, tmp_path):
        _run_checker("refactor: clean up code · LQ-300", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) == 0

    def test_chore_no_lq_required(self, monkeypatch, tmp_path):
        _run_checker("chore: update deps", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) == 0

    def test_docs_no_lq_required(self, monkeypatch, tmp_path):
        _run_checker("docs: update readme", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) == 0

    def test_with_scope(self, monkeypatch, tmp_path):
        _run_checker("feat(infra): add pipeline · LQ-400", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) == 0

    def test_breaking_with_bang(self, monkeypatch, tmp_path):
        _run_checker("feat!: breaking change · LQ-500", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) == 0

    def test_breaking_with_bang_and_scope(self, monkeypatch, tmp_path):
        _run_checker("feat(core)!: breaking · LQ-600", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) == 0

    def test_breaking_with_footer(self, monkeypatch, tmp_path):
        msg = "feat: add feature · LQ-700" + chr(10) + chr(10) + "BREAKING CHANGE: drops old API"
        _run_checker(msg, tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) == 0

    def test_subject_exactly_72_chars(self, monkeypatch, tmp_path):
        lq = " · LQ-100"
        subject = f"feat: {'x' * MAX_SUBJECT_LENGTH}{lq}"
        _run_checker(subject, tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) == 0

    def test_multiline_body(self, monkeypatch, tmp_path):
        msg = "feat: add feature · LQ-800\n\nDetailed description.\nMore details."
        _run_checker(msg, tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) == 0


class TestInvalidMessages:
    def test_empty_message(self, monkeypatch, tmp_path):
        _run_checker("", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0

    def test_missing_lq_for_feat(self, monkeypatch, tmp_path):
        _run_checker("feat: no ticket reference", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0

    def test_missing_lq_for_fix(self, monkeypatch, tmp_path):
        _run_checker("fix: no ticket reference", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0

    def test_missing_lq_for_refactor(self, monkeypatch, tmp_path):
        _run_checker("refactor: no ticket reference", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0

    def test_unknown_type(self, monkeypatch, tmp_path):
        _run_checker("invalid: description", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0

    def test_missing_colon(self, monkeypatch, tmp_path):
        _run_checker("feat no colon · LQ-100", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0

    def test_no_space_after_colon(self, monkeypatch, tmp_path):
        _run_checker("feat:bad · LQ-100", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0

    def test_subject_too_long(self, monkeypatch, tmp_path):
        lq = " · LQ-100"
        subject = f"feat: {'x' * (MAX_SUBJECT_LENGTH + 1)}{lq}"
        _run_checker(subject, tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0

    def test_bad_scope_uppercase(self, monkeypatch, tmp_path):
        _run_checker("feat(Bad): desc · LQ-100", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0

    def test_bad_scope_leading_hyphen(self, monkeypatch, tmp_path):
        _run_checker("feat(-bad): desc · LQ-100", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0

    def test_lq_with_too_few_digits(self, monkeypatch, tmp_path):
        _run_checker("feat: desc · LQ-12", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0

    def test_lq_missing_space_before_dot(self, monkeypatch, tmp_path):
        _run_checker("feat: desc· LQ-100", tmp_path)
        monkeypatch.chdir(tmp_path)
        reports = ConventionalCommit().run([])
        assert len(reports) > 0


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        discover_checkers()
        from scripts.checks._base import REGISTRY
        assert "conventional_commit" in REGISTRY

    def test_checker_has_correct_stage(self):
        assert ConventionalCommit.stage == "commit-msg"


@pytest.mark.parametrize(("header", "valid"), [
    ("fix: publish current guide paths and retain example evidence for verification · LQ-919", True),
    ("docs: " + "a" * 73, False),
    ("fix(ui)!: " + "a" * 72 + " · LQ-70B", True),
    ("fix: " + "a" * 73 + " · LQ-919", False),
    ("docs: " + "a" * 72 + " · LQ-12", False),
    ("fix:  · LQ-919", False),
    ("docs(scope): " + "a" * 72 + " · LQ-123456789", True),
    ("docs(scope): " + "a" * 72 + " · LQ-1234567890", False),
])
def test_preflight_and_hook_agree_on_summary_and_header(header, valid, monkeypatch, tmp_path):
    _run_checker(header, tmp_path)
    monkeypatch.chdir(tmp_path)
    assert preflight(header)[0] is valid
    assert (not ConventionalCommit().run([])) is valid
