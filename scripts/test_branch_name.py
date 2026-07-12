"""Unit tests for scripts/checks/branch_name.py."""
from unittest.mock import patch

from scripts.checks.branch_name import PATTERNS, BranchName
from scripts.lib.report import CheckReport


def _run_checker(branch: str, stage: str = "pre-push") -> CheckReport:
    with patch("scripts.checks.branch_name.branch_name", return_value=branch):
        checker = BranchName(stage=stage)
        return checker.run()


class TestConstants:
    def test_patterns_count(self):
        assert len(PATTERNS) == 5

    def test_patterns_are_tuples(self):
        for item in PATTERNS:
            assert isinstance(item, tuple)
            assert len(item) == 2

    def test_has_main_pattern(self):
        patterns = [p for p, _ in PATTERNS]
        assert r"^main$" in patterns

    def test_has_lq_pattern(self):
        patterns = [p for p, _ in PATTERNS]
        lq = [p for p in patterns if r"\d{3,}" in p]
        assert len(lq) == 1
        assert r"\d{3,}" in lq[0]

    def test_has_adr_pattern(self):
        patterns = [p for p, _ in PATTERNS]
        adr = [p for p in patterns if "adr" in p]
        assert len(adr) == 1
        assert r"\d{4}" in adr[0]

    def test_has_rg_pattern(self):
        patterns = [p for p, _ in PATTERNS]
        rg = [p for p in patterns if "^rg-" in p]
        assert len(rg) == 1

    def test_has_audit_phase_pattern(self):
        patterns = [p for p, _ in PATTERNS]
        audit = [p for p in patterns if "audit-phase" in p]
        assert len(audit) == 1


class TestValidBranchNames:
    def test_main(self):
        r = _run_checker("main")
        assert r.passed

    def test_lq_with_description(self):
        r = _run_checker("LQ-201-orchestrator")
        assert r.passed

    def test_lq_minimal_description(self):
        r = _run_checker("LQ-300-x")
        assert r.passed

    def test_lq_long_number(self):
        r = _run_checker("LQ-99999-something")
        assert r.passed

    def test_lq_bucket_ticket(self):
        # Triage-bucket ids carry an uppercase letter suffix (LQ-70A / LQ-70B).
        r = _run_checker("LQ-70A-ship-now-fixes")
        assert r.passed

    def test_lq_bucket_ticket_b(self):
        r = _run_checker("LQ-70B-reusable-gates")
        assert r.passed

    def test_adr(self):
        r = _run_checker("adr-0004-coverage")
        assert r.passed

    def test_adr_minimal_description(self):
        r = _run_checker("adr-0001-a")
        assert r.passed

    def test_rg_with_mid(self):
        r = _run_checker("rg-tokens-rename")
        assert r.passed

    def test_rg_single_mid(self):
        r = _run_checker("rg-x-y")
        assert r.passed

    def test_rg_with_hyphens(self):
        r = _run_checker("rg-foo-bar-baz")
        assert r.passed

    def test_lq_with_hyphens(self):
        r = _run_checker("LQ-500-fix-login-bug")
        assert r.passed

    def test_adr_with_hyphens(self):
        r = _run_checker("adr-0005-arch-decision")
        assert r.passed

    def test_audit_phase(self):
        r = _run_checker("LQ-audit-phase-1-2")
        assert r.passed

    def test_audit_phase_single_number(self):
        r = _run_checker("LQ-audit-phase-1")
        assert r.passed


class TestInvalidBranchNames:
    def test_feature_prefix(self):
        r = _run_checker("feature/login")
        assert not r.passed

    def test_bugfix_prefix(self):
        r = _run_checker("bugfix/42")
        assert not r.passed

    def test_random_name(self):
        r = _run_checker("random")
        assert not r.passed

    def test_uppercase_lq(self):
        r = _run_checker("lq-201-test")
        assert not r.passed

    def test_lq_too_few_digits(self):
        r = _run_checker("LQ-12-test")
        assert not r.passed

    def test_lq_two_digits(self):
        r = _run_checker("LQ-99-test")
        assert not r.passed

    def test_lq_no_description(self):
        r = _run_checker("LQ-201")
        assert not r.passed

    def test_lq_description_uppercase(self):
        r = _run_checker("LQ-201-Test")
        assert not r.passed

    def test_adr_three_digits(self):
        r = _run_checker("adr-001-test")
        assert not r.passed

    def test_adr_five_digits(self):
        r = _run_checker("adr-00001-test")
        assert not r.passed

    def test_adr_no_description(self):
        r = _run_checker("adr-0004")
        assert not r.passed

    def test_rg_no_mid(self):
        r = _run_checker("rg-description")
        assert not r.passed

    def test_rg_no_description(self):
        r = _run_checker("rg-tokens")
        assert not r.passed

    def test_develop(self):
        r = _run_checker("develop")
        assert not r.passed

    def test_master(self):
        r = _run_checker("master")
        assert not r.passed

    def test_audit_phase_no_number(self):
        r = _run_checker("LQ-audit-phase")
        assert not r.passed

    def test_audit_phase_lowercase_lq(self):
        r = _run_checker("lq-audit-phase-1")
        assert not r.passed


class TestDetachedHead:
    def test_detached_head_fails(self):
        r = _run_checker("")
        assert not r.passed

    def test_detached_head_message_mentions_detached(self):
        r = _run_checker("")
        messages = [f.message for f in r.findings]
        assert any("detached HEAD" in m for m in messages)

    def test_detached_head_shows_patterns(self):
        r = _run_checker("")
        messages = [f.message for f in r.findings]
        assert any("LQ-201-orchestrator" in m for m in messages)


class TestErrorReport:
    def test_report_has_single_finding(self):
        r = _run_checker("bad-branch")
        assert len(r.findings) == 1

    def test_report_checker_name(self):
        r = _run_checker("bad-branch")
        assert r.findings[0].checker == "branch_name"

    def test_report_severity_is_error(self):
        r = _run_checker("bad-branch")
        assert r.findings[0].severity == "error"

    def test_report_contains_branch_name(self):
        r = _run_checker("my-branch")
        assert "my-branch" in r.findings[0].message

    def test_report_lists_all_patterns(self):
        r = _run_checker("bad")
        msg = r.findings[0].message
        for _, example in PATTERNS:
            assert example in msg


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "branch_name" in names

    def test_checker_has_correct_stages(self):
        assert "pre-push" in BranchName.stages
        assert "pre-commit" not in BranchName.stages
        assert "commit-msg" not in BranchName.stages

    def test_checker_stages_is_list(self):
        assert BranchName.stages == ["pre-push"]
