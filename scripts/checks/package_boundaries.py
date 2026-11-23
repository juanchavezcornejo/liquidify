"""package_boundaries.py — enforce allowed cross-package imports (LQ-322).

The import graph is strictly layered:
  react → glass → motion → tokens  (never upward)

glass also imports motion directly (liquid-lens.ts, warp-controller.ts,
useLiquidLens.ts, index.ts) — a real dependency edge (§6.11 / §12 gate
table). Violation: ``@liquidify/tokens`` importing from ``@liquidify/react``,
or ``@liquidify/motion`` importing from ``@liquidify/glass``/``@liquidify/react``.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

IMPORT_RE = re.compile(
    r"""from\s+['"](@liquidify/(react|glass|motion|tokens|mcp)[^'"]*)['"]""",
    re.IGNORECASE,
)

PACKAGE_RANK = {
    '@liquidify/tokens': 0,
    '@liquidify/motion': 1,
    '@liquidify/glass': 2,
    '@liquidify/react': 3,
    '@liquidify/mcp': 4,
}

FILE_GLOBS = (
    'packages/*/src/**/*.ts',
    'packages/*/src/**/*.tsx',
)


def _own_package(filepath: str) -> str | None:
    """Infer which package a file belongs to."""
    if '/@liquidify/react/' in filepath or filepath.startswith('packages/@liquidify/react/'):
        return '@liquidify/react'
    if '/@liquidify/glass/' in filepath or filepath.startswith('packages/@liquidify/glass/'):
        return '@liquidify/glass'
    if '/@liquidify/motion/' in filepath or filepath.startswith('packages/@liquidify/motion/'):
        return '@liquidify/motion'
    if '/@liquidify/tokens/' in filepath or filepath.startswith('packages/@liquidify/tokens/'):
        return '@liquidify/tokens'
    if "/@liquidify/mcp/" in filepath or filepath.startswith("packages/@liquidify/mcp/"):
        return "@liquidify/mcp"
    return None


class PackageBoundaries(Checker):
    name = 'package_boundaries'
    file_globs = FILE_GLOBS
    stage = 'pre-commit'

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []

        for fpath in files:
            fstr = str(fpath)
            own = _own_package(fstr)
            if not own:
                continue

            own_rank = PACKAGE_RANK[own]

            try:
                content = fpath.read_text(errors='replace')
            except OSError:
                continue

            for lineno, line in enumerate(content.splitlines(), start=1):
                for m in IMPORT_RE.finditer(line):
                    imported_path = m.group(1)  # full import e.g. '@liquidify/react/components'
                    pkg_name = f'@liquidify/{m.group(2)}'  # package only e.g. '@liquidify/react'
                    imported_rank = PACKAGE_RANK.get(pkg_name)
                    if imported_rank is not None and (imported_rank > own_rank or (own == "@liquidify/mcp" and not imported_path.endswith("/metadata.json"))):
                        reports.append(Report(
                            checker=self.name,
                            severity='error',
                            message=f'Illegal upward import: {own} → {imported_path} (graph: react → glass → tokens)',
                            file=fpath,
                            line=lineno,
                            fix=f'Move the shared logic to {pkg_name} or extract to a lower layer',
                        ))

        return reports
