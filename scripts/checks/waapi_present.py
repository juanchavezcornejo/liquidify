"""LQ-411 · checker: waapi_present.py  (+ LQ-70B B17: glass rAF controllers)

§12 motion-verification gate (pre-commit). Motion should be *verified*, not
merely rendered. Two surfaces are covered:

1. **Components** — where a `<name>.tsx` (+ `<name>.css`) declares motion (a
   motion token `--lq-duration-*`/`--lq-easing-*`, a CSS
   `animation`/`transition`/`@keyframes`, or a `.animate(` call), its
   `<name>.test.tsx` must carry a WAAPI assertion (`element.getAnimations(...)`,
   `.animate(`, or an `Animation` reference).

2. **Glass rAF controllers (B17)** — the liquid-lens / warp engine in
   `@liquidify/glass` animates via the shared **requestAnimationFrame**
   scheduler + spring integrator (`stepSpring`), *not* the Web Animations API,
   so the component WAAPI rule could never see it (L80: `waapi_present` scanned
   only `components/`). Any `@liquidify/glass/src/*.ts` controller that uses
   `stepSpring` must carry a co-located `*.test.ts` that drives the rAF
   scheduler (`createScheduler` + frame stepping) or makes a WAAPI assertion —
   i.e. the spring motion is stepped and observed, not just constructed.

A motion surface without a verifying assertion is flagged; one with it passes;
surfaces that declare no motion are exempt. The "WAAPI" name is kept for blast-
radius reasons (skip-lists, docs, ci) though the gate now also verifies rAF
motion — the e2e header rename (rAF, not WAAPI) is a separate follow-up.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

COMPONENT_ROOTS = [
    "packages/@liquidify/react/src/components",
]

# B17 — the glass engine's rAF motion controllers live directly under this dir.
GLASS_SRC_ROOT = "packages/@liquidify/glass/src"

# A glass controller "drives rAF spring motion" when it steps the shared spring
# integrator. `stepSpring` (imported from @liquidify/motion) is the precise
# marker — it scopes to liquid-lens.ts / warp-controller.ts and excludes the
# microtask coalescer, the React hook wrapper, and pure type/preset modules.
GLASS_MOTION_RE = re.compile(r"\bstepSpring\b")

# The rAF-motion is verified when the test drives frames through the scheduler
# (createScheduler + manual tick) or asserts via the Web Animations API.
GLASS_RAF_ASSERT_RE = re.compile(
    r"\bcreateScheduler\b" r"|\btick\s*\(" r"|\bscheduler\b" r"|\.getAnimations\s*\(" r"|\.animate\s*\("
)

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

        glass_root = cwd / GLASS_SRC_ROOT
        if glass_root.is_dir():
            for entry in sorted(glass_root.glob("*.ts")):
                self._check_glass_controller(entry, reports, cwd)

        return reports

    def _check_glass_controller(self, path: Path, reports: list[Report], cwd: Path) -> None:
        name = path.name
        if name.endswith((".test.ts", ".d.ts")):
            return
        if not GLASS_MOTION_RE.search(self._read(path)):
            return  # not a rAF spring controller — exempt

        test = path.with_name(f"{path.stem}.test.ts")
        if not test.is_file():
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=f"glass controller '{name}' springs rAF motion (stepSpring) but has no {test.name} to verify it",
                    file=path.relative_to(cwd),
                    fix="Add a test that drives the scheduler (createScheduler + tick) and asserts the stepped custom props (§12, B17)",
                )
            )
            return

        if not GLASS_RAF_ASSERT_RE.search(self._read(test)):
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=f"glass controller '{name}' springs rAF motion but {test.name} never steps the scheduler to verify it",
                    file=test.relative_to(cwd),
                    fix="Drive createScheduler()'s frames (tick) and assert the animated --lq-lens-* custom props (§12, B17)",
                )
            )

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
