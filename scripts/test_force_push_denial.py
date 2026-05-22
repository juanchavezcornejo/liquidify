"""Unit tests for scripts/checks/force_push_denial.py."""
import subprocess
from unittest.mock import patch

import pytest

from scripts.checks.force_push_denial import ForcePushDenial
from scripts.lib.report import CheckReport


ZERO_SHA = "0" * 40
ANCIENT_SHA = "a" * 40
LOCAL_SHA = "b" * 40
REMOTE_SHA = "c" * 40


def _run_checker(refs: list[tuple[str, str, str, str]]) -> CheckReport:
    checker = ForcePushDenial(stage="pre-push")
    checker._refs = refs
    return checker.run()


class TestFastForward:
    def test_single_fast_forward_passes(self, monkeypatch):
        def fake_run(*args, **kwargs):
            return subprocess.CompletedProcess(args[0] if args else [], 0)

        monkeypatch.setattr(subprocess, "run", fake_run)
        r = _run_checker([("refs/heads/main", LOCAL_SHA, "refs/heads/main", REMOTE_SHA)])
        assert r.passed

    def test_multiple_fast_forwards_pass(self, monkeypatch):
        called = []

        def fake_run(cmd, *args, **kwargs):
            called.append(cmd)
            return subprocess.CompletedProcess(cmd, 0)

        monkeypatch.setattr(subprocess, "run", fake_run)
        r = _run_checker([
            ("refs/heads/feat-a", "b" * 40, "refs/heads/feat-a", "c" * 40),
            ("refs/heads/feat-b", "d" * 40, "refs/heads/feat-b", "e" * 40),
        ])
        assert r.passed
        assert len(called) == 2


class TestNewBranch:
    def test_new_branch_allowed(self, monkeypatch):
        def fake_run(*args, **kwargs):
            raise AssertionError("should not run merge-base for new branch")

        monkeypatch.setattr(subprocess, "run", fake_run)
        r = _run_checker([("refs/heads/new-feat", LOCAL_SHA, "refs/heads/new-feat", ZERO_SHA)])
        assert r.passed


class TestBranchDelete:
    def test_branch_delete_rejected(self):
        r = _run_checker([("refs/heads/old-branch", ZERO_SHA, "refs/heads/old-branch", REMOTE_SHA)])
        assert not r.passed

    def test_branch_delete_message_contains_ref(self):
        r = _run_checker([("refs/heads/to-delete", ZERO_SHA, "refs/heads/to-delete", REMOTE_SHA)])
        assert not r.passed
        assert len(r.findings) == 1
        assert "refs/heads/to-delete" in r.findings[0].message
        assert "delete" in r.findings[0].message.lower()


class TestForcePush:
    def test_force_push_rejected(self, monkeypatch):
        def fake_run(cmd, *args, **kwargs):
            return subprocess.CompletedProcess(cmd, 1)

        monkeypatch.setattr(subprocess, "run", fake_run)
        r = _run_checker([("refs/heads/main", LOCAL_SHA, "refs/heads/main", ANCIENT_SHA)])
        assert not r.passed

    def test_force_push_message_names_orphaned_sha(self, monkeypatch):
        short = REMOTE_SHA[:7]

        def fake_run(cmd, *args, **kwargs):
            return subprocess.CompletedProcess(cmd, 1)

        monkeypatch.setattr(subprocess, "run", fake_run)
        r = _run_checker([("refs/heads/deploy", LOCAL_SHA, "refs/heads/deploy", REMOTE_SHA)])
        assert not r.passed
        assert len(r.findings) == 1
        assert short in r.findings[0].message

    def test_multiple_refs_reports_all_violations(self, monkeypatch):
        def fake_run(cmd, *args, **kwargs):
            cmd_str = " ".join(cmd) if isinstance(cmd, list) else str(cmd)
            if "a" * 40 in cmd_str:
                return subprocess.CompletedProcess(cmd, 1)
            return subprocess.CompletedProcess(cmd, 0)

        monkeypatch.setattr(subprocess, "run", fake_run)
        refs = [
            ("refs/heads/bad", LOCAL_SHA, "refs/heads/bad", "a" * 40),
            ("refs/heads/good", LOCAL_SHA, "refs/heads/good", REMOTE_SHA),
        ]
        r = _run_checker(refs)
        assert not r.passed
        assert len(r.findings) == 1
        assert "refs/heads/bad" in r.findings[0].message


