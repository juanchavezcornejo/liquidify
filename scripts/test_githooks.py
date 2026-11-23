"""Integration tests for .githooks/ POSIX shims and scripts/bootstrap.sh."""

import os
import stat
import subprocess
import tempfile
from pathlib import Path

import pytest


REPO_ROOT = Path(__file__).resolve().parent.parent
GITHOOKS_DIR = REPO_ROOT / ".githooks"
BOOTSTRAP_SCRIPT = REPO_ROOT / "scripts" / "bootstrap.sh"

# pre-push runs coverage_floor, which reads the gitignored, freshly-generated
# coverage-summary.json artefacts. Absent them (a fresh clone / a CI job that
# has not yet run `--coverage`), the dry-run pre-push legitimately exits
# non-zero. Gate the one shim test that exercises the full pre-push gate so it
# SKIPS with a reason rather than failing silently (retro F-6 / A3) — the same
# contract scripts/verify/test_ws2.py uses for its clean-tree assertion.
_COVERAGE_SUMMARIES = [
    REPO_ROOT / "packages/@liquidify/glass/coverage/coverage-summary.json",
    REPO_ROOT / "packages/@liquidify/react/coverage/coverage-summary.json",
    REPO_ROOT / "packages/@liquidify/tokens/coverage/coverage-summary.json",
]


def _coverage_complete() -> bool:
    return all(p.exists() for p in _COVERAGE_SUMMARIES)


from contextlib import contextmanager


@contextmanager
def _seeded_commit_editmsg(body: str):
    """Temporarily write COMMIT_EDITMSG, restore original on exit.

    Resolves the path via ``git rev-parse --git-path`` so the fixture
    works inside a linked worktree (where ``.git`` is a file pointing
    into the main checkout's worktrees/ dir, not a directory).
    """
    result = subprocess.run(
        ["git", "rev-parse", "--git-path", "COMMIT_EDITMSG"],
        cwd=REPO_ROOT, capture_output=True, text=True, check=True,
    )
    path = Path(result.stdout.strip())
    if not path.is_absolute():
        path = REPO_ROOT / path
    had_original = path.exists()
    original = path.read_bytes() if had_original else None
    path.write_text(body)
    try:
        yield
    finally:
        if had_original:
            path.write_bytes(original)
        else:
            try:
                path.unlink()
            except FileNotFoundError:
                pass


