"""no_circular_imports.py — detect import cycles (LQ-323).

Builds the module import graph from the scanned files and runs DFS
cycle detection. Reports the full cycle path when a cycle is found.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

IMPORT_FROM_RE = re.compile(
    r"""from\s+['"]([^'"]+)['"]""",
    re.IGNORECASE,
)

DYNAMIC_IMPORT_RE = re.compile(
    r"""import\s*\(\s*['"]([^'"]+)['"]""",
    re.IGNORECASE,
)

FILE_GLOBS = (
    'packages/*/src/**/*.ts',
    'packages/*/src/**/*.tsx',
)


def _resolve_import(import_path: str, from_file: Path) -> Path | None:
    """Resolve a relative or package import to a file path, if possible."""
    if import_path.startswith('.'):
        candidate = (from_file.parent / import_path).resolve()
        for ext in ('.ts', '.tsx', '/index.ts', '/index.tsx'):
            p = Path(str(candidate) + ext)
            if p.exists():
                return p
        return None

    if import_path.startswith('@liquidify/'):
        part = import_path[len('@liquidify/'):]
        candidate = Path(f'packages/@liquidify/{part}/src/index.ts')
        if candidate.exists():
            return candidate
        return None

    return None


def _build_graph(files: list[Path]) -> dict[Path, set[Path]]:
    """Build adjacency list: file → set of files it imports."""
    # Pre-seed all nodes so edges to any file in the input list can be added
    # regardless of processing order (avoids false-negative cycle misses).
    graph: dict[Path, set[Path]] = {fpath: set() for fpath in files}
    for fpath in files:
        try:
            content = fpath.read_text(errors='replace')
        except OSError:
            continue

        for lineno, line in enumerate(content.splitlines(), start=1):
            for m in IMPORT_FROM_RE.finditer(line):
                target = _resolve_import(m.group(1), fpath)
                if target and target in graph:
                    graph[fpath].add(target)

            for m in DYNAMIC_IMPORT_RE.finditer(line):
                target = _resolve_import(m.group(1), fpath)
                if target and target in graph:
                    graph[fpath].add(target)

    return graph


def _find_cycles(graph: dict[Path, set[Path]]) -> list[list[Path]]:
    """DFS cycle detection. Returns list of cycle paths."""
    WHITE, GRAY, BLACK = 0, 1, 2
    color: dict[Path, int] = {n: WHITE for n in graph}
    cycles: list[list[Path]] = []

    def dfs(node: Path, stack: list[Path]):
        color[node] = GRAY
        stack.append(node)
        for neighbor in graph.get(node, set()):
            if color.get(neighbor) == GRAY:
                cycle_start = stack.index(neighbor)
                cycles.append(list(stack[cycle_start:]) + [neighbor])
            elif color.get(neighbor) == WHITE:
                dfs(neighbor, stack)
        stack.pop()
        color[node] = BLACK

    for node in graph:
        if color.get(node) == WHITE:
            dfs(node, [])

    return cycles


class NoCircularImports(Checker):
    name = 'no_circular_imports'
    file_globs = FILE_GLOBS
    stage = 'pre-commit'

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []

        if not files:
            return reports

        graph = _build_graph(files)
        cycles = _find_cycles(graph)

        for cycle in cycles:
            path_str = ' → '.join(
                str(p.relative_to(Path.cwd())) if p.is_absolute() else str(p)
                for p in cycle
            )
            reports.append(Report(
                checker=self.name,
                severity='error',
                message=f'Circular import detected: {path_str}',
                file=cycle[0],
            ))

        return reports
