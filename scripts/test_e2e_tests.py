"""Unit tests for scripts/checks/e2e_tests.py (P0.A2 / §16.7 / §12 gate table).

Audit finding: no command actually executes `*.e2e.spec.ts`. Vitest excludes
them explicitly (`exclude: [..., '**/*.e2e.spec.ts']` in every package's
vitest.config.ts — Playwright owns that suite instead), `scripts/checks/
visual_regression.py` only runs a `--grep @visual`-filtered slice of the specs
under a CHANGED component dir, and no `package.json` script nor CI workflow
step runs the full Playwright suite. The state-baseline / activation / a11y
assertions inside `*.e2e.spec.ts` files therefore verify nothing on a normal
push — this is the OTHER half of why the share-link bug (P0.A2) shipped green.

This checker is the gate that closes that hole: at pre-push it runs the full
`*.e2e.spec.ts` suite (unfiltered by `@visual`, unlike visual_regression.py)
and fails the push on any failing/crashed test.
"""

import types

import pytest

from scripts.checks import e2e_tests as mod
from scripts.checks.e2e_tests import E2eTests


def _fake_proc(stdout="", stderr="", returncode=0):
    return types.SimpleNamespace(stdout=stdout, stderr=stderr, returncode=returncode)


def _is_probe(cmd):
    # The preflight binary-presence probe is `node -e <script>`; the actual
    # suite invocations carry "playwright" as a list element (PLAYWRIGHT_CMD).
    return list(cmd[:2]) == ["node", "-e"]


def _pw_calls(calls):
    """The Playwright suite invocations, excluding the preflight node probe."""
    return [c for c in calls if not _is_probe(c)]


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
    return E2eTests(changed_files=[], stage="pre-push").run()


class TestCommandShape:
    def test_invokes_playwright_not_vitest(self, patch_run):
        calls = patch_run(_fake_proc(returncode=0, stdout='{"suites":[]}'))
        _run()
        pw = _pw_calls(calls)
        assert pw, "checker never invoked playwright"
        joined = " ".join(pw[0])
        assert "playwright" in joined
        assert "vitest" not in joined

    def test_does_not_scope_to_visual_project_only(self, patch_run):
        # visual_regression.py deliberately restricts to `--project=visual
        # --grep @visual` for a changed-component slice; THIS gate is the full
        # suite and must not silently inherit that narrowing (or the a11y /
        # activation specs stay unexecuted exactly as today).
        calls = patch_run(_fake_proc(returncode=0, stdout='{"suites":[]}'))
        _run()
        cmd = _pw_calls(calls)[0]
        assert "@visual" not in " ".join(cmd)

    def test_targets_e2e_spec_files(self, patch_run):
        calls = patch_run(_fake_proc(returncode=0, stdout='{"suites":[]}'))
        _run()
        joined = " ".join(_pw_calls(calls)[0])
        assert "e2e.spec" in joined or "playwright.config" in joined


class TestOutcomes:
    def test_clean_run_yields_no_findings(self, patch_run):
        patch_run(_fake_proc(returncode=0, stdout='{"suites":[]}'))
        report = _run()
        assert report.passed is True
        assert not any(f.severity == "error" for f in report.findings)

    def test_nonzero_exit_is_error(self, patch_run):
        patch_run(_fake_proc(returncode=1, stdout="", stderr="1 failed"))
        report = _run()
        assert report.passed is False
        assert any(f.severity == "error" for f in report.findings)

    def test_playwright_binary_missing_is_error_not_silent(self, monkeypatch):
        def _raise(*a, **kw):
            raise FileNotFoundError("playwright not found")
        monkeypatch.setattr(mod.subprocess, "run", _raise)
        report = _run()
        assert report.passed is False
        assert any(f.severity == "error" for f in report.findings)

    def test_failed_spec_names_appear_in_findings(self, patch_run):
        payload = (
            '{"suites":[{"specs":[{"title":"disabled twin",'
            '"tests":[{"results":[{"status":"failed",'
            '"error":{"message":"story not found"}}]}]}]}]}'
        )
        patch_run(_fake_proc(returncode=1, stdout=payload))
        report = _run()
        assert any("disabled twin" in f.message for f in report.findings)


class TestMetadata:
    def test_name_and_stage(self):
        assert E2eTests.name == "e2e_tests"
        assert E2eTests.stage == "pre-push"


class TestPerProjectSerialization:
    # Running all three engine projects in one fullyParallel invocation
    # races Chromium/WebKit/Firefox against each other on one machine;
    # timing-sensitive assertions (WAAPI polls, drag-dismiss transitions,
    # screenshot renders) then fail nondeterministically (3/4 pre-push
    # runs red on a different test, every failure green in isolation).
    # The gate must run one engine at a time — same tests, same pass
    # criteria, no cross-engine contention.
    def test_runs_each_engine_project_serially(self, patch_run):
        calls = patch_run(_fake_proc(returncode=0, stdout='{"suites":[]}'))
        _run()
        projects = []
        for cmd in _pw_calls(calls):
            joined = " ".join(cmd)
            assert "--project" in joined, (
                f"expected a per-project invocation, got {joined!r}"
            )
            projects.append(cmd[cmd.index("--project") + 1])
        assert projects == ["visual", "visual-webkit", "visual-firefox"]

    def test_failures_aggregate_across_projects(self, patch_run):
        payload = (
            '{"suites":[{"specs":[{"title":"engine spec",'
            '"tests":[{"results":[{"status":"failed",'
            '"error":{"message":"boom"}}]}]}]}]}'
        )
        calls = patch_run(_fake_proc(returncode=1, stdout=payload))
        report = _run()
        assert len(_pw_calls(calls)) == 3, (
            "a failing project must not stop later projects"
        )
        assert sum("engine spec" in f.message for f in report.findings) == 3


