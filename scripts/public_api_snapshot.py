#!/usr/bin/env python3
"""LQ-audit Phase 4 · §12/§14 · public API snapshot regenerator.

Usage:
    python3 scripts/public_api_snapshot.py write [package-name ...]
    python3 scripts/public_api_snapshot.py check [package-name ...]

`write` extracts the current public API report (from each package's built
`.d.ts`, per `scripts/checks/_public_api_extract.ts`) and OVERWRITES the
committed `api-snapshot.json` next to that package's `package.json` — this is
the "explicit snapshot acceptance" step a human runs deliberately after an
intended public-API change, then commits alongside the code. With no
package-name argument, regenerates every publishable package.

`check` (also what the `public_api_snapshot` pre-push checker runs) reports
drift without writing anything; exits 1 on any mismatch or missing snapshot.

Each package must already be built (`dist/*.d.ts` present) — this script
does not build for you.

Exit codes:
    0  written / no drift
    1  extraction failed, or (check mode) drift found
    2  usage error
"""

import sys
from pathlib import Path

# Run as a file (`python3 scripts/public_api_snapshot.py`) puts scripts/ —
# not the repo root — on sys.path[0], so the `scripts.*` package imports
# below fail with ModuleNotFoundError. Mirrors the same fix in
# scripts/check.py.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from scripts.checks._pack import publishable_packages
from scripts.checks._public_api import (
    ExtractError,
    build_report,
    diff_summary,
    load_manifest,
    load_snapshot,
    snapshot_path,
    write_snapshot,
)
from scripts.lib.git import repo_root


def _select_packages(root: Path, names: list[str]) -> list[Path]:
    all_dirs = publishable_packages(root)
    if not names:
        return all_dirs
    by_name = {load_manifest(d).get("name"): d for d in all_dirs}
    selected: list[Path] = []
    for n in names:
        # Accept either the scoped package name or the bare directory name.
        match = by_name.get(n) or by_name.get(f"@liquidify/{n}")
        if match is None:
            print(f"public_api_snapshot: no publishable package matches '{n}'", file=sys.stderr)
            return []
        selected.append(match)
    return selected


def main() -> int:
    if len(sys.argv) < 2 or sys.argv[1] not in ("write", "check"):
        print(__doc__, file=sys.stderr)
        return 2

    mode = sys.argv[1]
    names = sys.argv[2:]
    root = repo_root()

    pkg_dirs = _select_packages(root, names)
    if not pkg_dirs:
        return 2 if names else 0

    failed = False
    for pkg_dir in pkg_dirs:
        manifest = load_manifest(pkg_dir)
        pkg_name = manifest.get("name", pkg_dir.name)

        try:
            current = build_report(root, pkg_dir, manifest)
        except ExtractError as e:
            print(f"✗ {pkg_name}: {e}", file=sys.stderr)
            failed = True
            continue

        if mode == "write":
            write_snapshot(pkg_dir, current)
            print(f"wrote {snapshot_path(pkg_dir).relative_to(root)} for {pkg_name}")
            continue

        committed = load_snapshot(pkg_dir)
        rel = snapshot_path(pkg_dir).relative_to(root)
        if committed is None:
            print(f"✗ {pkg_name}: no committed {rel}", file=sys.stderr)
            failed = True
        elif committed != current:
            print(f"✗ {pkg_name}: {rel} is stale:", file=sys.stderr)
            print(diff_summary(committed, current), file=sys.stderr)
            failed = True
        else:
            print(f"✓ {pkg_name}: {rel} matches")

    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
