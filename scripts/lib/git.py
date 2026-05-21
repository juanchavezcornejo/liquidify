import subprocess
import re
from pathlib import Path

def changed_files(staged: bool = True) -> list[Path]:
    """Return list of changed file paths relative to repo root."""
    if staged:
        result = subprocess.run(
            ["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR"],
            capture_output=True, text=True, check=True
        )
    else:
        result = subprocess.run(
            ["git", "diff", "--name-only", "--diff-filter=ACMR"],
            capture_output=True, text=True, check=True
        )
    return [Path(f) for f in result.stdout.strip().splitlines() if f]

def commit_message() -> str:
    """Return the commit message being proposed (from .git/COMMIT_EDITMSG)."""
    msg_path = Path(".git/COMMIT_EDITMSG")
    if msg_path.exists():
        return msg_path.read_text().strip()
    return ""

def branch_name() -> str:
    """Return the current branch name."""
    result = subprocess.run(
        ["git", "rev-parse", "--abbrev-ref", "HEAD"],
        capture_output=True, text=True, check=True
    )
    return result.stdout.strip()

def is_on_main() -> bool:
    return branch_name() in ("main", "master")
