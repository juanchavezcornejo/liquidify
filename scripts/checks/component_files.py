from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

REQUIRED_FILES = [
    "spec.md",
    "{name}.tsx",
    "{name}.test.tsx",
    "{name}.stories.tsx",
    "{name}.e2e.spec.ts",
]

# Bookkeeping files produced by tooling (e.g. spec_lock.py · LQ-223) that
# live next to the 5 required files. Never required, never flagged extra.
ALLOWED_SIBLINGS = {"spec.lock"}

# Variant Playwright specs that grade the component against additional
# surfaces (e.g. LQ-424 Refraction Lab). They follow the canonical
# `{name}.<variant>.e2e.spec.ts` naming and are co-located with the
# required `{name}.e2e.spec.ts` so a component's full visual contract
# is locally addressable.
ALLOWED_E2E_VARIANT_SUFFIX = ".e2e.spec.ts"

# Files that, on their own, mark a component as draft. The 9-step pipeline
# lands the spec (steps 01–03) before the scaffold (step 04), so a working
# tree carrying only the spec must not block the spec commit. The full
# 5-file rule re-applies the moment any non-draft file appears.
DRAFT_ONLY_FILES = {"spec.md"}

COMPONENT_ROOTS = [
    "packages/@liquidify/react/src/components",
]


class ComponentFiles(Checker):
    name = "component_files"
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
                elif entry.is_file():
                    rel = entry.relative_to(cwd)
                    reports.append(Report(
                        checker=self.name,
                        message=f"Unexpected file in component root: {rel}",
                        file=rel,
                        severity="error",
                    ))

        return reports

    def _check_component(self, comp_dir: Path, reports: list[Report], cwd: Path):
        name = comp_dir.name
        expected = {
            f.format(name=name) if "{" in f else f
            for f in REQUIRED_FILES
        }

        actual = {f.name for f in comp_dir.iterdir() if f.is_file()}

        # Strip allowed-sibling bookkeeping (spec.lock etc.) and variant
        # Playwright specs (`{name}.<variant>.e2e.spec.ts`) before the
        # missing/extra accounting so they neither inflate "extras" nor
        # influence the draft-state predicate.
        variant_e2e = {
            f
            for f in actual
            if f.endswith(ALLOWED_E2E_VARIANT_SUFFIX)
            and f.startswith(f"{name}.")
            and f != f"{name}{ALLOWED_E2E_VARIANT_SUFFIX}"
        }
        actual_core = actual - ALLOWED_SIBLINGS - variant_e2e

        # Draft cadence: spec authored, scaffold not yet run. Let the spec
        # commit land without forcing the implementer to merge scopes.
        # Empty dir (no spec.md either) still errors via the missing path.
        if actual_core == DRAFT_ONLY_FILES:
            return

        missing = expected - actual_core
        extra = actual_core - expected

        if missing:
            reports.append(Report(
                checker=self.name,
                message=f"Component '{name}' is missing files: {', '.join(sorted(missing))}",
                file=comp_dir.relative_to(cwd),
                severity="error",
            ))

        if extra:
            reports.append(Report(
                checker=self.name,
                message=f"Component '{name}' has extra files: {', '.join(sorted(extra))}",
                file=comp_dir.relative_to(cwd),
                severity="error",
            ))
