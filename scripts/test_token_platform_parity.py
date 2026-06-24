"""Unit tests for scripts/checks/token_platform_parity.py · LQ-70B B15."""

from pathlib import Path

import pytest

from scripts.checks.token_platform_parity import BUILD_WEB, TokenPlatformParity

REPO_ROOT = Path(__file__).resolve().parent.parent


def _platform(tmp_path, plat: str, keys: list[str]):
    d = tmp_path / BUILD_WEB / plat
    d.mkdir(parents=True)
    body = ":root {\n" + "\n".join(f"  {k}: 0;" for k in keys) + "\n}\n"
    (d / "variables.css").write_text(body)


class TestRun:
    def test_matching_platforms_pass(self, monkeypatch, tmp_path):
        for p in ("ios", "ipados", "macos"):
            _platform(tmp_path, p, ["--lq-color-label-primary", "--lq-radius-md"])
        monkeypatch.chdir(tmp_path)
        assert TokenPlatformParity().run([]) == []

    def test_unexpected_asymmetry_flagged(self, monkeypatch, tmp_path):
        _platform(tmp_path, "ios", ["--lq-color-label-primary", "--lq-radius-md"])
        _platform(tmp_path, "ipados", ["--lq-color-label-primary", "--lq-radius-md"])
        _platform(tmp_path, "macos", ["--lq-color-label-primary"])  # missing --lq-radius-md
        monkeypatch.chdir(tmp_path)
        reports = TokenPlatformParity().run([])
        assert len(reports) == 1
        assert "--lq-radius-md" in reports[0].message
        assert reports[0].severity == "error"

    def test_macos_system_color_gap_allowlisted(self, monkeypatch, tmp_path):
        _platform(tmp_path, "ios", ["--lq-color-system-blue-default-light", "--lq-radius-md"])
        _platform(tmp_path, "ipados", ["--lq-color-system-blue-default-light", "--lq-radius-md"])
        _platform(tmp_path, "macos", ["--lq-radius-md"])  # missing the system-color key — allowed
        monkeypatch.chdir(tmp_path)
        assert TokenPlatformParity().run([]) == []

    def test_stale_l4_keys_allowlisted_on_ios(self, monkeypatch, tmp_path):
        _platform(tmp_path, "ios", ["--lq-radius-md"])
        _platform(tmp_path, "ipados", ["--lq-radius-md", "--lq-glass-engine-chromatic-offset"])
        _platform(tmp_path, "macos", ["--lq-radius-md", "--lq-glass-engine-chromatic-offset"])
        monkeypatch.chdir(tmp_path)
        assert TokenPlatformParity().run([]) == []

    def test_absent_build_is_noop(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        assert TokenPlatformParity().run([]) == []


class TestRealTree:
    def test_real_build_parity_or_allowlisted(self, monkeypatch):
        if not (REPO_ROOT / BUILD_WEB).is_dir():
            pytest.skip("tokens build/web absent — run `pnpm --filter @liquidify/tokens build`")
        monkeypatch.chdir(REPO_ROOT)
        reports = TokenPlatformParity().run([])
        assert reports == [], [r.message for r in reports]


class TestMetadata:
    def test_name_stage_severity(self):
        assert TokenPlatformParity.name == "token_platform_parity"
        assert TokenPlatformParity.stage == "pre-push"
        assert TokenPlatformParity.default_severity == "error"