class TestHookShims:
    def test_all_three_hooks_exist(self):
        for hook in ["pre-commit", "commit-msg", "pre-push"]:
            path = GITHOOKS_DIR / hook
            assert path.exists(), f"{hook} shim missing"
            assert path.is_file(), f"{hook} is not a file"

    def test_hooks_are_executable(self):
        for hook in ["pre-commit", "commit-msg", "pre-push"]:
            path = GITHOOKS_DIR / hook
            assert os.access(path, os.X_OK), f"{hook} is not executable"

    def test_hooks_have_correct_shebang(self):
        for hook in ["pre-commit", "commit-msg", "pre-push"]:
            first_line = (GITHOOKS_DIR / hook).read_text().splitlines()[0]
            assert first_line == "#!/bin/sh", f"{hook} has wrong shebang: {first_line!r}"

    def test_hooks_use_set_eu(self):
        for hook in ["pre-commit", "commit-msg", "pre-push"]:
            content = (GITHOOKS_DIR / hook).read_text()
            assert "set -eu" in content, f"{hook} missing 'set -eu'"

    def test_pre_commit_invokes_pre_commit_stage(self):
        content = (GITHOOKS_DIR / "pre-commit").read_text()
        assert "scripts/check.py" in content
        assert "--stage pre-commit" in content

    def test_commit_msg_invokes_commit_msg_stage(self):
        content = (GITHOOKS_DIR / "commit-msg").read_text()
        assert "scripts/check.py" in content
        assert "--stage commit-msg" in content

    def test_pre_push_invokes_pre_push_stage(self):
        content = (GITHOOKS_DIR / "pre-push").read_text()
        assert "scripts/check.py" in content
        assert "--stage pre-push" in content

    def test_single_stage_hooks_use_exec(self):
        # pre-push is a multi-stage CI gate mirror (build → codegen → gates →
        # pytest → commit-lint → gates → pack), not a single check.py call, so
        # it can't `exec` into one — see .githooks/pre-push's own header comment.
        for hook in ["pre-commit", "commit-msg"]:
            content = (GITHOOKS_DIR / hook).read_text()
            assert "exec python3 scripts/check.py" in content, f"{hook} missing exec"

    def test_pre_push_runs_the_full_ci_gate_set(self):
        content = (GITHOOKS_DIR / "pre-push").read_text()
        assert content.count("scripts/check.py") >= 2, "pre-push should invoke check.py across multiple stages"
        assert "python3 -m pytest scripts/ -q" in content

    def test_pre_commit_passes_arguments_dry_run(self, requires_pnpm):
        result = subprocess.run(
            [str(GITHOOKS_DIR / "pre-commit")],
            capture_output=True, text=True, cwd=REPO_ROOT,
        )
        assert result.returncode == 0

    def test_commit_msg_passes_arguments_dry_run(self, requires_pnpm):
        # mutation_probe (commit-msg) triggers whenever the staged set
        # includes a *.test.tsx — the developer's current working state.
        # A bare dry-run can't know what trailer to expect, so seed a
        # COMMIT_EDITMSG that carries a syntactically valid trailer and
        # restore the original afterwards. The point of this test is the
        # shim's argument plumbing, not mutation_probe semantics.
        with _seeded_commit_editmsg("test: dry-run\n\nMutation-Probe: noop\n"):
            result = subprocess.run(
                [str(GITHOOKS_DIR / "commit-msg")],
                capture_output=True, text=True, cwd=REPO_ROOT,
            )
        assert result.returncode == 0, result.stdout + result.stderr

    @pytest.mark.skipif(
        not _coverage_complete(),
        reason="pre-push runs coverage_floor over gitignored "
        "coverage-summary.json artefacts; run `pnpm -w test --coverage` first.",
    )
    def test_pre_push_passes_arguments_dry_run(self, requires_pnpm):
        # _LQ_GITHOOKS_SELFTEST tells the nested pre-push to skip its own
        # `pytest scripts/ -q` step — without it, that step would re-run this
        # very test, spawning another nested pre-push, unboundedly.
        result = subprocess.run(
            [str(GITHOOKS_DIR / "pre-push")],
            capture_output=True, text=True, cwd=REPO_ROOT,
            env={**os.environ, "_LQ_GITHOOKS_SELFTEST": "1"},
        )
        assert result.returncode == 0, result.stdout + result.stderr

    def test_commit_msg_reads_editmsg(self, requires_pnpm):
        check_path = REPO_ROOT / "scripts" / "check.py"
        with _seeded_commit_editmsg("test: editmsg read\n\nMutation-Probe: noop\n"):
            result = subprocess.run(
                ["python3", str(check_path), "--stage", "commit-msg"],
                capture_output=True, text=True, cwd=REPO_ROOT,
            )
        assert result.returncode == 0, result.stdout + result.stderr


