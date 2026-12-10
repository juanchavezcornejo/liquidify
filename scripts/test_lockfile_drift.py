"""Unit tests for scripts/checks/lockfile_drift.py."""
import pytest
from pathlib import Path

from scripts.checks.lockfile_drift import LockfileDrift
from scripts.lib.report import CheckReport


def _run_checker(files: list[str]) -> CheckReport:
    checker = LockfileDrift(
        changed_files=[Path(f) for f in files],
        stage="pre-commit",
    )
    return checker.run()


class TestNoManifestChanges:
    def test_no_files_at_all_passes(self):
        r = _run_checker([])
        assert r.passed

    def test_other_files_passes(self):
        r = _run_checker(["src/index.ts", "src/utils.ts"])
        assert r.passed

    def test_only_lockfile_passes(self):
        r = _run_checker(["pnpm-lock.yaml"])
        assert r.passed


class TestManifestWithLockfile:
    def test_root_manifest_plus_lockfile_passes(self):
        r = _run_checker(["package.json", "pnpm-lock.yaml"])
        assert r.passed

    def test_package_manifest_plus_lockfile_passes(self):
        r = _run_checker([
            "packages/@liquidify/glass/package.json",
            "pnpm-lock.yaml",
        ])
        assert r.passed

    def test_multiple_manifests_plus_lockfile_passes(self):
        r = _run_checker([
            "package.json",
            "packages/@liquidify/react/package.json",
            "pnpm-lock.yaml",
        ])
        assert r.passed


class TestManifestWithoutLockfile:
    @pytest.fixture(autouse=True)
    def _stub_head_text(self, monkeypatch):
        import scripts.checks.lockfile_drift as mod
        monkeypatch.setattr(mod, '_head_text', lambda _path: '')

    def test_root_manifest_without_lockfile_fails(self):
        r = _run_checker(["package.json"])
        assert not r.passed

    def test_package_manifest_without_lockfile_fails(self):
        r = _run_checker(["packages/@liquidify/glass/package.json"])
        assert not r.passed

    def test_multiple_manifests_without_lockfile_fails(self):
        r = _run_checker([
            "package.json",
            "packages/@liquidify/react/package.json",
            "apps/playground/package.json",
        ])
        assert not r.passed

    def test_manifest_with_other_files_but_no_lockfile_fails(self):
        r = _run_checker(["package.json", "src/index.ts", "README.md"])
        assert not r.passed

    def test_failure_message_mentions_pnpm_install(self):
        r = _run_checker(["package.json"])
        msg = r.findings[0].message
        assert "pnpm install" in msg.lower()


class TestStagesAndDiscovery:
    def test_stages_is_pre_commit_only(self):
        assert "pre-commit" in LockfileDrift.stages
        assert "commit-msg" not in LockfileDrift.stages
        assert "pre-push" not in LockfileDrift.stages

    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "lockfile_drift" in names


class TestChangedFilesFiltering:
    @pytest.fixture(autouse=True)
    def _stub_head_text(self, monkeypatch):
        import scripts.checks.lockfile_drift as mod
        monkeypatch.setattr(mod, '_head_text', lambda _path: '')
        # read_text may OSError for non-existent test paths; stub to return a
        # fake dep payload so the dep-change comparison always fires.
        _orig = Path.read_text
        monkeypatch.setattr(
            Path,
            'read_text',
            lambda self_path, **kw: (
                '{"dependencies":{"example":"1.0.0"}}'
                if self_path.name == 'package.json'
                else _orig(self_path, **kw)
            ),
        )

    def test_only_root_package_json_detected(self):
        r = _run_checker(["package.json", "README.md"])
        assert not r.passed

    def test_nested_package_json_detected(self):
        r = _run_checker(["apps/docs/package.json"])
        assert not r.passed

    def test_file_named_package_json_but_not_manifest_still_caught(self):
        r = _run_checker(["some/package.json"])
        assert not r.passed


class TestStandaloneTemplatesExempt:
    @pytest.fixture(autouse=True)
    def _stub_head_text(self, monkeypatch):
        import scripts.checks.lockfile_drift as mod

        monkeypatch.setattr(mod, "_head_text", lambda _path: "")
        _orig = Path.read_text
        monkeypatch.setattr(
            Path,
            "read_text",
            lambda self_path, **kw: (
                '{"dependencies":{"example":"1.0.0"}}'
                if self_path.name == "package.json"
                else _orig(self_path, **kw)
            ),
        )

    def test_template_manifest_without_lockfile_passes(self):
        # Standalone starter — not a workspace member, manages its own lockfile.
        r = _run_checker(["templates/liquidify-starter/package.json"])
        assert r.passed

    def test_examples_manifest_without_lockfile_passes(self):
        r = _run_checker(["examples/foo/package.json"])
        assert r.passed

    def test_skill_tooling_manifest_without_root_lockfile_passes(self):
        r = _run_checker(["skills/liquidify-docs-image/package.json"])
        assert r.passed
