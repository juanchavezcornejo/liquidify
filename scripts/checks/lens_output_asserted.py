"""LQ-70B · B1 · checker: lens_output_asserted.py — the KEYSTONE gate.

Assert rendered OUTPUT, not just ARIA — the conceptual correction the whole
assessment points to (the L90 / L143 class).

The single worst finding (L90): every lens-position-driven control (Toggle,
Slider, SegmentedControl, Picker-segmented) updated its ARIA on a controlled
``value``/``checked`` change but left the glass thumb/fill/pill frozen at its
mount position — a controlled-component contract violation. 100% line coverage
and deep unit suites did not catch it because the tests asserted
``aria-checked``, never the rendered ``--lq-lens-x``. Bucket A fixed the defect
*and* added the missing assertions; this gate makes that assertion class
**mandatory** so it can never silently regress.

Rule: a component whose implementation drives the liquid lens by writing the
``--lq-lens-x`` travel custom property (detected by a ``.moveTo(`` call **and**
a ``--lq-lens-x`` reference in ``<name>.tsx``) must carry a test that reads the
*rendered* lens position back under a controlled re-render — i.e. its
``<name>.test.tsx`` / ``<name>.e2e.spec.ts`` must contain ``getPropertyValue``,
``--lq-lens-x``, and ``rerender`` together. Components that drive no lens travel
are exempt.

This is the deliberately-cheap v1 proxy (string co-occurrence, the
``state_coverage`` precedent), not an AST proof that the assertion is reachable;
an AST upgrade is a follow-up if the proxy is gamed.

Stage: pre-push — output-assertion coverage is a whole-tree property, scanned on
every push rather than keyed to the staged set.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

COMPONENT_ROOT = "packages/@liquidify/react/src/components"

# A component "drives the lens" when its impl both calls `.moveTo(` (the lens
# controller travel API) and references the `--lq-lens-x` custom property CSS
# reads for the thumb/fill/pill position.
LENS_DRIVE_SIGNALS = (".moveTo(", "--lq-lens-x")

# A qualifying output assertion reads the rendered lens position back across a
# controlled re-render: getPropertyValue("--lq-lens-x") after a rerender(...).
LENS_ASSERT_SIGNALS = ("getPropertyValue", "--lq-lens-x", "rerender")


class LensOutputAsserted(Checker):
    name = "lens_output_asserted"
    stage = "pre-push"
    default_severity = "warning"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()
        root = cwd / COMPONENT_ROOT
        if not root.is_dir():
            return reports

        for entry in sorted(root.iterdir()):
            if not entry.is_dir():
                continue
            self._check(entry, reports, cwd)
        return reports

    def _check(self, comp_dir: Path, reports: list[Report], cwd: Path) -> None:
        name = comp_dir.name
        impl = self._read(comp_dir / f"{name}.tsx")
        if not all(sig in impl for sig in LENS_DRIVE_SIGNALS):
            return  # not lens-position-driven — exempt

        test = comp_dir / f"{name}.test.tsx"
        e2e = comp_dir / f"{name}.e2e.spec.ts"
        if not test.is_file() and not e2e.is_file():
            reports.append(Report(
                checker=self.name, severity="warning",
                message=(f"lens-driven component '{name}' has no test file to assert the rendered "
                         f"lens position survives a controlled change (the L90 frozen-lens class)."),
                file=comp_dir.relative_to(cwd),
                fix='Add a test: read getPropertyValue("--lq-lens-x"), rerender with a new value, assert it moved',
            ))
            return

        tests_src = self._read(test) + "\n" + self._read(e2e)
        if not all(sig in tests_src for sig in LENS_ASSERT_SIGNALS):
            target = test if test.is_file() else e2e
            reports.append(Report(
                checker=self.name, severity="warning",
                message=(f"lens-driven component '{name}' updates --lq-lens-x but its tests never assert "
                         f"the RENDERED lens position under a controlled re-render — only ARIA is checked "
                         f"(the L90/L143 frozen-lens blind spot)."),
                file=target.relative_to(cwd),
                fix='Read getPropertyValue("--lq-lens-x") before/after rerender(<C value={other}/>) and assert it changed',
            ))

    @staticmethod
    def _read(path: Path) -> str:
        if not path.is_file():
            return ""
        try:
            return path.read_text(errors="replace")
        except OSError:  # pragma: no cover
            return ""
