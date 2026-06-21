"""LQ-527 · checker: bundle_budget.py (§20)

Per-component bundle budget. A component whose shippable source outgrows its
gzipped budget should not merge. ``size-limit`` is not a dependency, so this
gates a deterministic proxy: the gzipped byte size of the component's shippable
source (the entry + co-located implementation modules, excluding test / story /
spec files). Source is an upper bound on the tree-shaken, minified bundle, so a
green proxy implies a green real bundle; tighten a component's budget below as
the catalog grows and the proxy gets measured against a real size-limit run.

Scope (pre-push): component source files in the change set. Mirrors the Checker
base + ``scripts/test_bundle_budget.py``.
"""

import gzip
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._component_ast import component_of
from scripts.lib.report import CheckReport

# Gzipped-source ceiling per component. Generous default (source is larger than
# the minified bundle); add a per-component override here when one is justified.
DEFAULT_BUDGET_GZ = 12 * 1024
# Per-component overrides (justified above the generous default):
#   picker — the heaviest control by design: four trigger styles (menu / inline
#   / palette / navigationLink) plus the bloom popup listbox in one entry. ~40%
#   larger than the next control (segmented); a 14 KiB ceiling keeps a real cap
#   while reflecting that breadth.
BUDGETS: dict[str, int] = {"picker": 14 * 1024}

_EXCLUDE_SUFFIXES = (".test.ts", ".test.tsx", ".stories.tsx", ".e2e.spec.ts", ".spec.ts", ".spec.tsx")
_SHIP_SUFFIXES = (".ts", ".tsx")


def _is_shippable(name: str) -> bool:
    return name.endswith(_SHIP_SUFFIXES) and not name.endswith(_EXCLUDE_SUFFIXES)


def _component_gz_bytes(comp_dir: Path) -> int:
    total = 0
    for fp in sorted(comp_dir.glob("*")):
        if fp.is_file() and _is_shippable(fp.name):
            try:
                total += len(gzip.compress(fp.read_bytes()))
            except OSError:
                continue
    return total


class BundleBudget(Checker):
    name = "bundle_budget"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        seen: set[str] = set()

        for path in self._changed_files:
            c = component_of(path)
            if not c:
                continue
            name, comp_dir = c[0], path.parent
            key = comp_dir.as_posix()
            if key in seen or not comp_dir.is_dir():
                continue
            seen.add(key)

            total = _component_gz_bytes(comp_dir)
            budget = BUDGETS.get(name, DEFAULT_BUDGET_GZ)
            if total > budget:
                report.add(
                    self.name,
                    f'component "{name}" shippable source is {total} B gzipped, over its '
                    f"{budget} B budget. Trim it, split it, or raise the budget in "
                    "scripts/checks/bundle_budget.py.",
                    file=(comp_dir / f"{name}.tsx").as_posix(),
                    severity="error",
                )

        return report
