"""tdd_ordering.py — enforce test-first commit order on component impls.

CLAUDE.md mandates: tests fail first; implementation makes them pass;
never modify tests to accommodate implementation. The mutation-probe
checker (LQ-210 / ADR-0002) already requires a falsification patch in
every test commit's body. This checker adds the missing structural
guard: for every component implementation file introduced on the branch,
the matching test file must have been added in an *earlier* (or the
*same*) commit, OR must already have existed at the branch's merge base.

The pipeline's step 5 (test authoring) is supposed to precede step 6
(implementation). A diff that lands `<Component>.tsx` in commit N and
`<Component>.test.tsx` in commit N+1 is a structural admission that the
implementation came first and the test was written to fit the code —
the exact failure mode the bible forbids.

Stage
-----
pre-push. Needs branch history; the pre-commit set is a single staged
diff and can't observe ordering.

Base resolution
---------------
1. ``LQ_TDD_BASE_REF`` env (CI pre-push job sets this to its computed
   merge base — same value the rest of the workflow uses).
2. ``git merge-base origin/main HEAD``.
3. ``git merge-base main HEAD``.
4. ``HEAD~1`` (best-effort fallback for detached / orphan branches).

If all fail or the base resolves to HEAD itself, the checker emits an
info-level "skipped" report and exits clean — the gate cannot signal
non-existent history.
"""

from __future__ import annotations

import os
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

COMPONENT_ROOT = "packages/@liquidify/react/src/components"


def _git(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", *args],
        capture_output=True,
        text=True,
        check=False,
    )


def _resolve_base() -> str | None:
    env_ref = os.environ.get("LQ_TDD_BASE_REF", "").strip()
    candidates: list[str] = []
    if env_ref:
        candidates.append(env_ref)
    candidates.extend([
        "__merge_base_origin_main__",
        "__merge_base_main__",
        "HEAD~1",
    ])

    head = _git("rev-parse", "HEAD")
    if head.returncode != 0:
        return None

    for cand in candidates:
        if cand == "__merge_base_origin_main__":
            mb = _git("merge-base", "origin/main", "HEAD")
        elif cand == "__merge_base_main__":
            mb = _git("merge-base", "main", "HEAD")
        else:
            mb = _git("rev-parse", cand)
        if mb.returncode != 0:
            continue
        sha = mb.stdout.strip()
        if not sha:
            continue
        return sha
    return None


def _added_index_by_path(base_sha: str) -> dict[str, int]:
    """Map each path added on branch to its earliest add-commit index.

    Index is the position of the commit in chronological order from
    base→HEAD (0 = first commit on branch). A path that is added,
    removed, and re-added keeps the *earliest* index.
    """
    proc = _git(
        "log",
        "--reverse",
        "--diff-filter=A",
        "--name-only",
        "--no-renames",
        "--format=__COMMIT__ %H",
        f"{base_sha}..HEAD",
    )
    if proc.returncode != 0:
        return {}

    first_add: dict[str, int] = {}
    commit_index = -1
    for raw_line in proc.stdout.splitlines():
        line = raw_line.rstrip()
        if not line:
            continue
        if line.startswith("__COMMIT__ "):
            commit_index += 1
            continue
        if line not in first_add:
            first_add[line] = commit_index
    return first_add


def _path_exists_at(base_sha: str, rel_posix: str) -> bool:
    proc = _git("cat-file", "-e", f"{base_sha}:{rel_posix}")
    return proc.returncode == 0


def _component_impl_paths_at_head() -> list[tuple[str, str]]:
    """Return (impl_path, test_path) pairs that exist in the working tree."""
    proc = _git(
        "ls-tree",
        "-r",
        "--name-only",
        "HEAD",
        COMPONENT_ROOT,
    )
    if proc.returncode != 0:
        return []

    pairs: list[tuple[str, str]] = []
    for line in proc.stdout.splitlines():
        line = line.strip()
        if not line:
            continue
        parts = line.split("/")
        try:
            comp_index = parts.index("components")
        except ValueError:
            continue
        if comp_index + 2 >= len(parts):
            continue
        comp_name = parts[comp_index + 1]
        filename = parts[comp_index + 2]
        if filename != f"{comp_name}.tsx":
            continue
        prefix = "/".join(parts[: comp_index + 2])
        impl = f"{prefix}/{comp_name}.tsx"
        test = f"{prefix}/{comp_name}.test.tsx"
        pairs.append((impl, test))
    return pairs


class TddOrdering(Checker):
    name = "tdd_ordering"
    stage = "pre-push"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        del files
        base = _resolve_base()
        if base is None:
            return [Report(
                checker=self.name,
                severity="info",
                message=(
                    "tdd_ordering skipped: could not resolve a branch base "
                    "(no LQ_TDD_BASE_REF, no origin/main, no main, no HEAD~1)"
                ),
            )]

        added_index = _added_index_by_path(base)
        if not added_index:
            return []

        pairs = _component_impl_paths_at_head()
        if not pairs:
            return []

        reports: list[Report] = []
        for impl_rel, test_rel in pairs:
            impl_idx = added_index.get(impl_rel)
            if impl_idx is None:
                continue

            test_idx = added_index.get(test_rel)
            if test_idx is None:
                if _path_exists_at(base, test_rel):
                    continue
                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"implementation {impl_rel} was added on this branch "
                        f"but its test {test_rel} was not — TDD ordering "
                        f"requires the test commit to land first."
                    ),
                    file=Path(impl_rel),
                    fix=(
                        "land a failing-test commit for the component before "
                        "the implementation commit. See CLAUDE.md pipeline "
                        "step 5 → step 6 and ADR-0002."
                    ),
                ))
                continue

            if test_idx > impl_idx:
                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"test {test_rel} (commit #{test_idx}) was added "
                        f"AFTER impl {impl_rel} (commit #{impl_idx}). "
                        f"TDD ordering requires the test to land in an "
                        f"earlier or the same commit."
                    ),
                    file=Path(impl_rel),
                    fix=(
                        "reorder the branch so the test commit precedes the "
                        "impl commit (interactive rebase), or squash into "
                        "one commit and let mutation_probe gate the proof. "
                        "CLAUDE.md / ADR-0002."
                    ),
                ))

        return reports
