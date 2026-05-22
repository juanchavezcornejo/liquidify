"""LQ-232 · WS2 done-gate verify harness.

Runs scripts/verify/ws2.sh in two modes:
    1. With LQ232_SKIP_STEP5=1 — asserts the four rejection sub-steps pass.
       This is the always-on guard that the enforcement stack actually
       rejects bad input.
    2. Full run — depends on coverage artefacts existing under
       packages/@liquidify/*/coverage/coverage-summary.json. Skipped until
       that infra is in place (LQ-228 fix-main work).
"""

from __future__ import annotations

import os
import subprocess
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[2]
WS2_SH = REPO_ROOT / "scripts" / "verify" / "ws2.sh"
COVERAGE_GLOBS = [
    "packages/@liquidify/glass/coverage/coverage-summary.json",
    "packages/@liquidify/react/coverage/coverage-summary.json",
    "packages/@liquidify/tokens/coverage/coverage-summary.json",
]


def _coverage_complete() -> bool:
    return all((REPO_ROOT / g).exists() for g in COVERAGE_GLOBS)


def _run(env_overrides: dict[str, str] | None = None) -> subprocess.CompletedProcess[str]:
    env = os.environ.copy()
    if env_overrides:
        env.update(env_overrides)
    return subprocess.run(
        ["bash", str(WS2_SH)],
        capture_output=True,
        text=True,
        cwd=str(REPO_ROOT),
        env=env,
    )


class TestRejectionSubsteps:
    def test_steps_1_through_4_pass(self) -> None:
        result = _run({"LQ232_SKIP_STEP5": "1"})
        assert result.returncode == 0, (
            f"ws2.sh failed:\nstdout:\n{result.stdout}\nstderr:\n{result.stderr}"
        )
        assert "4 passed, 0 failed" in result.stdout

    def test_conventional_commit_substep(self) -> None:
        result = _run({"LQ232_SKIP_STEP5": "1"})
        assert "PASS  step 1: conventional_commit" in result.stdout

    def test_secrets_substep(self) -> None:
        result = _run({"LQ232_SKIP_STEP5": "1"})
        assert "PASS  step 2: secrets" in result.stdout

    def test_no_default_export_substep(self) -> None:
        result = _run({"LQ232_SKIP_STEP5": "1"})
        assert "PASS  step 3: no_default_export" in result.stdout

    def test_force_push_denial_substep(self) -> None:
        result = _run({"LQ232_SKIP_STEP5": "1"})
        assert "PASS  step 4: force_push_denial" in result.stdout


@pytest.mark.skipif(
    not _coverage_complete(),
    reason="LQ-232 step 5 requires coverage artefacts at "
    "packages/@liquidify/*/coverage/coverage-summary.json — "
    "run `pnpm -w test --coverage` first.",
)
class TestCleanTree:
    def test_pre_push_strict_exits_zero(self) -> None:
        result = _run()
        assert result.returncode == 0, (
            f"ws2.sh full run failed:\nstdout:\n{result.stdout}\nstderr:\n{result.stderr}"
        )
        assert "5 passed, 0 failed" in result.stdout