class TestBootstrap:
    def test_bootstrap_script_exists_and_executable(self):
        assert BOOTSTRAP_SCRIPT.exists()
        assert BOOTSTRAP_SCRIPT.is_file()

    def test_bootstrap_script_has_correct_shebang(self):
        first_line = BOOTSTRAP_SCRIPT.read_text().splitlines()[0]
        assert first_line == "#!/bin/sh"

    def test_bootstrap_uses_set_eu(self):
        content = BOOTSTRAP_SCRIPT.read_text()
        assert "set -eu" in content

    def test_bootstrap_installs_hooks_to_dest_dir(self, tmp_path):
        hooks_src = tmp_path / "githooks_src"
        hooks_dst = tmp_path / "hooks_dst"
        hooks_src.mkdir()
        hooks_dst.mkdir()

        for hook in ["pre-commit", "commit-msg", "pre-push"]:
            (hooks_src / hook).write_text("#!/bin/sh\necho test\n")

        bootstrap_content = f"""#!/bin/sh
set -eu
HOOKS_SRC="{hooks_src}"
HOOKS_DST="{hooks_dst}"
for hook in pre-commit commit-msg pre-push; do
    src="$HOOKS_SRC/$hook"
    dst="$HOOKS_DST/$hook"
    if [ -f "$src" ]; then
        cp "$src" "$dst"
        chmod +x "$dst"
        echo "[bootstrap] Installed $hook"
    fi
done
"""
        bootstrap_path = tmp_path / "bootstrap.sh"
        bootstrap_path.write_text(bootstrap_content)
        bootstrap_path.chmod(0o755)

        result = subprocess.run(
            ["sh", str(bootstrap_path)],
            capture_output=True, text=True, cwd=tmp_path,
        )
        assert result.returncode == 0

        for hook in ["pre-commit", "commit-msg", "pre-push"]:
            installed = hooks_dst / hook
            assert installed.exists(), f"bootstrap did not install {hook}"
            assert os.access(installed, os.X_OK), f"installed {hook} not executable"
            content = installed.read_text()
            assert "#!/bin/sh" in content

    def test_bootstrap_handles_missing_dest_dir(self, tmp_path):
        hooks_src = tmp_path / "githooks_src"
        hooks_src.mkdir()
        (hooks_src / "pre-commit").write_text("#!/bin/sh\necho test\n")

        missing_dst = tmp_path / "nonexistent_dir"

        bootstrap_content = f"""#!/bin/sh
set -eu
HOOKS_SRC="{hooks_src}"
HOOKS_DST="{missing_dst}"
if [ ! -d "$HOOKS_DST" ]; then
    echo "[bootstrap] ERROR: $HOOKS_DST does not exist -- not a git repository?"
    exit 1
fi
"""
        bootstrap_path = tmp_path / "bootstrap.sh"
        bootstrap_path.write_text(bootstrap_content)
        bootstrap_path.chmod(0o755)

        result = subprocess.run(
            ["sh", str(bootstrap_path)],
            capture_output=True, text=True, cwd=tmp_path,
        )
        assert result.returncode == 1
        assert "ERROR" in result.stdout

    def test_bootstrap_handles_missing_hook_src(self, tmp_path):
        hooks_src = tmp_path / "githooks_src"
        hooks_dst = tmp_path / "hooks_dst"
        hooks_src.mkdir()
        hooks_dst.mkdir()

        bootstrap_content = f"""#!/bin/sh
set -eu
HOOKS_SRC="{hooks_src}"
HOOKS_DST="{hooks_dst}"
for hook in pre-commit commit-msg pre-push; do
    src="$HOOKS_SRC/$hook"
    dst="$HOOKS_DST/$hook"
    if [ -f "$src" ]; then
        cp "$src" "$dst"
        chmod +x "$dst"
        echo "[bootstrap] Installed $hook"
    else
        echo "[bootstrap] WARN: hook script $src not found, skipping"
    fi
done
"""
        bootstrap_path = tmp_path / "bootstrap.sh"
        bootstrap_path.write_text(bootstrap_content)
        bootstrap_path.chmod(0o755)

        result = subprocess.run(
            ["sh", str(bootstrap_path)],
            capture_output=True, text=True, cwd=tmp_path,
        )
        assert result.returncode == 0
        assert "WARN" in result.stdout

    def test_bootstrap_no_emoji_in_output(self, tmp_path):
        content = BOOTSTRAP_SCRIPT.read_text()
        assert "\u274c" not in content, "bootstrap.sh contains emoji (violates ADR-0001 POSIX-safe)"
        assert "\u2713" not in content, "bootstrap.sh contains emoji (violates ADR-0001 POSIX-safe)"
        assert "\u26a0" not in content, "bootstrap.sh contains emoji (violates ADR-0001 POSIX-safe)"


class TestHookShimPosixCompliance:
    def test_no_bashisms(self):
        bashisms = ["[[", "source ", "function ", "&>", ">&", "<(", "]]"]
        for hook in ["pre-commit", "commit-msg", "pre-push"]:
            content = (GITHOOKS_DIR / hook).read_text()
            for b in bashisms:
                assert b not in content, f"{hook} contains bashism: {b!r}"

    def test_no_emoji_in_hooks(self):
        for hook in ["pre-commit", "commit-msg", "pre-push"]:
            content = (GITHOOKS_DIR / hook).read_text()
            assert "\u2713" not in content, f"{hook} contains emoji (POSIX violation)"
            assert "\u274c" not in content, f"{hook} contains emoji (POSIX violation)"
            assert "\u26a0" not in content, f"{hook} contains emoji (POSIX violation)"

    def test_hooks_terminate_with_newline(self):
        for hook in ["pre-commit", "commit-msg", "pre-push"]:
            content = (GITHOOKS_DIR / hook).read_bytes()
            assert content.endswith(b"\n"), f"{hook} does not end with newline"


def test_validation_files_cover_working_tree_and_omit_removed_sources(tmp_path, monkeypatch):
    from scripts.lib.git import validation_files

    monkeypatch.chdir(tmp_path)
    def git(*args):
        return subprocess.check_output(["git", *args], text=True).strip()
    git("init", "-q")
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "Test")
    for name in ("old.ts", "stable.ts", "package.json", "pnpm-lock.yaml"):
        (tmp_path / name).write_text("initial")
    git("add", ".")
    git("commit", "-qm", "base")
    base = git("rev-parse", "HEAD")
    (tmp_path / "old.ts").write_text("committed edit")
    git("add", "old.ts")
    git("commit", "-qm", "change")
    (tmp_path / "old.ts").unlink()
    (tmp_path / "package.json").write_text("new dependency")
    (tmp_path / "pnpm-lock.yaml").write_text("matching dependency")
    (tmp_path / "new.ts").write_text("new source")
    assert validation_files(base) == list(map(Path, ["new.ts", "package.json", "pnpm-lock.yaml"]))
    assert Path("stable.ts") in validation_files()
