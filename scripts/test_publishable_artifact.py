"""Unit tests for scripts/checks/publishable_artifact.py · LQ-70B B4."""

import json
from pathlib import Path

from scripts.checks.publishable_artifact import (
    PublishableArtifact,
    _covered_by_files,
    _export_targets,
)

REPO_ROOT = Path(__file__).resolve().parent.parent

GOOD = {
    "name": "@liquidify/x",
    "exports": {".": {"types": "./dist/index.d.ts", "import": "./dist/index.js"}},
    "files": ["dist", "LICENSE"],
    "scripts": {"build": "tsup", "prepack": "pnpm run build"},
}


def _pkg(tmp_path, name, data):
    d = tmp_path / "packages/@liquidify" / name
    d.mkdir(parents=True)
    (d / "package.json").write_text(json.dumps(data))


class TestHelpers:
    def test_export_targets_flatten(self):
        assert set(_export_targets({".": {"types": "./d.ts", "import": "./i.js"}})) == {"./d.ts", "./i.js"}

    def test_covered_by_files_dir(self):
        assert _covered_by_files("./dist/index.js", ["dist", "LICENSE"]) is True

    def test_covered_by_files_exact(self):
        assert _covered_by_files("./src/glass.css", ["dist", "src/glass.css"]) is True

    def test_not_covered(self):
        assert _covered_by_files("./build/x.css", ["dist"]) is False


class TestRun:
    def test_good_manifest_passes(self, monkeypatch, tmp_path):
        _pkg(tmp_path, "x", GOOD)
        monkeypatch.chdir(tmp_path)
        assert PublishableArtifact().run([]) == []

    def test_private_package_skipped(self, monkeypatch, tmp_path):
        _pkg(tmp_path, "x", {**GOOD, "private": True, "exports": "bad", "files": [], "scripts": {}})
        monkeypatch.chdir(tmp_path)
        assert PublishableArtifact().run([]) == []

    def test_export_outside_files_flagged(self, monkeypatch, tmp_path):
        bad = {**GOOD, "exports": {".": "./build/index.js"}}  # build/ not in files
        _pkg(tmp_path, "x", bad)
        monkeypatch.chdir(tmp_path)
        reports = PublishableArtifact().run([])
        assert any("not covered by `files`" in r.message for r in reports)

    def test_missing_prepack_flagged(self, monkeypatch, tmp_path):
        _pkg(tmp_path, "x", {**GOOD, "scripts": {"build": "tsup"}})  # no prepack
        monkeypatch.chdir(tmp_path)
        reports = PublishableArtifact().run([])
        assert any("prepack" in r.message for r in reports)

    def test_missing_files_flagged(self, monkeypatch, tmp_path):
        bad = {k: v for k, v in GOOD.items() if k != "files"}
        _pkg(tmp_path, "x", bad)
        monkeypatch.chdir(tmp_path)
        reports = PublishableArtifact().run([])
        assert any("non-empty `files`" in r.message for r in reports)


class TestRealTree:
    def test_real_publishable_packages_are_shaped(self, monkeypatch):
        monkeypatch.chdir(REPO_ROOT)
        reports = PublishableArtifact().run([])
        assert reports == [], [r.message for r in reports]


class TestMetadata:
    def test_name_stage_severity(self):
        assert PublishableArtifact.name == "publishable_artifact"
        assert PublishableArtifact.stage == "pre-push"
        assert PublishableArtifact.default_severity == "error"
