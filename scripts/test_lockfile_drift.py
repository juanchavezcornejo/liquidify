"""Unit tests for scripts/checks/lockfile_drift.py · LQ-217.

Behavior under test (post LQ-232 narrowing):
- Edits to package.json fields outside the dependency maps do NOT trigger
  the check (e.g. adding a `scripts:` entry).
- Edits to `dependencies` / `devDependencies` / `peerDependencies` /
  `optionalDependencies` without a staged pnpm-lock.yaml DO trigger.
- Fail-closed: if the staged/HEAD diff cannot be inspected, the check
  still flags the manifest.
"""
from pathlib import Path

import pytest

from scripts.checks.lockfile_drift import (
    DEP_FIELDS,
    LockfileDrift,
    _dep_map,
    manifest_touches_deps,
)


def _run_checker(
    files: list[str],
    *,
    deps_touched: bool | dict[str, bool] = True,
    monkeypatch: pytest.MonkeyPatch | None = None,
):
    """Run with an injected dep-touch decision so we don't shell out to git."""
    if monkeypatch is not None:
        if isinstance(deps_touched, dict):
            def _fake(p: Path, lookup: dict = deps_touched) -> bool:
                return lookup.get(p.as_posix(), True)
        else:
            def _fake(p: Path, value: bool = deps_touched) -> bool:
                return value
        monkeypatch.setattr(LockfileDrift, "_dep_check", staticmethod(_fake))

    checker = LockfileDrift(
        changed_files=[Path(f) for f in files],
        stage="pre-commit",
    )
    return checker.run()


class TestDepMap:
    def test_all_fields_extracted(self) -> None:
        obj = {
            "dependencies": {"a": "1"},
            "devDependencies": {"b": "2"},
            "peerDependencies": {"c": "3"},
            "optionalDependencies": {"d": "4"},
            "scripts": {"build": "x"},
        }
        out = _dep_map(obj)
        assert out["dependencies"] == {"a": "1"}
        assert out["devDependencies"] == {"b": "2"}
        assert out["peerDependencies"] == {"c": "3"}
        assert out["optionalDependencies"] == {"d": "4"}
        assert "scripts" not in out

    def test_missing_fields_default_empty(self) -> None:
        out = _dep_map({"name": "x"})
        for f in DEP_FIELDS:
            assert out[f] == {}

    def test_none_returns_empty_dict(self) -> None:
        assert _dep_map(None) == {}


