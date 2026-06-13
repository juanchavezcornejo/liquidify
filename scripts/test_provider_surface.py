"""Unit tests for scripts/checks/provider_surface.py · LQ-519 (ADR-0013)."""
from pathlib import Path

from scripts.checks.provider_surface import ProviderSurface


def _run(files: dict[str, str], tmp_path: Path) -> "object":
    paths: list[Path] = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    checker = ProviderSurface(changed_files=paths, stage="pre-commit")
    return checker.run()


class TestMetadata:
    def test_checker_metadata(self) -> None:
        assert ProviderSurface.name == "provider_surface"
        assert ProviderSurface.stages == ["pre-commit"]


class TestBanned:
    def test_glassroot_reference_blocked(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/glass/src/index.ts": 'export { GlassRoot } from "./GlassRoot"\n'},
            tmp_path,
        )
        assert not r.passed

    def test_platformprovider_reference_blocked(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/react/src/index.ts": 'export { PlatformProvider } from "./platform"\n'},
            tmp_path,
        )
        assert not r.passed

    def test_glassroot_usage_in_component_blocked(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/react/src/app.tsx": "return <GlassRoot>{children}</GlassRoot>\n"},
            tmp_path,
        )
        assert not r.passed


class TestAllowed:
    def test_three_providers_pass(self, tmp_path: Path) -> None:
        r = _run(
            {
                "packages/@liquidify/glass/src/index.ts": (
                    'export { Material } from "./Material"\nexport { Backdrop } from "./Backdrop"\n'
                ),
                "packages/@liquidify/react/src/index.ts": 'export { Theme } from "./Theme"\n',
            },
            tmp_path,
        )
        assert r.passed

    def test_test_files_exempt(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/glass/src/index.test.ts": 'expect(names).not.toContain("GlassRoot")\n'},
            tmp_path,
        )
        assert r.passed

    def test_outside_scope_ignored(self, tmp_path: Path) -> None:
        r = _run({"docs/adr/0013-provider-surface.md": "GlassRoot renamed to Material\n"}, tmp_path)
        assert r.passed
