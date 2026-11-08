"""Git primitives — subprocess-only, no bash-isms (ADR-0001).

Python 3.11+. All paths returned relative to repo root.
"""

import subprocess
import sys
from pathlib import Path
from typing import Literal

Stage = Literal["pre-commit", "commit-msg", "pre-push"]

ZERO_SHA = "0" * 40

_pre_push_refs_cache: list[tuple[str, str, str, str]] = []


def pre_push_refs() -> list[tuple[str, str, str, str]]:
    return list(_pre_push_refs_cache)


def changed_files(stage: Stage) -> list[Path]:
    """Return list of changed file paths relative to repo root.

    pre-commit / commit-msg: `git diff --cached --name-only --diff-filter=ACMR`.
    pre-push: parse refspecs from stdin; for each line diff
    `<remote-sha>..<local-sha>` (full tree if remote is 0{40}); fall back
    to `git diff --name-only @{u}..HEAD` when stdin is empty.
    """
    if stage in ("pre-commit", "commit-msg"):
        result = subprocess.run(
            ["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR"],
            capture_output=True, text=True, check=True,
        )
        return [Path(f) for f in result.stdout.strip().splitlines() if f]

    # pre-push stage
    stdin_lines = sys.stdin.read().strip().splitlines()
    files: list[Path] = []
    _pre_push_refs_cache.clear()

    if stdin_lines:
        for line in stdin_lines:
            parts = line.split()
            if len(parts) < 4:
                continue
            local_ref, local_sha, remote_ref, remote_sha = (
                parts[0], parts[1], parts[2], parts[3]
            )
            _pre_push_refs_cache.append((local_ref, local_sha, remote_ref, remote_sha))
            if remote_sha == ZERO_SHA:
                result = subprocess.run(
                    ["git", "ls-files"],
                    capture_output=True, text=True, check=True,
                )
            else:
                result = subprocess.run(
                    ["git", "diff", "--name-only", f"{remote_sha}..{local_sha}"],
                    capture_output=True, text=True, check=True,
                )
            for f in result.stdout.strip().splitlines():
                if f:
                    files.append(Path(f))
    else:
        # No stdin — fall back to upstream diff
        result = subprocess.run(
            ["git", "diff", "--name-only", "@{u}..HEAD"],
            capture_output=True, text=True,
        )
        if result.returncode == 0:
            for f in result.stdout.strip().splitlines():
                if f:
                    files.append(Path(f))
        else:
            print(f"git: upstream diff failed ({result.stderr.strip()}); "
                  f"no files to check", file=sys.stderr)

    return files


def commit_msg(path: Path) -> str:
    """Read the commit message from the file passed by the hook ($1).

    Resolves the path via ``git rev-parse --git-path`` when the caller
    passed a relative ``.git/...`` path that does not exist. Inside a
    linked worktree, ``.git`` is a *file* (the gitdir pointer), not a
    directory, so ``.git/COMMIT_EDITMSG`` evaluates to a non-existent
    path and the gate silently sees an empty message.
    """
    if path.exists():
        return path.read_text().strip()
    posix = path.as_posix()
    if posix.startswith(".git/"):
        rel = posix[len(".git/"):]
        result = subprocess.run(
            ["git", "rev-parse", "--git-path", rel],
            capture_output=True, text=True, check=False,
        )
        if result.returncode == 0:
            resolved = Path(result.stdout.strip())
            if resolved.exists():
                return resolved.read_text().strip()
    return ""


def branch_name() -> str:
    """Return the current branch name, or '' on detached HEAD."""
    result = subprocess.run(
        ["git", "symbolic-ref", "--short", "HEAD"],
        capture_output=True, text=True,
    )
    if result.returncode == 0:
        return result.stdout.strip()
    return ""


def repo_root() -> Path:
    """Return the repository root as an absolute Path."""
    result = subprocess.run(
        ["git", "rev-parse", "--show-toplevel"],
        capture_output=True, text=True, check=True,
    )
    return Path(result.stdout.strip())


def validation_files(base: str = "") -> list[Path]:
    """Existing files built by local gates: push range plus working-tree edits.

    A hook checks the working tree, not a detached copy of HEAD. Include local
    edits and new files so manifests and their lockfiles are checked together;
    omit paths removed since the base instead of parsing nonexistent sources.
    """
    commands = [
        ["git", "diff", "--name-only", "--diff-filter=ACMR", f"{base}..HEAD"]
        if base else ["git", "ls-files"],
        ["git", "diff", "--name-only", "--diff-filter=ACMR", "HEAD"],
        ["git", "ls-files", "--others", "--exclude-standard"],
    ]
    files: set[Path] = set()
    for command in commands:
        result = subprocess.run(command, capture_output=True, text=True, check=True)
        files.update(Path(name) for name in result.stdout.splitlines() if name)
    return sorted(path for path in files if path.is_file())