class TestNoManifestChanges:
    def test_no_files_passes(self, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run_checker([], monkeypatch=monkeypatch)
        assert r.passed

    def test_only_other_files_passes(self, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run_checker(["src/index.ts", "README.md"], monkeypatch=monkeypatch)
        assert r.passed

    def test_only_lockfile_passes(self, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run_checker(["pnpm-lock.yaml"], monkeypatch=monkeypatch)
        assert r.passed


class TestManifestWithLockfile:
    def test_root_manifest_plus_lockfile_passes(self, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run_checker(["package.json", "pnpm-lock.yaml"], monkeypatch=monkeypatch)
        assert r.passed

    def test_package_manifest_plus_lockfile_passes(self, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run_checker(
            ["packages/@liquidify/glass/package.json", "pnpm-lock.yaml"],
            monkeypatch=monkeypatch,
        )
        assert r.passed


class TestManifestDepChangesWithoutLockfile:
    def test_root_manifest_dep_change_fails(self, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run_checker(["package.json"], deps_touched=True, monkeypatch=monkeypatch)
        assert not r.passed

    def test_package_manifest_dep_change_fails(self, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run_checker(
            ["packages/@liquidify/glass/package.json"],
            deps_touched=True,
            monkeypatch=monkeypatch,
        )
        assert not r.passed

    def test_message_mentions_pnpm_install(self, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run_checker(["package.json"], deps_touched=True, monkeypatch=monkeypatch)
        assert "pnpm install" in r.findings[0].message.lower()

    def test_message_mentions_dependency_map(self, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run_checker(["package.json"], deps_touched=True, monkeypatch=monkeypatch)
        assert "dependency map" in r.findings[0].message.lower()


class TestManifestScriptOnlyChange:
    def test_scripts_only_passes(self, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run_checker(["package.json"], deps_touched=False, monkeypatch=monkeypatch)
        assert r.passed

    def test_one_dep_one_scripts_only_one_flag(self, monkeypatch: pytest.MonkeyPatch) -> None:
        decision = {
            "package.json": True,                      # touched deps
            "apps/playground/package.json": False,     # scripts only
        }
        r = _run_checker(
            ["package.json", "apps/playground/package.json"],
            deps_touched=decision,
            monkeypatch=monkeypatch,
        )
        assert not r.passed
        assert len(r.findings) == 1
        assert r.findings[0].file == "package.json"


class TestStagesAndDiscovery:
    def test_stages_is_pre_commit_only(self) -> None:
        assert LockfileDrift.stages == ["pre-commit"]

    def test_severity_is_error(self) -> None:
        assert LockfileDrift.severity == "error"

    def test_name(self) -> None:
        assert LockfileDrift.name == "lockfile_drift"


class TestChangedFilesFiltering:
    def test_nested_package_json_detected(self, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run_checker(
            ["apps/playground/package.json"],
            deps_touched=True,
            monkeypatch=monkeypatch,
        )
        assert not r.passed

    def test_file_named_package_json_in_unusual_path(self, monkeypatch: pytest.MonkeyPatch) -> None:
        # Files named package.json anywhere are treated as manifests — the
        # checker does not (and need not) distinguish; the dep-check still
        # decides whether to flag.
        r = _run_checker(
            ["fixtures/package.json"], deps_touched=True, monkeypatch=monkeypatch,
        )
        assert not r.passed


class TestRealGitIntegration:
    """Smoke test the un-mocked path via a temp git repo."""

    def test_dep_change_detected_via_git(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        import json as _json
        import subprocess as _sp

        monkeypatch.chdir(tmp_path)
        _sp.run(["git", "init", "-q", "-b", "LQ-test"], cwd=tmp_path, check=True)
        _sp.run(["git", "config", "user.email", "t@t"], cwd=tmp_path, check=True)
        _sp.run(["git", "config", "user.name", "t"], cwd=tmp_path, check=True)

        manifest = tmp_path / "package.json"
        manifest.write_text(_json.dumps({"name": "x", "dependencies": {"a": "1.0.0"}}))
        _sp.run(["git", "add", "package.json"], cwd=tmp_path, check=True)
        _sp.run(["git", "commit", "-qm", "init"], cwd=tmp_path, check=True)

        # Dep change
        manifest.write_text(_json.dumps({"name": "x", "dependencies": {"a": "2.0.0"}}))
        _sp.run(["git", "add", "package.json"], cwd=tmp_path, check=True)

        assert manifest_touches_deps(Path("package.json")) is True

    def test_scripts_only_change_not_detected(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        import json as _json
        import subprocess as _sp

        monkeypatch.chdir(tmp_path)
        _sp.run(["git", "init", "-q", "-b", "LQ-test"], cwd=tmp_path, check=True)
        _sp.run(["git", "config", "user.email", "t@t"], cwd=tmp_path, check=True)
        _sp.run(["git", "config", "user.name", "t"], cwd=tmp_path, check=True)

        manifest = tmp_path / "package.json"
        manifest.write_text(_json.dumps({"name": "x", "dependencies": {"a": "1.0.0"}}))
        _sp.run(["git", "add", "package.json"], cwd=tmp_path, check=True)
        _sp.run(["git", "commit", "-qm", "init"], cwd=tmp_path, check=True)

        manifest.write_text(_json.dumps({
            "name": "x",
            "dependencies": {"a": "1.0.0"},
            "scripts": {"build": "x"},
        }))
        _sp.run(["git", "add", "package.json"], cwd=tmp_path, check=True)

        assert manifest_touches_deps(Path("package.json")) is False
