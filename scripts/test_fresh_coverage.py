"""Unit tests for scripts/checks/fresh_coverage.py (P0.B3 / §12 gate table).

Audit finding: `unit_tests.py` runs the suite WITHOUT `--coverage`, and
`coverage_floor.py` reads whatever `coverage-summary.json` already happens to
sit on disk — no freshness check, no run ID, no tree-hash comparison. A
coverage report generated against a stale tree (or a partially-failed build,
per A's corroborating tokens finding) silently keeps approving a changed tree
forever.

`fresh_coverage` closes that hole: ONE authoritative `test:coverage` command,
writing to a run-specific output directory keyed by the current tree's
content hash, executed immediately before floors are read; stale run
directories from earlier trees are purged first; the floors it enforces are
imported from the same source `coverage_floor.FLOORS` reads (no drifted
duplicate floor table).
"""

import types

import pytest

from scripts.checks import coverage_floor
from scripts.checks import fresh_coverage as mod
from scripts.checks.fresh_coverage import FreshCoverage


def _fake_proc(stdout="", stderr="", returncode=0):
    return types.SimpleNamespace(stdout=stdout, stderr=stderr, returncode=returncode)


@pytest.fixture
def patch_run(monkeypatch):
    calls = []

    def _install(proc):
        def _fake(*args, **kwargs):
            calls.append(args[0] if args else kwargs.get("cmd"))
            return proc
        monkeypatch.setattr(mod.subprocess, "run", _fake)
        return calls
    return _install


def _run():
    return FreshCoverage(changed_files=[], stage="pre-push").run()


class TestFloorsAlignment:
    def test_floors_shared_with_coverage_floor_not_duplicated(self):
        # §16.5-adjacent principle applied to B3: "align documented floors
        # with executable floors" — a second, independently-maintained copy
        # of the floor table is exactly the drift this gate must not have.
        assert mod.FLOORS is coverage_floor.FLOORS or mod.FLOORS == coverage_floor.FLOORS


class TestOneAuthoritativeCommand:
    def test_runs_a_single_coverage_command(self, patch_run, tmp_path, monkeypatch):
        monkeypatch.setattr(mod, "COVERAGE_RUNS_ROOT", tmp_path / "coverage" / "runs")
        monkeypatch.setattr(mod, "current_tree_hash", lambda root=None: "deadbeef")
        calls = patch_run(_fake_proc(returncode=0, stdout=""))
        _run()
        assert len(calls) == 1, "expected exactly one authoritative test:coverage invocation"
        joined = " ".join(calls[0])
        assert "coverage" in joined

    def test_output_dir_is_run_specific(self, patch_run, tmp_path, monkeypatch):
        monkeypatch.setattr(mod, "COVERAGE_RUNS_ROOT", tmp_path / "coverage" / "runs")
        monkeypatch.setattr(mod, "current_tree_hash", lambda root=None: "cafef00d")
        calls = patch_run(_fake_proc(returncode=0, stdout=""))
        _run()
        joined = " ".join(calls[0])
        assert "cafef00d" in joined


class TestPurgeStaleReports:
    def test_stale_run_dirs_removed_before_the_fresh_run(self, patch_run, tmp_path, monkeypatch):
        runs_root = tmp_path / "coverage" / "runs"
        stale = runs_root / "stale-tree-hash"
        stale.mkdir(parents=True)
        (stale / "marker.json").write_text("{}")
        monkeypatch.setattr(mod, "COVERAGE_RUNS_ROOT", runs_root)
        monkeypatch.setattr(mod, "current_tree_hash", lambda root=None: "freshhash")
        patch_run(_fake_proc(returncode=0, stdout=""))
        _run()
        assert not stale.exists(), "a report from a previous tree must not survive into the new run"

    def test_current_run_dir_survives_purge(self, patch_run, tmp_path, monkeypatch):
        runs_root = tmp_path / "coverage" / "runs"
        monkeypatch.setattr(mod, "COVERAGE_RUNS_ROOT", runs_root)
        monkeypatch.setattr(mod, "current_tree_hash", lambda root=None: "freshhash")

        def _fake(*args, **kwargs):
            # simulate the coverage command actually writing its output
            for pkg in mod.FLOORS:
                d = runs_root / "freshhash" / pkg
                d.mkdir(parents=True, exist_ok=True)
                (d / "coverage-summary.json").write_text(
                    '{"total": {"lines": {"pct": 100}, "branches": {"pct": 100}}}'
                )
            return _fake_proc(returncode=0, stdout="")

        monkeypatch.setattr(mod.subprocess, "run", _fake)
        _run()
        assert (runs_root / "freshhash").exists()


