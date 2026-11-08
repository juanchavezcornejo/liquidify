"""LQ-70B · B11 · checker: forced_colors_a11y.py

Require the *rendered* a11y proofs the 74-checker apparatus never verified — the
A17 class (a forced-colors focus-ring regression shipped green because no test
rendered the control under forced-colors).

Every component must carry two output-verifying a11y signals:

  (1) a UNIT-tier axe assertion (``runAxeUnit``) in ``<name>.test.tsx`` — catches
      a missing accessible name / invalid ARIA at jsdom tier, and actually runs
      in CI (the react vitest job).
  (2) for every INTERACTIVE component, a forced-colors focus-ring e2e
      (``expectForcedColorsFocusRing`` / Playwright ``forcedColors``) in
      ``<name>.e2e.spec.ts`` — the rendered proof that the :focus ring survives
      Windows High Contrast (WCAG 2.4.7), where box-shadow rings vanish and
      custom-accent outlines lose their colour. The styles.css ``@media
      (forced-colors: active)`` block that restores a system ``Highlight``
      outline previously shipped verified only at the CSS-source tier.

A NON-INTERACTIVE component (no focusable element, no focus ring) is exempt from
(2) but still owed (1). ``progress-indicator`` (``role="progressbar"``) and
``text`` (a typography primitive — a plain `<span>`/`<p>` with no focusable
element) are the ones today — both are absent from the styles.css forced-colors
focus block by design.

Green at HEAD: B11a added (1) to all 8 components; B11b adds (2) to all 7
interactive ones. The gate then bites the next component that ships without a
rendered a11y proof — the reusable-gate point of Bucket B.

Severity ``error`` (every component complies today). Stage: pre-push.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

COMPONENT_ROOT = "packages/@liquidify/react/src/components"

# Unit test must drive the shared jsdom axe helper.
UNIT_AXE_SIGNAL = "runAxeUnit"

# e2e must drive a forced-colors focus assertion — the shared helper name OR a
# raw Playwright forcedColors emulation both count.
FORCED_COLORS_SIGNALS = ("expectForcedColorsFocusRing", "forcedColors")

# Components with no focusable element / no focus ring are exempt from the
# forced-colors focus proof (still owed the unit-axe proof). Keep this list
# tight — only genuinely non-interactive displays belong here.
NON_INTERACTIVE = frozenset(
    {
        "code",
        "figure",
        "heading",
        "divider",
        "empty-state",
        "form",
        "gauge",
        "group-box",
        "label",
        "labeled-content",
        "panel",
        "progress-indicator",
        "sheet",
        "text",
    }
)


def _contains(path: Path, needles: tuple[str, ...]) -> bool:
    if not path.is_file():
        return False
    text = path.read_text(encoding="utf-8", errors="ignore")
    return any(n in text for n in needles)


class ForcedColorsA11y(Checker):
    name = "forced_colors_a11y"
    stage = "pre-push"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()
        root = cwd / COMPONENT_ROOT
        if not root.is_dir():
            return reports

        for entry in sorted(root.iterdir()):
            if not entry.is_dir():
                continue
            name = entry.name
            if not (entry / f"{name}.tsx").is_file():
                continue

            test = entry / f"{name}.test.tsx"
            if not _contains(test, (UNIT_AXE_SIGNAL,)):
                reports.append(Report(
                    checker=self.name, severity="error",
                    message=(f"component '{name}' has no unit-tier axe assertion "
                             f"({UNIT_AXE_SIGNAL}) in {name}.test.tsx — an a11y regression "
                             "(missing accessible name / invalid ARIA) would ship green."),
                    file=test.relative_to(cwd),
                    fix=f"Add `expect(await runAxeUnit(container)).toEqual([])` to {name}.test.tsx",
                ))

            if name not in NON_INTERACTIVE:
                e2e = entry / f"{name}.e2e.spec.ts"
                if not _contains(e2e, FORCED_COLORS_SIGNALS):
                    reports.append(Report(
                        checker=self.name, severity="error",
                        message=(f"interactive component '{name}' has no forced-colors focus-ring "
                                 f"e2e in {name}.e2e.spec.ts — a high-contrast focus regression (A17) "
                                 "would ship green (WCAG 2.4.7)."),
                        file=e2e.relative_to(cwd),
                        fix=("Add `await expectForcedColorsFocusRing(page, <focus>)` "
                             "(test-utils/forced-colors), or list the component in NON_INTERACTIVE "
                             "if it is genuinely non-focusable."),
                    ))
        return reports
