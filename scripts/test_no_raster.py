"""Unit tests for scripts/checks/no_raster.py · LQ-214."""
from pathlib import Path

from scripts.checks.no_raster import NoRaster, RASTER_EXTS


def _run(files: list[str]) -> "object":
    checker = NoRaster(changed_files=[Path(f) for f in files], stage="pre-commit")
    return checker.run()


class TestConstants:
    def test_raster_exts(self) -> None:
        assert ".png" in RASTER_EXTS
        assert ".jpg" in RASTER_EXTS
        assert ".jpeg" in RASTER_EXTS
        assert ".gif" in RASTER_EXTS
        assert ".webp" in RASTER_EXTS

    def test_checker_metadata(self) -> None:
        assert NoRaster.name == "no_raster"
        assert NoRaster.stages == ["pre-commit"]


class TestRejectedPaths:
    def test_png_in_packages_src_blocked(self) -> None:
        r = _run(["packages/react/src/assets/icon.png"])
        assert not r.passed
        assert any("no_raster" == f.checker for f in r.findings)

    def test_jpg_in_glass_src_blocked(self) -> None:
        r = _run(["packages/glass/src/textures/bg.jpg"])
        assert not r.passed

    def test_jpeg_blocked(self) -> None:
        r = _run(["packages/react/src/img/photo.jpeg"])
        assert not r.passed

    def test_gif_blocked(self) -> None:
        r = _run(["packages/react/src/anim/loader.gif"])
        assert not r.passed

    def test_webp_blocked(self) -> None:
        r = _run(["packages/react/src/icon.webp"])
        assert not r.passed

    def test_uppercase_ext_blocked(self) -> None:
        r = _run(["packages/react/src/icon.PNG"])
        assert not r.passed

    def test_multiple_rasters_all_reported(self) -> None:
        r = _run([
            "packages/react/src/a.png",
            "packages/glass/src/b.jpg",
        ])
        assert not r.passed
        assert len(r.findings) == 2


class TestAllowedPaths:
    def test_screenshot_baselines_exempt(self) -> None:
        r = _run(["packages/react/src/components/Button/__screenshots__/ios-iphone-pro.png"])
        assert r.passed

    def test_svg_allowed(self) -> None:
        r = _run(["packages/react/src/icon.svg"])
        assert r.passed

    def test_raster_outside_packages_ignored(self) -> None:
        r = _run([
            "apps/docs/public/hero.png",
            "playwright-report/screenshot.png",
        ])
        assert r.passed

    def test_no_files_passes(self) -> None:
        r = _run([])
        assert r.passed
        assert len(r.findings) == 0

    def test_non_image_files_ignored(self) -> None:
        r = _run([
            "packages/react/src/index.ts",
            "packages/react/src/spec.md",
        ])
        assert r.passed


class TestMessageContent:
    def test_message_mentions_extension(self) -> None:
        r = _run(["packages/react/src/foo.png"])
        assert ".png" in r.findings[0].message

    def test_finding_has_file_path(self) -> None:
        r = _run(["packages/react/src/foo.png"])
        assert r.findings[0].file == "packages/react/src/foo.png"
