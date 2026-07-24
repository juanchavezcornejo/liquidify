"""consumer_fixture_matrix.py — docs/audit-2026-07-unified.md §12/§14.

§15.9 acceptance criterion: "Packed package passes Vite and Next/RSC
fixtures." §12 gate table: "Packed package works in clean Vite and Next/RSC
fixtures (npm + pnpm)."

Builds `fixtures/consumer/{vite,next}-template` against the REAL `pnpm pack`
tarballs of every publishable `@liquidify/*` package (never the workspace
source — `_consumer_fixture.build_all` installs `file:` deps pointing at the
tarballs, exactly what a `pnpm add @liquidify/react` consumer resolves),
under both npm and pnpm, for both a plain Vite SPA and a Next.js App Router
(RSC) app. Each fixture renders a `Button` (control) and an `Alert`
(overlay) via their per-component subpath entries plus the aggregate
`@liquidify/react/styles.css`.

Per flavor this asserts:
  1. the fixture **builds** (`vite build` / `next build`) end to end;
  2. the built CSS actually carries the `.lq-button` / `.lq-alert` selectors
     the rendered components apply (proves the stylesheet import — not just
     the JS import — survived packing + a real bundler pass);
  3. the built output (JS bundle for Vite, prerendered HTML for the Next
     static export) actually references those classes — proves the
     components rendered, not merely that the build didn't crash.

Stage: pre-push — real `npm install`/`pnpm install` + bundler builds across
four flavors. Slow (minutes); too slow for pre-commit.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._consumer_fixture import build_all
from scripts.lib.report import CheckReport

REQUIRED_CSS_SELECTORS = (".lq-button", ".lq-alert")
REQUIRED_MARKUP_CLASSES = ("lq-button", "lq-alert")


class ConsumerFixtureMatrix(Checker):
    name = "consumer_fixture_matrix"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        builds = build_all(cwd)

        for (framework, pm), build in sorted(builds.items()):
            label = f"{framework}/{pm}"

            if not build.ok:
                report.add(
                    self.name,
                    f"{label}: consumer fixture failed:\n{build.error}",
                    severity="error",
                )
                continue

            missing_css = [sel for sel in REQUIRED_CSS_SELECTORS if sel not in build.css_text]
            if missing_css:
                report.add(
                    self.name,
                    f"{label}: built CSS output is missing selector(s) "
                    f"{missing_css} — the packed stylesheet did not survive the "
                    "bundler build, or Button/Alert styles regressed.",
                    severity="error",
                )

            # Vite is a client-rendered SPA — evidence of rendering lives in
            # the JS bundle (the static className strings the components
            # set). The Next fixture is a static export — evidence lives in
            # the prerendered HTML itself.
            rendered_text = build.html_text if framework == "next" else build.js_text
            source_desc = "prerendered HTML" if framework == "next" else "built JS bundle"
            missing_markup = [cls for cls in REQUIRED_MARKUP_CLASSES if cls not in rendered_text]
            if missing_markup:
                report.add(
                    self.name,
                    f"{label}: {source_desc} has no evidence of class(es) "
                    f"{missing_markup} — Button/Alert did not actually render "
                    "in the fixture.",
                    severity="error",
                )

        return report
