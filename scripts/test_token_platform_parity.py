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

    def test_any_asymmetry_flagged(self, monkeypatch, tmp_path):
        _platform(tmp_path, "ios", ["--lq-color-label-primary", "--lq-radius-md"])
        _platform(tmp_path, "ipados", ["--lq-color-label-primary", "--lq-radius-md"])
        _platform(tmp_path, "macos", ["--lq-color-label-primary"])  # missing --lq-radius-md
        monkeypatch.chdir(tmp_path)
        reports = TokenPlatformParity().run([])
        assert len(reports) == 1
        assert "--lq-radius-md" in reports[0].message
        assert reports[0].severity == "error"

    def test_system_color_asymmetry_now_flagged(self, monkeypatch, tmp_path):
        # No allowlist anymore: a macOS-absent system-color key IS a failure.
        _platform(tmp_path, "ios", ["--lq-color-system-blue-default-light"])
        _platform(tmp_path, "macos", [])
        monkeypatch.chdir(tmp_path)
        assert len(TokenPlatformParity().run([])) == 1

    def test_absent_build_is_error_not_noop(self, monkeypatch, tmp_path):
        # P0.B3 (A's corroborating half): a checker that silently returns []
        # when the build it's supposed to verify is missing lets a partially
        # failed (or never-run) build pass the gate as if it were clean. The
        # gate must fail loudly instead — "not enough platforms built to
        # compare" is not the same fact as "the platforms are at parity".
        monkeypatch.chdir(tmp_path)
        reports = TokenPlatformParity().run([])
        assert len(reports) == 1
        assert reports[0].severity == "error"

    def test_partial_build_only_one_platform_is_error_not_noop(self, monkeypatch, tmp_path):
        # Same silent-pass class, different trigger: BUILD_WEB exists but only
        # one platform actually built (an interrupted/partial build) — the
        # "not enough platforms built to compare" branch must also fail, not
        # return [] as if nothing needed checking.
        _platform(tmp_path, "ios", ["--lq-color-label-primary"])
        monkeypatch.chdir(tmp_path)
        reports = TokenPlatformParity().run([])
        assert len(reports) == 1
        assert reports[0].severity == "error"


class TestRealTree:
    def test_real_build_is_strictly_parity(self, monkeypatch):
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
