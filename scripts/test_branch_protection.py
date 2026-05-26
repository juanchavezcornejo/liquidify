"""Unit tests for scripts/checks/branch_protection.py."""
from unittest.mock import patch

from scripts.checks.branch_protection import BranchProtection
from scripts.lib.report import CheckReport


def _run_checker(branch: str) -> CheckReport:
    with patch("scripts.checks.branch_protection.branch_name", return_value=branch):
        checker = BranchProtection(stage="pre-commit")
        checker._changed_files = ["src/dummy.ts"]
        return checker.run()


class TestValidBranches:
    def test_feature_branch_passes(self):
        r = _run_checker("LQ-201-test-branch")
        assert r.passed

    def test_adr_branch_passes(self):
        r = _run_checker("adr-0005-new-decision")
        assert r.passed

    def test_regression_branch_passes(self):
        r = _run_checker("rg-42-fix-component")
        assert r.passed

    def test_simple_word_branch_passes(self):
        r = _run_checker("dev")
        assert r.passed


class TestMainBranchBlocked:
    def test_main_is_rejected(self):
        r = _run_checker("main")
        assert not r.passed

    def test_main_rejection_message_mentions_feature_branches(self):
        r = _run_checker("main")
        msg = r.findings[0].message.lower()
        assert "main" in msg
        assert "lq-" in msg


class TestDetachedHead:
    def test_detached_head_is_rejected(self):
        r = _run_checker("")
        assert not r.passed

    def test_detached_head_message_mentions_feature_branch(self):
        r = _run_checker("")
        msg = r.findings[0].message.lower()
        assert "branch" in msg or "detached" in msg


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "branch_protection" in names

    def test_checker_is_pre_commit_only(self):
        assert "pre-commit" in BranchProtection.stages
        assert "commit-msg" not in BranchProtection.stages
        assert "pre-push" not in BranchProtection.stages


class TestIntegration:
    def test_orchestrator_blocks_main(self, monkeypatch):
        from scripts.check import run_stage
        class _BP(BranchProtection):
            pass
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_BP])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: ["src/dummy.ts"])
        monkeypatch.setattr("scripts.checks.branch_protection.branch_name", lambda: "main")
        code = run_stage("pre-commit")
        assert code == 1

    def test_orchestrator_allows_feature(self, monkeypatch):
        from scripts.check import run_stage
        class _BP(BranchProtection):
            pass
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_BP])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
        monkeypatch.setattr("scripts.checks.branch_protection.branch_name", lambda: "LQ-211-test")
        code = run_stage("pre-commit")
        assert code == 0
