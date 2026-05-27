"""LQ-411 · checker: waapi_present.py

§12 motion-verification gate (pre-commit). Where a component declares motion,
its tests must assert on the Web Animations API — animations should be
verified, not merely rendered. A component "declares motion" when its
implementation references a motion token (`--lq-duration-*` / `--lq-easing-*`),
a CSS `animation`/`transition`/`@keyframes`, or calls `.animate(`. Such a
component must carry a WAAPI assertion in its `*.test.tsx`
(`element.getAnimations(...)`, `.animate(`, or an `Animation` reference).

A motion component without a WAAPI assertion is flagged. A motion component
with one passes. Components that declare no motion are exempt. When no
components exist yet the checker is a no-op (it scans the component root).
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

COMPONENT_ROOTS = [
    "packages/@liquidify/react/src/components",
]

# Implementation signals that a component animates. The `animation:` /
# `transition:` shorthands are matched only when their value is not `none`,
# so reset blocks (`animation: none`, `transition: none;`) do not trip the
# gate as false positives.
MOTION_RE = re.compile(
    r"--lq-(?:duration|easing)-"
    r"|\.animate\s*\("
    r"|@keyframes\b"
    r"|\b(?:animation|transition)\s*:(?!\s*none\b)",
)

# Test signals that the animation is asserted via the Web Animations API.
WAAPI_ASSERT_RE = re.compile(
    r"\.getAnimations\s*\(" r"|\.animate\s*\(" r"|\bgetAnimations\b" r"|\bAnimation\b",
)


class WaapiPresent(Checker):
    name = "waapi_present"
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()

        for root_rel in COMPONENT_ROOTS:
            root = cwd / root_rel
            if not root.is_dir():
                continue
            for entry in sorted(root.iterdir()):
                if entry.is_dir():
                    self._check_component(entry, reports, cwd)

        return reports

    def _check_component(self, comp_dir: Path, reports: list[Report], cwd: Path) -> None:
        name = comp_dir.name
        impl = comp_dir / f"{name}.tsx"
        css = comp_dir / f"{name}.css"
        test = comp_dir / f"{name}.test.tsx"

        impl_src = self._read(impl) + self._read(css)
        if not MOTION_RE.search(impl_src):
            return  # non-animated component — exempt

        if not test.is_file():
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=f"Component '{name}' declares motion but has no {name}.test.tsx to assert it",
                    file=comp_dir.relative_to(cwd),
                    fix="Add a test asserting element.getAnimations() reflects the declared motion (§12)",
                )
            )
            return

        if not WAAPI_ASSERT_RE.search(self._read(test)):
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=f"Component '{name}' declares motion but its tests make no Web Animations API assertion",
                    file=test.relative_to(cwd),
                    fix="Assert on element.getAnimations() / .animate() so the animation is verified, not just rendered (§12)",
                )
            )

    @staticmethod
    def _read(path: Path) -> str:
        if not path.is_file():
            return ""
        try:
            return path.read_text(errors="replace")
        except OSError:
            return ""
