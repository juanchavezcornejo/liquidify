"""Shared pytest fixtures for the scripts/ test layer.

The cheap `checks-self-test` CI job runs `pytest scripts/ -q` on a
Python-only runner (no pnpm, no node, no tokens build). That isolates
checker-layer regressions from heavier verification jobs.

Two pre-existing failure modes surface only in that environment:

1. Any test that drives ``run_stage("pre-commit", ...)`` reaches
   ``_ensure_tokens_build`` which shells out to pnpm when
   ``packages/@liquidify/tokens/build/web/`` is missing. Without pnpm
   the helper raises ``SystemExit(2)`` and the test never reaches its
   assertion.

2. Any test that shells the actual ``.githooks/`` shims hits the same
   path through the real check.py invocation and additionally relies
   on coverage artefacts from a prior ``pnpm test --coverage`` run.

The autouse fixture below neutralises #1 for every in-process test in
this directory. The ``requires_pnpm`` marker handles #2: integration
tests opt in, the fixture skips them when pnpm is not on PATH.
"""

import shutil
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent
TOKENS_BUILD_DIR = REPO_ROOT / "packages" / "@liquidify" / "tokens" / "build" / "web"


@pytest.fixture(autouse=True)
def _stub_tokens_autobuild(monkeypatch):
    monkeypatch.setattr(
        "scripts.check._ensure_tokens_build", lambda *a, **kw: None
    )


@pytest.fixture
def requires_pnpm():
    """Skip when the JS toolchain (pnpm + a built tokens manifest) is absent.

    Shim-shellout tests re-enter check.py through the real githooks
    invocation, which triggers ``_ensure_tokens_build`` (the autouse
    stub above only neutralises the in-process call). Without a real
    pnpm + ``build/web/`` dir, the auto-build fails and the test
    asserts a misleading non-zero exit. The cheap CI ``checks-self-
    test`` job intentionally lacks both and must skip these cases.
    """
    if shutil.which("pnpm") is None:
        pytest.skip("pnpm not on PATH — integration test needs the JS toolchain")
    if not TOKENS_BUILD_DIR.exists():
        pytest.skip(
            f"{TOKENS_BUILD_DIR.relative_to(REPO_ROOT)} missing — "
            "run `pnpm install && pnpm --filter @liquidify/tokens build` first"
        )
