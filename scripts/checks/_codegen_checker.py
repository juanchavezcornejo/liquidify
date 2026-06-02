"""Shared helper for codegen-freshness checkers.

Both `glass_engine_generated_fresh` and `material_tokens_generated_fresh`
follow the same pattern: shell the generator with ``--check`` and turn a
non-zero exit code into a Report. Centralise the logic so timeout values,
error message format, and Node-not-found wording stay consistent.
"""

import shutil
import subprocess
from pathlib import Path

from scripts.lib.report import Report


def run_node_codegen_check(
    checker_name: str,
    generator: Path,
    repo_root: Path,
) -> list[Report]:
    """Run ``node <repo_root>/<generator> --check`` and return any Reports.

    Args:
        checker_name: The checker's ``name`` attribute (used in Report.checker).
        generator:    Repo-relative path to the ``.mjs`` generator script.
        repo_root:    Absolute path to the repository root (used as cwd and to
                      resolve ``generator``).
    """
    node = shutil.which("node")
    if node is None:
        return [
            Report(
                checker=checker_name,
                severity="error",
                message=f"node not found on PATH; cannot verify {checker_name} generated files",
                file=generator,
                fix="install Node 22+ (CI uses actions/setup-node@v4)",
            )
        ]
    try:
        result = subprocess.run(
            [node, str(repo_root / generator), "--check"],
            capture_output=True,
            text=True,
            check=False,
            timeout=30,
            cwd=str(repo_root),
        )
    except subprocess.TimeoutExpired:
        return [
            Report(
                checker=checker_name,
                severity="error",
                message=f"{checker_name} codegen --check timed out after 30s",
                file=generator,
            )
        ]
    if result.returncode == 0:
        return []
    raw = (result.stderr or result.stdout or "").strip()
    message = raw.splitlines()[0] if raw else f"{checker_name} generated files are stale"
    return [
        Report(
            checker=checker_name,
            severity="error",
            message=message,
            file=generator,
            fix=f"run `node {generator}` and commit the updated generated files",
        )
    ]
