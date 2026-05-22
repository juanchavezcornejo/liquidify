"""LQ-214 · checker: no_raster.py

Reject raster image formats (PNG/JPG/GIF/WEBP) under packages/*/src/** so
glass visuals stay vector/CSS-driven. Playwright __screenshots__ baselines
are exempt by path.
"""

from fnmatch import fnmatch

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

RASTER_EXTS = (".png", ".jpg", ".jpeg", ".gif", ".webp")
SCOPED_GLOB = "packages/*/src/**"
SCREENSHOT_EXEMPT_GLOB = "*/__screenshots__/*"


class NoRaster(Checker):
    name = "no_raster"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            posix = path.as_posix()
            if path.suffix.lower() not in RASTER_EXTS:
                continue
            if not fnmatch(posix, SCOPED_GLOB):
                continue
            if fnmatch(posix, SCREENSHOT_EXEMPT_GLOB):
                continue
            report.add(
                self.name,
                f"Raster image {path.suffix.lower()} forbidden under packages/*/src/** — "
                "glass visuals must be vector/CSS-driven (use SVG or generated CSS).",
                file=posix,
                severity="error",
            )

        return report
