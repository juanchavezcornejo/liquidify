"""Unit tests for scripts/checks/bundle_budget.py · LQ-527."""

import random
import string
from pathlib import Path

from scripts.checks.bundle_budget import DEFAULT_BUDGET_GZ, BundleBudget


def _run(files: dict[str, str], tmp_path: Path):
    paths: list[Path] = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    return BundleBudget(changed_files=paths, stage="pre-push").run()


def _incompressible(n: int) -> str:
    """High-entropy text whose gzip size is ~n bytes (seeded → deterministic)."""
    rng = random.Random(42)
    body = "".join(rng.choices(string.ascii_letters + string.digits, k=n))
    return f'export const BLOB = "{body}"\n'


class TestMetadata:
    def test_metadata(self) -> None:
        assert BundleBudget.name == "bundle_budget"
        assert BundleBudget.stage == "pre-push"


class TestBudget:
    def test_small_component_passes(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/react/src/components/toggle/toggle.tsx": "export const Toggle = () => null\n"},
            tmp_path,
        )
        assert r.passed

    def test_oversized_component_fails(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/react/src/components/huge/huge.tsx": _incompressible(DEFAULT_BUDGET_GZ * 3)},
            tmp_path,
        )
        assert not r.passed

    def test_test_and_story_files_excluded(self, tmp_path: Path) -> None:
        blob = _incompressible(DEFAULT_BUDGET_GZ * 3)
        r = _run(
            {
                "packages/@liquidify/react/src/components/toggle/toggle.tsx": "export const Toggle = () => null\n",
                "packages/@liquidify/react/src/components/toggle/toggle.test.tsx": blob,
                "packages/@liquidify/react/src/components/toggle/toggle.stories.tsx": blob,
            },
            tmp_path,
        )
        assert r.passed

    def test_non_component_files_ignored(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/react/src/index.ts": _incompressible(DEFAULT_BUDGET_GZ * 3)},
            tmp_path,
        )
        assert r.passed
