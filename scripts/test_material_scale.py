"""Unit tests for scripts/checks/material_scale.py · LQ-518 (ADR-0012)."""
from pathlib import Path

from scripts.checks.material_scale import MaterialScale


def _run(files: dict[str, str], tmp_path: Path) -> "object":
    paths: list[Path] = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    checker = MaterialScale(changed_files=paths, stage="pre-commit")
    return checker.run()


class TestMetadata:
    def test_checker_metadata(self) -> None:
        assert MaterialScale.name == "material_scale"
        assert MaterialScale.stages == ["pre-commit"]


class TestBanned:
    def test_quoted_interactive_in_union_blocked(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/glass/src/layers/l1.tsx": 'export const M = ["regular", "interactive"] as const\n'},
            tmp_path,
        )
        assert not r.passed

    def test_interactive_selector_in_css_blocked(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/glass/src/glass.css": '.lq-glass[data-glass-material="interactive"] {}\n'},
            tmp_path,
        )
        assert not r.passed

    def test_single_quoted_interactive_blocked(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/glass/src/x.ts": "const m = 'interactive'\n"},
            tmp_path,
        )
        assert not r.passed

    def test_finding_carries_line(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/glass/src/x.ts": '// ok\nconst m = "interactive"\n'},
            tmp_path,
        )
        assert not r.passed
        assert r.findings[0].line == 2


class TestAllowed:
    def test_unquoted_prose_interactive_passes(self, tmp_path: Path) -> None:
        # Comments may use the English word; only the quoted enum value is banned.
        r = _run(
            {"packages/@liquidify/react/src/button.tsx": "// disabled controls show no interactive feedback\n"},
            tmp_path,
        )
        assert r.passed

    def test_new_scale_passes(self, tmp_path: Path) -> None:
        r = _run(
            {
                "packages/@liquidify/glass/src/layers/l1.tsx": (
                    'export const M = ["frosted", "regular", "clear"] as const\n'
                )
            },
            tmp_path,
        )
        assert r.passed

    def test_test_files_exempt(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/glass/src/x.test.ts": 'expect(M).not.toContain("interactive")\n'},
            tmp_path,
        )
        assert r.passed

    def test_outside_scope_ignored(self, tmp_path: Path) -> None:
        r = _run({"docs/adr/0012-material-a11y-scale.md": '"interactive" was removed\n'}, tmp_path)
        assert r.passed
