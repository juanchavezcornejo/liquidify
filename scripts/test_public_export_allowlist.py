"""Unit tests for scripts/checks/public_export_allowlist.py · LQ-audit P0.B2."""

import json
from pathlib import Path

from scripts.checks.public_export_allowlist import (
    PublicExportAllowlist,
    find_dev_only_exports,
)


def _write_package_json(pkg_dir: Path, exports: dict[str, object]) -> Path:
    pkg_dir.mkdir(parents=True, exist_ok=True)
    pj = pkg_dir / "package.json"
    pj.write_text(json.dumps({"name": "@liquidify/react", "exports": exports}))
    return pj


class TestFindDevOnlyExports:
    def test_flags_story_kit_subpath(self):
        exports = {
            ".": {"types": "./dist/index.d.ts", "import": "./dist/index.js"},
            "./story-kit": {"types": "./dist/story-kit/index.d.ts", "import": "./dist/story-kit/index.js"},
        }
        assert find_dev_only_exports(exports) == ["./story-kit"]

    def test_clean_exports_pass(self):
        exports = {
            ".": {"types": "./dist/index.d.ts", "import": "./dist/index.js"},
            "./styles.css": "./dist/index.css",
        }
        assert find_dev_only_exports(exports) == []

    def test_root_export_never_flagged(self):
        # A root "." export never matches a dev-only marker no matter its key.
        assert find_dev_only_exports({".": {}}) == []


class TestPublicExportAllowlistChecker:
    def test_flags_story_kit_in_react_package(self, monkeypatch, tmp_path):
        rel = Path("packages/@liquidify/react/package.json")
        _write_package_json(
            tmp_path / "packages/@liquidify/react",
            {
                ".": {"types": "./dist/index.d.ts", "import": "./dist/index.js"},
                "./story-kit": {"types": "./dist/story-kit/index.d.ts", "import": "./dist/story-kit/index.js"},
            },
        )
        monkeypatch.chdir(tmp_path)
        reports = PublicExportAllowlist().run([rel])
        assert len(reports) == 1
        assert "story-kit" in reports[0].message
        assert reports[0].file == rel

    def test_passes_without_dev_only_exports(self, monkeypatch, tmp_path):
        rel = Path("packages/@liquidify/react/package.json")
        _write_package_json(
            tmp_path / "packages/@liquidify/react",
            {
                ".": {"types": "./dist/index.d.ts", "import": "./dist/index.js"},
                "./styles.css": "./dist/index.css",
            },
        )
        monkeypatch.chdir(tmp_path)
        assert PublicExportAllowlist().run([rel]) == []

    def test_scans_all_packages_when_no_files_given(self, monkeypatch, tmp_path):
        _write_package_json(
            tmp_path / "packages/@liquidify/react",
            {"./story-kit": {"types": "x", "import": "y"}},
        )
        _write_package_json(tmp_path / "packages/@liquidify/glass", {".": {}})
        monkeypatch.chdir(tmp_path)
        reports = PublicExportAllowlist().run([])
        assert len(reports) == 1
        assert reports[0].file == Path("packages/@liquidify/react/package.json")

    def test_missing_or_malformed_package_json_is_ignored(self, monkeypatch, tmp_path):
        rel = Path("packages/@liquidify/react/package.json")
        monkeypatch.chdir(tmp_path)
        # File does not exist at all.
        assert PublicExportAllowlist().run([rel]) == []

        (tmp_path / "packages/@liquidify/react").mkdir(parents=True)
        (tmp_path / rel).write_text("{not json")
        assert PublicExportAllowlist().run([rel]) == []

    def test_package_json_without_exports_field_is_ignored(self, monkeypatch, tmp_path):
        rel = Path("packages/@liquidify/react/package.json")
        (tmp_path / "packages/@liquidify/react").mkdir(parents=True)
        (tmp_path / rel).write_text(json.dumps({"name": "@liquidify/react"}))
        monkeypatch.chdir(tmp_path)
        assert PublicExportAllowlist().run([rel]) == []
