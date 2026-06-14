"""hook_import_path.py — hooks cross package boundaries via the barrel only.

A React hook is a named import whose identifier matches ``use[A-Z]…`` (the
Rules-of-Hooks naming contract). When a hook is imported from *another*
``@liquidify/<pkg>`` it must come through that package's public entry barrel —
either the bare package specifier (``@liquidify/glass``) or a declared public
subpath. It must never be reached through a deep ``/src/`` specifier
(``@liquidify/glass/src/useGlass``): that bypasses the curated ``exports``
surface (ADR-0013 npm distribution) and couples a consumer to the producer's
internal file layout, defeating tree-shaking and the package boundary.

Scope is deliberately narrow:
  * Only ``@liquidify/<pkg>/…`` specifiers that contain a ``/src/`` segment are
    treated as internal-reach. The bare barrel (``@liquidify/glass``) and
    declared public subpaths (``@liquidify/react/story-kit`` — no ``/src/``)
    are allowed; ``package_export_map`` owns the subpath contract.
  * Only *hook* named imports are policed here — a deep ``/src/`` reach for a
    non-hook export is ``package_boundaries`` / export-map territory, not this
    checker's concern.
  * Relative specifiers (``./useGlass``) are same-package and never flagged.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

# Both the direct-in-`src/` form and the nested form: a consumer can be a
# top-level barrel (`react/src/index.ts`) as well as a deep component file
# (`react/src/components/button/button.tsx`). fnmatch's `*`/`**` do not span
# `/` selectively, so the two depths need separate patterns.
FILE_GLOBS = (
    "packages/*/src/*.ts",
    "packages/*/src/*.tsx",
    "packages/*/src/**/*.ts",
    "packages/*/src/**/*.tsx",
    "apps/*/src/*.ts",
    "apps/*/src/*.tsx",
    "apps/*/src/**/*.ts",
    "apps/*/src/**/*.tsx",
)

# A deep reach into another @liquidify package's internals: the specifier
# names an @liquidify package and contains a `/src/` segment. The bare barrel
# (`@liquidify/glass`) and declared public subpaths (`@liquidify/react/story-kit`)
# carry no `/src/`, so they are not matched.
DEEP_SRC_IMPORT_RE = re.compile(
    r"""from\s+['"](@liquidify/[^'"]*/src/[^'"]*)['"]"""
)

# A named-imports clause: `import { a, type B, useGlass } from "…"`.
NAMED_CLAUSE_RE = re.compile(r"import\s*(?:type\s+)?\{([^}]*)\}\s*from")

# A React hook identifier — `use` followed by an uppercase letter.
HOOK_NAME_RE = re.compile(r"^use[A-Z]")


def _hook_names(clause: str) -> list[str]:
    """Extract hook identifiers from a `{ … }` named-imports clause.

    Strips a leading per-specifier `type ` qualifier and any `as` alias, then
    keeps only identifiers matching the Rules-of-Hooks `use[A-Z]…` shape. A
    `type`-only import binds no runtime value (and so cannot violate the Rules
    of Hooks), but the *local* name is what matters; we match on the imported
    identifier, which is what couples the consumer to the deep module.
    """
    names: list[str] = []
    for raw in clause.split(","):
        spec = raw.strip()
        if not spec:
            continue
        # Drop a per-specifier `type ` qualifier.
        if spec.startswith("type "):
            spec = spec[len("type ") :].strip()
        # `imported as local` → the imported identifier is the deep coupling.
        imported = spec.split(" as ", 1)[0].strip()
        if HOOK_NAME_RE.match(imported):
            names.append(imported)
    return names


class HookImportPath(Checker):
    name = "hook_import_path"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for fpath in files:
            try:
                content = fpath.read_text(errors="replace")
            except OSError:
                continue
            reports.extend(self._scan(fpath, content))
        return reports

    def _scan(self, fpath: Path, src: str) -> list[Report]:
        reports: list[Report] = []
        for lineno, line in enumerate(src.splitlines(), start=1):
            deep = DEEP_SRC_IMPORT_RE.search(line)
            if not deep:
                continue
            clause = NAMED_CLAUSE_RE.search(line)
            if not clause:
                continue
            specifier = deep.group(1)
            # Public package name = the first two segments (`@liquidify/<pkg>`).
            pkg = "/".join(specifier.split("/", 2)[:2])
            for hook in _hook_names(clause.group(1)):
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f'Hook "{hook}" imported via the deep path '
                            f'"{specifier}" — cross-package hooks must come '
                            f"through the {pkg} public barrel, not a /src/ "
                            f"specifier that bypasses the exports surface "
                            f"(ADR-0013)"
                        ),
                        file=fpath,
                        line=lineno,
                        fix=f'Import {{ {hook} }} from "{pkg}"',
                    )
                )
        return reports
