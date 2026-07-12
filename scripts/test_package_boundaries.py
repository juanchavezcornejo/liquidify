"""Unit tests for scripts/checks/package_boundaries.py (§6.11 / §12 gate table).

Audit finding: the layering guard (`react → glass → tokens`, never upward)
doesn't know `@liquidify/motion` exists — `IMPORT_RE` only matches
`react|glass|tokens` and `PACKAGE_RANK`/`_own_package` have no motion entry.
`@liquidify/glass` legitimately imports `@liquidify/motion`
(`liquid-lens.ts`, `warp-controller.ts`, `useLiquidLens.ts`, `index.ts` all do
today) — a real dependency edge the checker is currently blind to in BOTH
directions: it can't recognize a file living in `packages/@liquidify/motion`
as owned by that package, and it can't flag an illegal upward import INTO
motion from a higher layer.
"""

from pathlib import Path

from scripts.checks.package_boundaries import PackageBoundaries, _own_package

REACT_FILE = Path("packages/@liquidify/react/src/components/button/button.tsx")
GLASS_FILE = Path("packages/@liquidify/glass/src/liquid-lens.ts")
MOTION_FILE = Path("packages/@liquidify/motion/src/scheduler.ts")


def _run(tmp_path: Path, rel_path: Path, content: str) -> list:
    fpath = tmp_path / rel_path
    fpath.parent.mkdir(parents=True, exist_ok=True)
    fpath.write_text(content)
    return PackageBoundaries(changed_files=[], stage="pre-commit").run([fpath])


class TestMotionRecognizedAsOwnPackage:
    def test_motion_path_resolves_to_motion_package(self):
        assert _own_package(str(MOTION_FILE)) == "@liquidify/motion"


class TestGlassImportingMotionIsLegal:
    def test_glass_importing_motion_produces_no_violation(self, tmp_path):
        content = 'import { createScheduler } from "@liquidify/motion"\n'
        reports = _run(tmp_path, GLASS_FILE, content)
        assert reports == [], [r.message for r in reports]


class TestMotionCannotImportUpward:
    def test_motion_importing_glass_is_illegal(self, tmp_path):
        # glass depends on motion (glass/package.json), so the reverse edge
        # (motion → glass) is upward and must be rejected — otherwise the two
        # packages could form an import cycle undetected.
        content = 'import { something } from "@liquidify/glass"\n'
        reports = _run(tmp_path, MOTION_FILE, content)
        assert len(reports) == 1
        assert "motion" in reports[0].message
        assert "glass" in reports[0].message

    def test_motion_importing_react_is_illegal(self, tmp_path):
        content = 'import { Button } from "@liquidify/react"\n'
        reports = _run(tmp_path, MOTION_FILE, content)
        assert len(reports) == 1
        assert "motion" in reports[0].message
        assert "react" in reports[0].message


class TestReactImportingMotionDirectlyIsLegal:
    def test_react_importing_motion_produces_no_violation(self, tmp_path):
        # react sits above glass which sits above motion; a react file may
        # import motion directly (same shape as it importing tokens directly).
        content = 'import { createScheduler } from "@liquidify/motion"\n'
        reports = _run(tmp_path, REACT_FILE, content)
        assert reports == [], [r.message for r in reports]


class TestExistingBoundariesUnaffected:
    def test_tokens_importing_react_still_illegal(self, tmp_path):
        tokens_file = Path("packages/@liquidify/tokens/src/build.ts")
        content = 'import { Button } from "@liquidify/react"\n'
        reports = _run(tmp_path, tokens_file, content)
        assert len(reports) == 1
        assert "tokens" in reports[0].message
