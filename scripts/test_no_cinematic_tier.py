"""Unit tests for scripts/checks/no_cinematic_tier.py · LQ-517 (ADR-0011)."""
from pathlib import Path

from scripts.checks.no_cinematic_tier import NoCinematicTier


def _run(files: dict[str, str], tmp_path: Path) -> "object":
    paths: list[Path] = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    checker = NoCinematicTier(changed_files=paths, stage="pre-commit")
    return checker.run()


class TestMetadata:
    def test_checker_metadata(self) -> None:
        assert NoCinematicTier.name == "no_cinematic_tier"
        assert NoCinematicTier.stages == ["pre-commit"]


class TestBannedVocabulary:
    def test_cinematic_blocked(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/useGlass.ts": "const cinematic = true\n"}, tmp_path)
        assert not r.passed

    def test_tier_negotiation_blocked(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/index.ts": 'export * from "./tier-negotiation"\n'}, tmp_path)
        assert not r.passed

    def test_data_tier_blocked(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/glass.css": '.lq-glass[data-tier="x"] {}\n'}, tmp_path)
        assert not r.passed

    def test_detect_capabilities_blocked(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/useGlass.ts": "detectCapabilities()\n"}, tmp_path)
        assert not r.passed

    def test_finding_carries_line_number(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/a.ts": "// ok\n// ok\nconst t = cinematic\n"}, tmp_path)
        assert not r.passed
        assert r.findings[0].line == 3


class TestAllowed:
    def test_clean_file_passes(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/useGlass.ts": "export const useGlass = () => null\n"}, tmp_path)
        assert r.passed

    def test_test_files_exempt(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/glass/src/index.test.ts": 'expect(exports).not.toContain("cinematic")\n'},
            tmp_path,
        )
        assert r.passed

    def test_outside_scope_ignored(self, tmp_path: Path) -> None:
        r = _run({"docs/adr/0011-css-svg-no-capture.md": "cinematic tier removed\n"}, tmp_path)
        assert r.passed

    def test_no_files_passes(self, tmp_path: Path) -> None:
        r = _run({}, tmp_path)
        assert r.passed
