"""LQ-410 · checker: viewport_matrix.py

§12.5 test-matrix gate (pre-commit). Each component must declare an explicit
platform × viewport test matrix in its `spec.md` so visual coverage is
stated, not assumed. The matrix is a markdown table inside the `## Platforms`
section: the header row lists the canonical viewport labels and there is one
row per required platform with every viewport cell filled.

A component whose spec omits the table, a platform row, or a viewport cell is
rejected with the gap named. A complete matrix passes. When no components
exist yet the checker is a no-op (it scans the component root directly).
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

COMPONENT_ROOTS = [
    "packages/@liquidify/react/src/components",
]

# Canonical viewport labels (§12 / ADR-0003 — reuse Tailwind names as test
# matrix labels). Every component declares coverage across all five.
CANONICAL_VIEWPORTS = ["sm", "md", "lg", "xl", "2xl"]

# §05 platform precedence: macOS is the base, iOS/iPadOS override. Each must
# carry an explicit row so no platform's visual coverage is left implicit.
REQUIRED_PLATFORMS = ["macos", "ios", "ipados"]

H2_RE = re.compile(r"^##\s+(.+?)\s*$")
EMPTY_CELL = {"", "-", "—", "n/a", "tbd"}


def _platforms_section(content: str) -> list[str] | None:
    """Return the lines under the `## Platforms` H2, or None if absent."""
    lines = content.split("\n")
    out: list[str] | None = None
    for line in lines:
        m = H2_RE.match(line)
        if m:
            if m.group(1).strip().lower() == "platforms":
                out = []
                continue
            if out is not None:
                break  # next H2 ends the section
        elif out is not None:
            out.append(line)
    return out


def _table_rows(lines: list[str]) -> list[list[str]]:
    """Parse markdown table rows (lines starting with `|`) into cell lists.

    Separator rows (e.g. `|---|---|`) are dropped.
    """
    rows: list[list[str]] = []
    for line in lines:
        stripped = line.strip()
        if not stripped.startswith("|"):
            continue
        cells = [c.strip() for c in stripped.strip("|").split("|")]
        if all(set(c) <= set("-: ") and c for c in cells):
            continue  # separator row
        rows.append(cells)
    return rows


def _norm(cell: str) -> str:
    return cell.strip().lower()


class ViewportMatrix(Checker):
    name = "viewport_matrix"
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

        return reports

    def _check_component(self, comp_dir: Path, reports: list[Report], cwd: Path) -> None:
        spec = comp_dir / "spec.md"
        if not spec.is_file():
            return  # component_files.py owns the missing-spec failure
        rel = spec.relative_to(cwd)
        name = comp_dir.name

        section = _platforms_section(spec.read_text(errors="replace"))
        if not section:
            reports.append(self._gap(rel, name, "has no '## Platforms' section to hold the test matrix"))
            return

        rows = _table_rows(section)
        if not rows:
            reports.append(
                self._gap(rel, name, "declares no platform × viewport test matrix table (§12.5)")
            )
            return

        header = [_norm(c) for c in rows[0]]
        missing_viewports = [v for v in CANONICAL_VIEWPORTS if v not in header]
        if missing_viewports:
            reports.append(
                self._gap(rel, name, f"matrix header is missing viewport column(s): {', '.join(missing_viewports)}")
            )

        col_index = {v: header.index(v) for v in CANONICAL_VIEWPORTS if v in header}
        body = {_norm(r[0]): r for r in rows[1:] if r}

        for platform in REQUIRED_PLATFORMS:
            row = body.get(platform)
            if row is None:
                reports.append(self._gap(rel, name, f"matrix is missing a row for platform '{platform}'"))
                continue
            for vp, idx in col_index.items():
                cell = row[idx] if idx < len(row) else ""
                if _norm(cell) in EMPTY_CELL:
                    reports.append(
                        self._gap(rel, name, f"matrix cell {platform} × {vp} is empty — declare its coverage")
                    )

    def _gap(self, rel: Path, name: str, detail: str) -> Report:
        return Report(
            checker=self.name,
            severity="error",
            message=f"Component '{name}' {detail}",
            file=rel,
            fix="Add a platform × viewport table under '## Platforms' "
            f"covering {', '.join(REQUIRED_PLATFORMS)} across {', '.join(CANONICAL_VIEWPORTS)} (§12.5)",
        )
