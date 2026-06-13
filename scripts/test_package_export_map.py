"""Unit tests for scripts/checks/package_export_map.py · LQ-520 (ADR-0015, D5)."""
import json
from pathlib import Path

from scripts.checks.package_export_map import PackageExportMap


def _run(files: dict[str, dict], tmp_path: Path) -> "object":
    paths: list[Path] = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(content), encoding="utf-8")
        paths.append(p)
    return PackageExportMap(changed_files=paths, stage="pre-push").run()


GOOD = {
    "name": "@liquidify/x",
    "exports": {".": "./src/index.ts"},
    "sideEffects": False,
}


class TestMetadata:
    def test_checker_metadata(self) -> None:
        assert PackageExportMap.name == "package_export_map"
        assert PackageExportMap.stages == ["pre-push"]


class TestBanned:
    def test_missing_exports_blocked(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/x/package.json": {"name": "@liquidify/x", "sideEffects": False}}, tmp_path)
        assert not r.passed

    def test_missing_sideeffects_blocked(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/x/package.json": {"name": "@liquidify/x", "exports": {".": "./src/index.ts"}}},
            tmp_path,
        )
        assert not r.passed

    def test_string_exports_blocked(self, tmp_path: Path) -> None:
        # A bare string export is not a conditions/subpath map.
        r = _run(
            {"packages/@liquidify/x/package.json": {"name": "@liquidify/x", "exports": "./src/index.ts", "sideEffects": False}},
            tmp_path,
        )
        assert not r.passed


class TestAllowed:
    def test_good_manifest_passes(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/x/package.json": GOOD}, tmp_path)
        assert r.passed

    def test_sideeffects_css_array_passes(self, tmp_path: Path) -> None:
        manifest = {**GOOD, "sideEffects": ["*.css"]}
        r = _run({"packages/@liquidify/x/package.json": manifest}, tmp_path)
        assert r.passed

    def test_non_package_json_ignored(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/x/tsconfig.json": {"compilerOptions": {}}}, tmp_path)
        assert r.passed

    def test_root_package_json_ignored(self, tmp_path: Path) -> None:
        # Only packages/* manifests are publishable.
        r = _run({"package.json": {"name": "@liquidify/monorepo", "private": True}}, tmp_path)
        assert r.passed
