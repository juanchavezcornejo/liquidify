"""no_raw_css_units_in_build.py — LQ-324.

Companion to ``no_raw_css_units.py`` that scans the *emitted* token
build output (``packages/@liquidify/tokens/build/web/**/*.css``) for
raw ``px`` and ``em`` values. The build CSS is the public contract
that components consume via ``var(--lq-*)`` references; anything not
``rem`` or unitless in that output is a regression of ADR-0003 and
will surface to downstream packages.

This checker runs against the build output directly rather than only
when CSS files are staged, so a clean tree still catches regressions
introduced by changes to ``packages/@liquidify/tokens/src/raw/**`` or
to the Style Dictionary config.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks.no_raw_css_units import RAW_EM_RE, RAW_PT_RE, RAW_PX_RE
from scripts.lib.report import Report

BUILD_GLOB_ROOT = Path("packages/@liquidify/tokens/build/web")


class NoRawCssUnitsInBuild(Checker):
    name = "no_raw_css_units_in_build"
    stage = "pre-commit"
    default_severity = "error"
    # No file_globs; runs full-tree against build output regardless of staging.
    file_globs: tuple[str, ...] = ()

    def run(self, _files: list[Path]) -> list[Report]:
        reports: list[Report] = []

        if not BUILD_GLOB_ROOT.exists():
            # P0.B3 (A's corroborating half): a missing build has NOT been
            # verified ADR-0003-clean — that is exactly the "partially
            # failed build stays green" shape the audit calls out. Fail
            # hard rather than warn; check.py's `_ensure_tokens_build`
            # auto-builds before dispatch on a fresh clone, so a real CI/
            # local run always has this directory by the time this checker
            # executes.
            reports.append(Report(
                checker=self.name,
                severity="error",
                message=(
                    f"{BUILD_GLOB_ROOT} not present — run "
                    "`pnpm --filter @liquidify/tokens build` before "
                    "asserting build-output compliance."
                ),
            ))
            return reports

        for css in BUILD_GLOB_ROOT.rglob("*.css"):
            try:
                content = css.read_text(errors="replace")
            except OSError:
                continue
            for lineno, line in enumerate(content.splitlines(), start=1):
                for m in RAW_PX_RE.finditer(line):
                    reports.append(Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"Raw px value \"{m.group(0)}\" in emitted "
                            f"token CSS — output must be rem-only "
                            f"(ADR-0003)."
                        ),
                        file=css,
                        line=lineno,
                        fix=(
                            "Re-source the offending token in "
                            "packages/@liquidify/tokens/src/raw/**/*.json "
                            "as rem or pt, then rebuild."
                        ),
                    ))
                for m in RAW_EM_RE.finditer(line):
                    reports.append(Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"Raw em value \"{m.group(0)}\" in emitted "
                            f"token CSS — em is banned (ADR-0003)."
                        ),
                        file=css,
                        line=lineno,
                        fix=(
                            "Convert the source value to rem at build "
                            "time; em inheritance is banned by ADR-0003."
                        ),
                    ))
                # LQ-324 follow-up — pt is the *source* unit, never an
                # output unit. Catches pt/rem transform regressions where
                # a source value (e.g. typography composite) survives
                # untransformed into emitted CSS.
                for m in RAW_PT_RE.finditer(line):
                    reports.append(Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"Raw pt value \"{m.group(0)}\" in emitted "
                            f"token CSS — pt is source-only (ADR-0003)."
                        ),
                        file=css,
                        line=lineno,
                        fix=(
                            "Pt→rem transform did not fire for this "
                            "token; check "
                            "packages/@liquidify/tokens/src/transforms/"
                            "pt-to-rem.ts and the SD transform group "
                            "filter."
                        ),
                    ))

        return reports