class TestMergeBaseIsAncestor:
    def test_ancestor_exit_0_is_fast_forward(self, monkeypatch):
        def fake_run(cmd, *args, **kwargs):
            assert "--is-ancestor" in cmd
            return subprocess.CompletedProcess(cmd, 0)

        monkeypatch.setattr(subprocess, "run", fake_run)
        r = _run_checker([("refs/heads/main", LOCAL_SHA, "refs/heads/main", REMOTE_SHA)])
        assert r.passed

    def test_non_ancestor_exit_1_is_force_push(self, monkeypatch):
        def fake_run(cmd, *args, **kwargs):
            return subprocess.CompletedProcess(cmd, 1)

        monkeypatch.setattr(subprocess, "run", fake_run)
        r = _run_checker([("refs/heads/main", LOCAL_SHA, "refs/heads/main", ANCIENT_SHA)])
        assert not r.passed

    def test_merge_base_called_with_correct_args(self, monkeypatch):
        called_args = []

        def fake_run(cmd, *args, **kwargs):
            called_args.append(cmd)
            return subprocess.CompletedProcess(cmd, 0)

        monkeypatch.setattr(subprocess, "run", fake_run)
        _run_checker([("refs/heads/dev", LOCAL_SHA, "refs/heads/dev", REMOTE_SHA)])
        assert len(called_args) == 1
        cmd = called_args[0]
        assert "merge-base" in cmd
        assert "--is-ancestor" in cmd
        assert REMOTE_SHA in cmd
        assert LOCAL_SHA in cmd


class TestMixedScenarios:
    def test_delete_and_force_push_both_rejected(self, monkeypatch):
        def fake_run(cmd, *args, **kwargs):
            return subprocess.CompletedProcess(cmd, 1)

        monkeypatch.setattr(subprocess, "run", fake_run)
        r = _run_checker([
            ("refs/heads/deleted", ZERO_SHA, "refs/heads/deleted", REMOTE_SHA),
            ("refs/heads/forced", LOCAL_SHA, "refs/heads/forced", ANCIENT_SHA),
        ])
        assert not r.passed
        assert len(r.findings) == 2

    def test_new_branch_and_fast_forward_both_pass(self, monkeypatch):
        def fake_run(cmd, *args, **kwargs):
            return subprocess.CompletedProcess(cmd, 0)

        monkeypatch.setattr(subprocess, "run", fake_run)
        r = _run_checker([
            ("refs/heads/new-one", LOCAL_SHA, "refs/heads/new-one", ZERO_SHA),
            ("refs/heads/existing", LOCAL_SHA, "refs/heads/existing", REMOTE_SHA),
        ])
        assert r.passed


class TestEmptyRefs:
    def test_no_refs_passes(self):
        r = _run_checker([])
        assert r.passed

    def test_no_refs_zero_findings(self):
        r = _run_checker([])
        assert len(r.findings) == 0


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "force_push_denial" in names

    def test_checker_correct_stages(self):
        assert "pre-push" in ForcePushDenial.stages
        assert "pre-commit" not in ForcePushDenial.stages
        assert "commit-msg" not in ForcePushDenial.stages


class TestPrePushRefsIntegration:
    def test_refs_empty_when_no_stdin(self, monkeypatch):
        monkeypatch.setattr("scripts.lib.git._pre_push_refs_cache", [])
        from scripts.lib.git import pre_push_refs
        assert pre_push_refs() == []

    def test_refs_populated_after_changed_files(self, monkeypatch):
        fake_refs = [("refs/heads/x", "a" * 40, "refs/heads/x", "b" * 40)]
        monkeypatch.setattr("scripts.lib.git._pre_push_refs_cache", fake_refs)
        from scripts.lib.git import pre_push_refs
        assert pre_push_refs() == fake_refs
