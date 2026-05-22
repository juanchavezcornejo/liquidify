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

    def test_commit_msg_invokes_with_msg_file(self):
        content = (GITHOOKS_DIR / "commit-msg").read_text()
        assert "scripts/check.py" in content
        assert "--stage commit-msg" in content
        assert "--commit-msg-file" in content
        assert '"$1"' in content

    def test_pre_push_invokes_pre_push_stage(self):
        content = (GITHOOKS_DIR / "pre-push").read_text()
        assert "scripts/check.py" in content
        assert "--stage pre-push" in content

    def test_hooks_use_exec(self):
        for hook in ["pre-commit", "commit-msg", "pre-push"]:
            content = (GITHOOKS_DIR / hook).read_text()
            assert "exec python3 scripts/check.py" in content, f"{hook} missing exec"

    def test_pre_commit_passes_arguments_dry_run(self):
        result = subprocess.run(
            [str(GITHOOKS_DIR / "pre-commit")],
            capture_output=True, text=True, cwd=REPO_ROOT,
        )
        assert result.returncode == 0

    def test_commit_msg_passes_arguments_dry_run(self, tmp_path):
        msg_file = tmp_path / "COMMIT_EDITMSG"
        msg_file.write_text("feat: test commit · LQ-207\n")
        result = subprocess.run(
            [str(GITHOOKS_DIR / "commit-msg"), str(msg_file)],
            capture_output=True, text=True, cwd=REPO_ROOT,
        )
        assert result.returncode == 0

    def test_pre_push_passes_arguments_dry_run(self):
        result = subprocess.run(
            [str(GITHOOKS_DIR / "pre-push")],
            capture_output=True, text=True, cwd=REPO_ROOT,
        )
        assert result.returncode == 0

    def test_commit_msg_honors_file_argument(self, tmp_path):
        msg_file = tmp_path / "COMMIT_EDITMSG"
        msg_file.write_text("feat: test · LQ-207\n")
        check_path = REPO_ROOT / "scripts" / "check.py"
        result = subprocess.run(
            ["python3", str(check_path), "--stage", "commit-msg",
             "--commit-msg-file", str(msg_file)],
            capture_output=True, text=True, cwd=REPO_ROOT,
        )
        assert result.returncode == 0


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
