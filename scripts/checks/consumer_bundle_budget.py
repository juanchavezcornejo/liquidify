"""consumer_bundle_budget.py — docs/audit-2026-07-unified.md §12/§14.

§15.11 acceptance criterion: "Component-level JS/CSS budgets measured from
real consumer builds." §12 gate table: "Real minified/gzipped per-entry
budgets from packed consumer builds."

Distinct from the pre-push `bundle_budget` checker, which is a fast
*source*-gzip proxy scoped to changed component files. This one measures the
real thing: one Vite build per `@liquidify/react` subpath entry
(`scripts.checks._consumer_fixture.build_entry_probes`), against the REAL
packed tarball (never workspace source), with `react`/`react-dom` split into
a separate vendor chunk so the measured bytes are the entry's own minified +
gzipped cost — not React's.

Budgets below are real numbers observed from a packed build, rounded up with
headroom (~25%), not guesses — tighten them as the catalog grows and CI
starts trending the numbers over time.

Stage: pre-push — reuses `consumer_fixture_matrix`'s already-installed
`node_modules` (via `_consumer_fixture.build_all`'s memoization) but still
runs two more real Vite builds; too slow for pre-commit.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._consumer_fixture import PROBE_COMPONENTS, build_entry_probes
from scripts.lib.report import CheckReport

# Gzipped bytes, real minified consumer-build output, vendor (react/react-dom)
# excluded. Keyed by the same component key as PROBE_COMPONENTS.
# 2026-11-22 measured from packed Vite consumers: button 5369 B, alert 9832 B
# gzipped after the expanded native activation and modal ownership contracts.
# Retain ~25% headroom, rounded up to the next quarter KiB (LQ-756).
BUDGETS: dict[str, int] = {
    "button": int(6.75 * 1024),
    "alert": int(12.25 * 1024),
    # 2026-11-26: packed Vite 6 consumer, subpath + aggregate CSS, React vendor
    # separated. 12,020 B JS gzip × 1.25, rounded up to 256 B.
    "code-block": 15_104,
}

# CodeBlock imports the documented aggregate stylesheet; this is its shared
# stylesheet cost, not an assertion that every selector belongs to CodeBlock.
CSS_BUDGETS: dict[str, int] = {
    # Same consumer: 27,497 B aggregate CSS gzip × 1.25, rounded up to 256 B.
    "code-block": 34_560,
}


class ConsumerBundleBudget(Checker):
    name = "consumer_bundle_budget"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        probes = build_entry_probes(cwd)

        for component in PROBE_COMPONENTS:
            probe = probes.get(component)
            if probe is None:
                report.add(
                    self.name,
                    f"'{component}' entry: no probe result produced.",
                    severity="error",
                )
                continue
            if not probe.ok:
                report.add(
                    self.name,
                    f"'{component}' entry: real bundle probe failed:\n{probe.error}",
                    severity="error",
                )
                continue

            budget = BUDGETS.get(component)
            if budget is None:
                report.add(
                    self.name,
                    f"'{component}' entry has no budget in "
                    "scripts/checks/consumer_bundle_budget.py:BUDGETS — add one "
                    f"(measured: {probe.gzip_bytes} B gzipped).",
                    severity="error",
                )
                continue

            if probe.gzip_bytes > budget:
                report.add(
                    self.name,
                    f"'{component}' entry is {probe.gzip_bytes} B minified+gzipped "
                    f"from a real packed consumer build, over its {budget} B budget. "
                    "Trim it or raise the budget in "
                    "scripts/checks/consumer_bundle_budget.py.",
                    severity="error",
                )
            else:
                report.add(
                    self.name,
                    f"'{component}' entry: {probe.gzip_bytes} B / {budget} B budget "
                    "(real minified+gzipped, vendor excluded).",
                    severity="info",
                )

            if probe.includes_shiki:
                report.add(self.name, f"'{component}' UI entry unexpectedly bundles optional Shiki.")

            css_budget = CSS_BUDGETS.get(component)
            if css_budget is not None:
                if probe.css_gzip_bytes is None:
                    report.add(self.name, f"'{component}' aggregate stylesheet measurement is missing.")
                elif probe.css_gzip_bytes > css_budget:
                    report.add(self.name, f"'{component}' aggregate stylesheet is {probe.css_gzip_bytes} B gzipped, over its {css_budget} B budget.")
                else:
                    report.add(self.name, f"'{component}' shared aggregate stylesheet: {probe.css_gzip_bytes} B / {css_budget} B budget.", severity="info")

        return report
