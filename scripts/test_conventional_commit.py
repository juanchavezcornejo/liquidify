"""Unit tests for scripts/checks/conventional_commit.py."""
import tempfile
from pathlib import Path

from scripts.checks.conventional_commit import (
    ALLOWED_TYPES,
    MAX_SUBJECT_LENGTH,
    NEEDS_LQ,
    LQ_SUFFIX_RE,
    SCOPE_CHARS_RE,
    SUBJECT_RE,
    ConventionalCommit,
)
from scripts.lib.report import CheckReport


def _run_checker(message: str) -> CheckReport:
    with tempfile.NamedTemporaryFile(mode="w", suffix=".txt", delete=False) as f:
        f.write(message)
        path = f.name
    checker = ConventionalCommit(stage="commit-msg", commit_msg_path=path)
    return checker.run()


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


class TestLQSuffixRegex:
    def test_matches_valid(self):
        assert LQ_SUFFIX_RE.match("add feature · LQ-100")
        assert LQ_SUFFIX_RE.match("fix bug · LQ-999")
        assert LQ_SUFFIX_RE.match("something · LQ-1000")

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
    def test_simple_feat_with_lq(self):
        r = _run_checker("feat: add feature · LQ-100")
        assert r.passed

    def test_fix_with_lq(self):
        r = _run_checker("fix: resolve bug · LQ-200")
        assert r.passed

    def test_refactor_with_lq(self):
        r = _run_checker("refactor: clean up code · LQ-300")
        assert r.passed

    def test_chore_no_lq_required(self):
        r = _run_checker("chore: update deps")
        assert r.passed

    def test_docs_no_lq_required(self):
        r = _run_checker("docs: update readme")
        assert r.passed

    def test_with_scope(self):
        r = _run_checker("feat(infra): add pipeline · LQ-400")
        assert r.passed

    def test_breaking_with_bang(self):
        r = _run_checker("feat!: breaking change · LQ-500")
        assert r.passed

    def test_breaking_with_bang_and_scope(self):
        r = _run_checker("feat(core)!: breaking · LQ-600")
        assert r.passed

    def test_breaking_with_footer(self):
        msg = "feat: add feature · LQ-700\n\nBREAKING CHANGE: drops old API"
        r = _run_checker(msg)
        assert r.passed

    def test_subject_exactly_72_chars(self):
        lq = " · LQ-100"
        available = MAX_SUBJECT_LENGTH - len("feat: ") - len(lq)
        desc = "x" * available
        subject = f"feat: {desc}{lq}"
        assert len(subject) == MAX_SUBJECT_LENGTH
        r = _run_checker(subject)
        assert r.passed

    def test_multiline_body(self):
        msg = (
            "feat: add feature · LQ-800\n"
            "\n"
            "Detailed description.\n"
            "More details."
        )
        r = _run_checker(msg)
        assert r.passed


class TestInvalidMessages:
    def test_empty_message(self):
        r = _run_checker("")
        assert not r.passed

    def test_missing_lq_for_feat(self):
        r = _run_checker("feat: no ticket reference")
        assert not r.passed

    def test_missing_lq_for_fix(self):
        r = _run_checker("fix: no ticket reference")
        assert not r.passed

    def test_missing_lq_for_refactor(self):
        r = _run_checker("refactor: no ticket reference")
        assert not r.passed

    def test_unknown_type(self):
        r = _run_checker("invalid: description")
        assert not r.passed

    def test_missing_colon(self):
        r = _run_checker("feat no colon · LQ-100")
        assert not r.passed

    def test_no_space_after_colon(self):
        r = _run_checker("feat:bad · LQ-100")
        assert not r.passed

    def test_subject_too_long(self):
        lq = " · LQ-100"
        available = MAX_SUBJECT_LENGTH - len("feat: ") - len(lq)
        desc = "x" * (available + 1)
        subject = f"feat: {desc}{lq}"
        assert len(subject) > MAX_SUBJECT_LENGTH
        r = _run_checker(subject)
        assert not r.passed

    def test_bad_scope_uppercase(self):
        r = _run_checker("feat(Bad): desc · LQ-100")
        assert not r.passed

    def test_bad_scope_leading_hyphen(self):
        r = _run_checker("feat(-bad): desc · LQ-100")
        assert not r.passed

    def test_lq_with_too_few_digits(self):
        r = _run_checker("feat: desc · LQ-12")
        assert not r.passed

    def test_lq_missing_space_before_dot(self):
        r = _run_checker("feat: desc· LQ-100")
        assert not r.passed


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "conventional_commit" in names

    def test_checker_has_correct_stages(self):
        assert "commit-msg" in ConventionalCommit.stages
        assert "pre-commit" not in ConventionalCommit.stages
        assert "pre-push" not in ConventionalCommit.stages
