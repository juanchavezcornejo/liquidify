"""Unit tests for scripts/checks/branch_protection.py."""
from unittest.mock import patch

from scripts.checks._base import REGISTRY
from scripts.checks.branch_protection import BranchProtection


def _run_checker(branch: str) -> list:
    with patch("scripts.checks.branch_protection.branch_name", return_value=branch):
        checker = BranchProtection()
        return checker.run([])


class TestValidBranches:
    def test_feature_branch_passes(self):
        r = _run_checker("LQ-201-test-branch")
        assert len(r) == 0

    def test_adr_branch_passes(self):
        r = _run_checker("adr-0005-new-decision")
        assert len(r) == 0

    def test_regression_branch_passes(self):
        r = _run_checker("rg-42-fix-component")
        assert len(r) == 0

    def test_simple_word_branch_passes(self):
        r = _run_checker("dev")
        assert len(r) == 0


class TestMainBranchBlocked:
    def test_main_is_rejected(self):
        r = _run_checker("main")
        assert len(r) > 0

    def test_main_rejection_message_mentions_feature_branches(self):
        r = _run_checker("main")
        msg = r[0].message.lower()
        assert "main" in msg
        assert "lq-" in msg


class TestDetachedHead:
    def test_detached_head_is_rejected(self):
        r = _run_checker("")
        assert len(r) > 0

    def test_detached_head_message_mentions_feature_branch(self):
        r = _run_checker("")
        msg = r[0].message.lower()
        assert "branch" in msg or "detached" in msg


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        discover_checkers()
        assert "branch_protection" in REGISTRY

    def test_checker_is_pre_commit_only(self):
        assert BranchProtection.stage == "pre-commit"
        assert "commit-msg" != BranchProtection.stage
        assert "pre-push" != BranchProtection.stage


class TestIntegration:
    def test_orchestrator_blocks_main(self, monkeypatch):
        from scripts.check import run_stage
        class _BP(BranchProtection):
            pass
        monkeypatch.setattr("scripts.check.discover_checkers", lambda: [_BP])
        monkeypatch.setattr("scripts.lib.git.changed_files", lambda *a, **kw: [])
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
