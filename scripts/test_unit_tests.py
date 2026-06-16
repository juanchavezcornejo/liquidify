"""Unit tests for scripts/checks/unit_tests.py.

Focus: the A3/F-6 fix — a turbo cache hit (exit 0, no per-test JSON) must NOT
fail the push under --strict. It surfaces as info, not a warning.
"""

import json
import subprocess
import types

import pytest

from scripts.checks import unit_tests as mod
from scripts.checks.unit_tests import UnitTests


def _fake_proc(stdout="", stderr="", returncode=0):
    return types.SimpleNamespace(stdout=stdout, stderr=stderr, returncode=returncode)


@pytest.fixture
def patch_run(monkeypatch):
    def _install(proc):
        monkeypatch.setattr(mod.subprocess, "run", lambda *a, **kw: proc)
    return _install


def _run():
    return UnitTests(changed_files=[], stage="pre-push").run()


def test_cache_hit_is_info_not_warning(patch_run):
    # turbo exits 0 with only a cached summary, no json reporter stream.
    patch_run(_fake_proc(stdout="• Packages in scope\nTasks: 4 cached\n", returncode=0))
    report = _run()
    assert len(report.findings) == 1
    assert report.findings[0].severity == "info"
    # info never fails the gate, even under --strict.
    assert report.exit_code(strict=False) == 0


def test_nonzero_exit_without_json_is_error(patch_run):
    patch_run(_fake_proc(stdout="", stderr="vitest crashed: boom", returncode=1))
    report = _run()
    assert any(f.severity == "error" for f in report.findings)


def test_passing_json_yields_no_findings(patch_run):
    payload = {
        "testResults": [
            {"name": "/x/a.test.ts", "assertionResults": [
                {"title": "ok", "fullName": "ok", "status": "passed"},
            ]},
        ]
    }
    line = f"@liquidify/react:test: {json.dumps(payload)}"
    patch_run(_fake_proc(stdout=line, returncode=0))
    report = _run()
    assert report.findings == []


def test_failing_json_yields_error(patch_run):
    payload = {
        "testResults": [
            {"name": "/x/a.test.ts", "assertionResults": [
                {"title": "boom", "fullName": "boom", "status": "failed",
                 "failureMessages": ["expected 1 to be 2"]},
            ]},
        ]
    }
    line = f"@liquidify/react:test: {json.dumps(payload)}"
    patch_run(_fake_proc(stdout=line, returncode=1))
    report = _run()
    assert any(f.severity == "error" and "boom" in f.message for f in report.findings)
