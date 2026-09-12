"""Regression tests for git-env leakage into the scripts/ test layer.

Git exports ``GIT_DIR`` (and friends) into every hook process it spawns.
``.githooks/pre-push`` runs ``pytest scripts/`` as one of its gate steps,
so those variables reach the test layer — and ``GIT_DIR`` outranks a
subprocess ``cwd=``. Every helper here that builds a throwaway repo in
``tmp_path`` and shells ``git init`` / ``git config`` / ``git add`` would
then operate on the *developer's real repository* instead: observed
damage was ``core.bare = true`` plus an injected ``[user] name = t``
section in ``.git/config``, which breaks every subsequent git command
with "fatal: this operation must be run in a work tree".

Two layers guard against it, one test each:

1. ``scripts/conftest.py`` scrubs the location-bearing ``GIT_*`` vars
   from ``os.environ`` for every test in this directory.
2. ``.githooks/pre-push`` scrubs the same set before the pytest step, so
   the guarantee does not depend on conftest alone.
"""

from __future__ import annotations

import os
import subprocess
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
LEAKED_VARS = (
    "GIT_DIR",
    "GIT_WORK_TREE",
    "GIT_INDEX_FILE",
    "GIT_OBJECT_DIRECTORY",
    "GIT_ALTERNATE_OBJECT_DIRECTORIES",
    "GIT_COMMON_DIR",
    "GIT_PREFIX",
    "GIT_NAMESPACE",
)


def test_conftest_scrubs_leaked_git_env():
    """The autouse fixture leaves no repo-location var in the environment."""
    assert [v for v in LEAKED_VARS if v in os.environ] == []


def test_temp_repo_tests_survive_a_leaked_git_dir(tmp_path):
    """Re-run a temp-repo test file with GIT_DIR set, as the hook would.

    Without the conftest scrub every ``git`` call in those tests retargets
    the real repo: the run fails *and* mutates ``.git/config`` on the way.
    """
    env = {**os.environ, "GIT_DIR": str(REPO_ROOT / ".git")}
    proc = subprocess.run(
        ["python3", "-m", "pytest", "scripts/test_tdd_ordering.py", "-q"],
        cwd=REPO_ROOT,
        env=env,
        capture_output=True,
        text=True,
    )
    assert proc.returncode == 0, proc.stdout[-4000:]


def test_pre_push_hook_scrubs_git_env_before_pytest():
    """The hook drops the vars itself — conftest is the second line, not the only one."""
    hook = (REPO_ROOT / ".githooks" / "pre-push").read_text().replace("\\\n", " ")
    pytest_line = next(
        (line for line in hook.splitlines() if "pytest scripts/" in line), None
    )
    assert pytest_line is not None, "pytest step vanished from .githooks/pre-push"
    for var in LEAKED_VARS:
        assert f"-u {var}" in pytest_line, f"{var} not scrubbed in: {pytest_line}"
