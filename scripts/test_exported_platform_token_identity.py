"""Unit tests for scripts/checks/exported_platform_token_identity.py

LQ-audit P0.B1 (§5 P0.B1, §12) — the default public token artifacts must be
the iOS build, byte-identical to `build/web/ios/*`, and the build pipeline
must not read the archived macOS/iPadOS source dirs to produce them.

TDD: this checker does not exist yet. These tests are written first and are
expected to FAIL (import error) until scripts/checks/exported_platform_token_identity.py
is implemented.
"""

from pathlib import Path

import pytest

from scripts.checks.exported_platform_token_identity import (
    BUILD_WEB,
    ExportedPlatformTokenIdentity,
)

REPO_ROOT = Path(__file__).resolve().parent.parent


def _write(tmp_path: Path, rel: str, content: str) -> Path:
    p = tmp_path / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content)
    return p


def _build(tmp_path, default_css: str, ios_css: str, *, default_json: str | None = None, ios_json: str | None = None):
    _write(tmp_path, f"{BUILD_WEB}/variables.css", default_css)
    _write(tmp_path, f"{BUILD_WEB}/ios/variables.css", ios_css)
    if default_json is not None:
        _write(tmp_path, f"{BUILD_WEB}/tokens.json", default_json)
    if ios_json is not None:
        _write(tmp_path, f"{BUILD_WEB}/ios/tokens.json", ios_json)


class TestByteIdentity:
    def test_identical_default_and_ios_pass(self, monkeypatch, tmp_path):
        css = ":root {\n  --lq-space-1: 0.0625rem;\n}\n"
        _build(tmp_path, css, css, default_json="{}", ios_json="{}")
        monkeypatch.chdir(tmp_path)
        assert ExportedPlatformTokenIdentity().run([]) == []

    def test_mismatched_css_is_flagged(self, monkeypatch, tmp_path):
        _build(
            tmp_path,
            default_css=":root {\n  --lq-space-1: 0.0625rem; /* macOS */\n}\n",
            ios_css=":root {\n  --lq-space-1: 0.0625rem; /* iOS */\n}\n",
        )
        monkeypatch.chdir(tmp_path)
        reports = ExportedPlatformTokenIdentity().run([])
        assert len(reports) == 1
        assert reports[0].severity == "error"
        assert "variables.css" in reports[0].message

    def test_mismatched_tokens_json_is_flagged(self, monkeypatch, tmp_path):
        css = ":root {\n  --lq-space-1: 0.0625rem;\n}\n"
        _build(tmp_path, css, css, default_json='{"space-1":"macos"}', ios_json='{"space-1":"ios"}')
        monkeypatch.chdir(tmp_path)
        reports = ExportedPlatformTokenIdentity().run([])
        assert len(reports) == 1
        assert "tokens.json" in reports[0].message

    def test_absent_build_is_error_not_noop(self, monkeypatch, tmp_path):
        # P0.B3: a checker that silently returns [] when its input artifact
        # is missing lets a never-run (or interrupted) build pass the gate
        # as if the artifacts were identical. Must fail loudly instead.
        monkeypatch.chdir(tmp_path)
        reports = ExportedPlatformTokenIdentity().run([])
        assert len(reports) >= 1
        assert all(r.severity == "error" for r in reports)

    def test_partial_build_missing_ios_is_error_not_noop(self, monkeypatch, tmp_path):
        _write(tmp_path, f"{BUILD_WEB}/variables.css", ":root {}\n")
        monkeypatch.chdir(tmp_path)
        reports = ExportedPlatformTokenIdentity().run([])
        assert len(reports) >= 1
        assert all(r.severity == "error" for r in reports)

    def test_partial_build_missing_default_is_error_not_noop(self, monkeypatch, tmp_path):
        _write(tmp_path, f"{BUILD_WEB}/ios/variables.css", ":root {}\n")
        monkeypatch.chdir(tmp_path)
        reports = ExportedPlatformTokenIdentity().run([])
        assert len(reports) >= 1
        assert all(r.severity == "error" for r in reports)