class TestFreshnessVerification:
    def test_missing_summary_after_a_run_is_an_error_not_a_silent_pass(
        self, patch_run, tmp_path, monkeypatch
    ):
        # The coverage command "succeeds" (exit 0) but never actually wrote the
        # run-specific summary — this is the exact "partially failed build
        # stays green" shape A corroborates for tokens build output. It must
        # error, not silently pass floors it can't read.
        runs_root = tmp_path / "coverage" / "runs"
        monkeypatch.setattr(mod, "COVERAGE_RUNS_ROOT", runs_root)
        monkeypatch.setattr(mod, "current_tree_hash", lambda root=None: "freshhash")
        patch_run(_fake_proc(returncode=0, stdout=""))
        report = _run()
        assert report.passed is False
        assert any(f.severity == "error" for f in report.findings)

    def test_a_stale_summary_sitting_at_the_old_static_path_is_ignored(
        self, patch_run, tmp_path, monkeypatch
    ):
        # P0.B3's exact reproduction: a coverage-summary.json left over from a
        # PRIOR (unrelated) run at the historical static path
        # packages/@liquidify/<pkg>/coverage/coverage-summary.json must not be
        # read as if it were current — only the fresh, run-specific path counts.
        old_static = tmp_path / "packages" / "@liquidify" / "react" / "coverage"
        old_static.mkdir(parents=True)
        (old_static / "coverage-summary.json").write_text(
            '{"total": {"lines": {"pct": 100}, "branches": {"pct": 100}}}'
        )
        runs_root = tmp_path / "coverage" / "runs"
        monkeypatch.setattr(mod, "COVERAGE_RUNS_ROOT", runs_root)
        monkeypatch.setattr(mod, "current_tree_hash", lambda root=None: "freshhash")
        # The subprocess call is a no-op here (does NOT populate runs_root),
        # so the only summary reachable is the stale static one above.
        patch_run(_fake_proc(returncode=0, stdout=""))
        report = _run()
        # A checker reading the old static path would see 100%/100% and pass;
        # the freshness-scoped gate must instead flag the missing fresh report.
        assert report.passed is False


class TestFloorEnforcement:
    def test_below_floor_after_fresh_run_is_error(self, tmp_path, monkeypatch):
        runs_root = tmp_path / "coverage" / "runs"
        monkeypatch.setattr(mod, "COVERAGE_RUNS_ROOT", runs_root)
        monkeypatch.setattr(mod, "current_tree_hash", lambda root=None: "freshhash")

        def _fake(*args, **kwargs):
            for pkg, floors in mod.FLOORS.items():
                d = runs_root / "freshhash" / pkg
                d.mkdir(parents=True, exist_ok=True)
                (d / "coverage-summary.json").write_text(
                    '{"total": {"lines": {"pct": 10}, "branches": {"pct": 10}}}'
                )
            return _fake_proc(returncode=0, stdout="")

        monkeypatch.setattr(mod.subprocess, "run", _fake)
        report = _run()
        assert report.passed is False
        assert any("below floor" in f.message or "floor" in f.message for f in report.findings)


class TestMetadata:
    def test_name_and_stage(self):
        assert FreshCoverage.name == "fresh_coverage"
        assert FreshCoverage.stage == "pre-push"


def test_same_tree_retry_cannot_reuse_previous_attempt(tmp_path, monkeypatch, patch_run):
    monkeypatch.setattr(mod, "COVERAGE_RUNS_ROOT", tmp_path)
    monkeypatch.setattr(mod, "current_tree_hash", lambda: "same-tree")
    monkeypatch.setenv("LQ_CI_PACKAGES", "react")
    run_dir = tmp_path / "same-tree"
    (run_dir / "react").mkdir(parents=True)
    (run_dir / "react.json").write_text('{"success":true,"testResults":[{}]}')
    (run_dir / "react" / "coverage-summary.json").write_text(
        '{"total":{"lines":{"pct":100},"branches":{"pct":100}}}'
    )
    patch_run(_fake_proc())
    report = _run()
    assert not report.passed
    assert any("no fresh coverage" in f.message for f in report.findings)
    assert any("invalid fresh Vitest" in f.message for f in report.findings)


@pytest.mark.parametrize("exit_code,status,title,passes", [
    (0, "passed", "example", True),
    (1, "passed", "example", False),
    (0, "failed", "example", False),
    (0, "pending", "example", False),
    (0, "pending", "LQ-993: documented", True),
])
def test_one_run_checks_exit_assertions_and_skips(
    tmp_path, monkeypatch, exit_code, status, title, passes,
):
    import json

    monkeypatch.setattr(mod, "COVERAGE_RUNS_ROOT", tmp_path)
    monkeypatch.setattr(mod, "current_tree_hash", lambda: "sha")
    monkeypatch.setenv("LQ_CI_PACKAGES", "react,playground")
    calls = []

    def run(cmd, **kwargs):
        calls.append(cmd)
        assert cmd[-1].count("vitest run") == 1
        assert "--filter @liquidify/react" in cmd[-1]
        assert "--reporter=json" in cmd[-1]
        run_dir = tmp_path / "sha"
        (run_dir / "react").mkdir()
        (run_dir / "react" / "coverage-summary.json").write_text(
            '{"total":{"lines":{"pct":100},"branches":{"pct":100}}}'
        )
        (run_dir / "react.json").write_text(json.dumps({
            "success": True, "numTotalTests": 1,
            "testResults": [{"assertionResults": [{"title": title, "status": status}]}],
        }))
        return _fake_proc(returncode=exit_code)

    monkeypatch.setattr(mod.subprocess, "run", run)
    assert _run().passed is passes
    assert len(calls) == 1