class TestEnginePreflight:
    # Each project binds to one browser engine; a missing binary must fail
    # fast with one actionable line, not a per-test launch storm (485
    # "Executable doesn't exist" errors surfaced ~39min into CI once the gate
    # ran all three engines but the install list named only chromium).
    def _dispatch(self, monkeypatch, engines, pw_proc):
        calls = []

        def _fake(cmd, *a, **kw):
            calls.append(cmd)
            if _is_probe(cmd):
                import json as _j
                return _fake_proc(returncode=0, stdout=_j.dumps(engines))
            return pw_proc

        monkeypatch.setattr(mod.subprocess, "run", _fake)
        return calls

    def test_missing_engine_skips_launch_and_errors(self, monkeypatch):
        calls = self._dispatch(
            monkeypatch,
            {"chromium": True, "firefox": False, "webkit": True},
            _fake_proc(returncode=0, stdout='{"suites":[]}'),
        )
        report = _run()
        launched = [c[c.index("--project") + 1] for c in _pw_calls(calls)]
        # firefox binary absent -> visual-firefox never launched
        assert launched == ["visual", "visual-webkit"]
        errs = [f for f in report.findings if f.severity == "error"]
        assert len(errs) == 1
        assert "firefox" in errs[0].message
        assert "playwright install firefox" in errs[0].message

    def test_inconclusive_probe_launches_all(self, monkeypatch):
        # Probe cannot run (node missing) -> do NOT block; launch normally.
        def _fake(cmd, *a, **kw):
            if _is_probe(cmd):
                raise FileNotFoundError("node not found")
            return _fake_proc(returncode=0, stdout='{"suites":[]}')

        monkeypatch.setattr(mod.subprocess, "run", _fake)
        report = _run()
        assert report.passed is True

    def test_all_present_launches_all_three(self, monkeypatch):
        calls = self._dispatch(
            monkeypatch,
            {"chromium": True, "firefox": True, "webkit": True},
            _fake_proc(returncode=0, stdout='{"suites":[]}'),
        )
        _run()
        assert len(_pw_calls(calls)) == 3


class TestCommandRegression:
    def test_no_positional_glob_arg(self):
        # Playwright treats bare positional args as regexes, not globs.
        # '**/*.e2e.spec.ts' as a positional arg is an invalid regex
        # ("Nothing to repeat") and silently yields 0 tests, 0 files —
        # the gate would then pass every push without running anything.
        # testMatch in playwright.config.ts already scopes the suite, so
        # no positional arg should be passed at all.
        for arg in mod.PLAYWRIGHT_CMD:
            assert "*" not in arg, (
                f"PLAYWRIGHT_CMD contains a glob-like positional arg {arg!r}; "
                "Playwright parses positional args as regexes, not globs"
            )


class TestNonChromiumIgnoresSnapshots:
    # Only chromium `visual` baselines gate (visual_regression.py GATE_PROJECTS).
    # WebKit/Firefox render glass differently and lack CI-valid baselines, so
    # the gate runs them with --ignore-snapshots: behavioral assertions execute,
    # screenshot expectations are skipped. Without this, every component's
    # webkit/firefox toHaveScreenshot fails in CI Linux (283 failures observed).
    def test_non_gating_projects_ignore_snapshots(self, patch_run):
        calls = patch_run(_fake_proc(returncode=0, stdout='{"suites":[]}'))
        _run()
        for cmd in _pw_calls(calls):
            project = cmd[cmd.index("--project") + 1]
            has_flag = "--ignore-snapshots" in cmd
            if project in mod.SNAPSHOT_GATING_PROJECTS:
                assert not has_flag, f"{project} must keep screenshot gating"
            else:
                assert has_flag, f"{project} must skip screenshots (no CI baseline)"

    def test_chromium_still_gates_screenshots(self, patch_run):
        calls = patch_run(_fake_proc(returncode=0, stdout='{"suites":[]}'))
        _run()
        chromium = [c for c in _pw_calls(calls)
                    if c[c.index("--project") + 1] == "visual"]
        assert chromium, "chromium visual project must run"
        assert "--ignore-snapshots" not in chromium[0]


class TestTimeoutBudget:
    # A hung suite must be bounded at the Playwright layer (clean stop, JSON
    # report emitted) rather than only by the outer subprocess SIGKILL (which
    # yields no report). Three unbounded per-project runs stacked the ~39min
    # CI run; the global timeout caps each one.
    def test_passes_global_timeout_to_playwright(self):
        assert f"--global-timeout={mod.PLAYWRIGHT_GLOBAL_TIMEOUT_MS}" in mod.PLAYWRIGHT_CMD

    def test_subprocess_backstop_exceeds_playwright_cap(self):
        # The outer subprocess timeout must be strictly larger than the
        # Playwright global cap, so Playwright's clean stop (with a report)
        # wins over the report-less SIGKILL in the normal hung-suite case.
        assert mod.PLAYWRIGHT_TIMEOUT * 1000 > mod.PLAYWRIGHT_GLOBAL_TIMEOUT_MS


class TestFailureParsingRecursion:
    def test_finds_failures_in_nested_suites(self, patch_run):
        # Playwright's JSON reporter nests suites recursively for describe
        # blocks / projects. A single top-level suites[*].specs[*] walk
        # misses failures buried in nested suites.
        payload = (
            '{"suites":[{"suites":[{"specs":[{"title":"nested spec",'
            '"tests":[{"results":[{"status":"failed",'
            '"error":{"message":"boom"}}]}]}]}]}]}'
        )
        patch_run(_fake_proc(returncode=1, stdout=payload))
        report = _run()
        assert any("nested spec" in f.message for f in report.findings)