class TestArchivedDirReadsRejected:
    """The build pipeline must not read the archived macOS/iPadOS raw source
    dirs (`src/raw/macos`, `src/raw/ipados`) — those sources stay on disk,
    unchanged and unreferenced (ADR-0014)."""

    def test_build_script_referencing_archived_raw_macos_is_flagged(self, monkeypatch, tmp_path):
        _build(tmp_path, ":root {}\n", ":root {}\n")
        _write(
            tmp_path,
            "packages/@liquidify/tokens/build.mjs",
            "source: [`src/raw/macos/**/*.json`],\n",
        )
        monkeypatch.chdir(tmp_path)
        changed = [Path("packages/@liquidify/tokens/build.mjs")]
        reports = ExportedPlatformTokenIdentity().run(changed)
        assert any("macos" in r.message.lower() for r in reports)
        assert any(r.severity == "error" for r in reports)

    def test_build_script_referencing_archived_raw_ipados_is_flagged(self, monkeypatch, tmp_path):
        _build(tmp_path, ":root {}\n", ":root {}\n")
        _write(
            tmp_path,
            "packages/@liquidify/tokens/build.mjs",
            "source: [`src/raw/ipados/**/*.json`],\n",
        )
        monkeypatch.chdir(tmp_path)
        changed = [Path("packages/@liquidify/tokens/build.mjs")]
        reports = ExportedPlatformTokenIdentity().run(changed)
        assert any("ipados" in r.message.lower() for r in reports)

    def test_ios_only_build_script_is_clean(self, monkeypatch, tmp_path):
        _build(tmp_path, ":root {}\n", ":root {}\n")
        _write(
            tmp_path,
            "packages/@liquidify/tokens/build.mjs",
            "source: [`src/raw/ios/**/*.json`],\n",
        )
        monkeypatch.chdir(tmp_path)
        changed = [Path("packages/@liquidify/tokens/build.mjs")]
        assert ExportedPlatformTokenIdentity().run(changed) == []

    def test_reverted_platforms_array_is_flagged_even_without_literal_match(self, monkeypatch, tmp_path):
        # The real vector: style-dictionary.config.ts builds its `source`
        # glob as `src/raw/${platform}/**/*.json` — a runtime string
        # interpolation, not a literal `raw/macos` substring. Reverting
        # PLATFORMS to a three-platform array re-reads the archived dirs
        # while emitting no literal string the scan above can catch. This
        # checker must reject it anyway by parsing the PLATFORMS array
        # itself, and must do so even if build.mjs is not in the changed
        # set for this commit (unconditional real-disk read).
        _build(tmp_path, ":root {}\n", ":root {}\n")
        _write(
            tmp_path,
            "packages/@liquidify/tokens/build.mjs",
            "const PLATFORMS = /** @type {const} */ (['macos', 'ios', 'ipados']);\n",
        )
        monkeypatch.chdir(tmp_path)
        reports = ExportedPlatformTokenIdentity().run([])
        assert any("PLATFORMS" in r.message for r in reports)
        assert any(r.severity == "error" for r in reports)

    def test_ios_only_platforms_array_is_clean(self, monkeypatch, tmp_path):
        _build(tmp_path, ":root {}\n", ":root {}\n")
        _write(
            tmp_path,
            "packages/@liquidify/tokens/build.mjs",
            "const PLATFORMS = /** @type {const} */ (['ios']);\n",
        )
        monkeypatch.chdir(tmp_path)
        assert ExportedPlatformTokenIdentity().run([]) == []

    def test_test_files_referencing_archived_dirs_are_not_flagged(self, monkeypatch, tmp_path):
        # A test asserting the archived dirs are unread legitimately
        # mentions them by name — that must not trip the gate.
        _build(tmp_path, ":root {}\n", ":root {}\n")
        _write(
            tmp_path,
            "packages/@liquidify/tokens/src/build.test.ts",
            "expect(text).not.toContain('src/raw/macos')\n",
        )
        monkeypatch.chdir(tmp_path)
        changed = [Path("packages/@liquidify/tokens/src/build.test.ts")]
        assert ExportedPlatformTokenIdentity().run(changed) == []


class TestRealTree:
    def test_real_build_default_matches_ios(self, monkeypatch):
        build_web = REPO_ROOT / BUILD_WEB
        if not build_web.is_dir():
            pytest.skip("tokens build/web absent — run `pnpm --filter @liquidify/tokens build`")
        monkeypatch.chdir(REPO_ROOT)
        reports = ExportedPlatformTokenIdentity().run([])
        assert reports == [], [r.message for r in reports]


class TestMetadata:
    def test_name_stage_severity(self):
        assert ExportedPlatformTokenIdentity.name == "exported_platform_token_identity"
        assert ExportedPlatformTokenIdentity.stage == "pre-commit"
        assert ExportedPlatformTokenIdentity.default_severity == "error"
