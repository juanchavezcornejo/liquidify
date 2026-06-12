"""LQ-520 · checker: package_export_map.py (ADR-0015, D5)

Pure npm distribution (§24.12): every publishable workspace package must
declare a proper distribution shape so consumers get strict tree-shaking
and clean subpath resolution. Each ``packages/*/package.json`` must carry:

  * an ``exports`` **map** (object, not a bare string) — the subpath /
    conditions contract;
  * a ``sideEffects`` field — ``false`` for pure modules, or an array
    listing the side-effectful files (e.g. ``["*.css"]``) so bundlers can
    drop everything else.

Stage: pre-push (distribution shape is a whole-package property, checked
before publish, not per staged hunk).

Scope: ``packages/*/package.json`` only — the root manifest is private and
not published.
"""

import json
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport


def _is_package_manifest(posix: str) -> bool:
    # A package manifest under packages/* (not the private root package.json,
    # whose path carries no "packages/" segment).
    return "packages/" in posix and posix.endswith("/package.json")


class PackageExportMap(Checker):
    name = "package_export_map"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            posix = path.as_posix()
            if not _is_package_manifest(posix):
                continue
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
            except (OSError, UnicodeDecodeError, json.JSONDecodeError) as e:
                report.add(self.name, f"could not parse {posix}: {e}", file=posix, severity="error")
                continue

            exports = data.get("exports")
            if not isinstance(exports, dict):
                report.add(
                    self.name,
                    'package.json is missing an `exports` map (object) — pure npm '
                    "distribution needs an explicit subpath/conditions contract "
                    "(D5, ADR-0015).",
                    file=posix,
                    severity="error",
                )

            if "sideEffects" not in data:
                report.add(
                    self.name,
                    "package.json is missing `sideEffects` — set `false` for pure "
                    'modules or list the side-effectful files (e.g. ["*.css"]) so '
                    "bundlers can tree-shake (D5, ADR-0015).",
                    file=posix,
                    severity="error",
                )

        return report
