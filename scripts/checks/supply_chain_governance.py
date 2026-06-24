"""LQ-70B · B13 · checker: supply_chain_governance.py

Keep the supply-chain governance surface present (the L123/L124 class).

A CVE in any dependency was invisible: no Dependabot/Renovate, no audit scan, no
``pnpm.overrides`` patch hatch. B13 adds all three; this gate stops them being
silently deleted again. It asserts the *config* exists and is coherent — the
live audit runs as its own CI job (advisory; see ci.yml) and the update PRs come
from Dependabot.

Invariants (pre-push, whole-repo):

  * ``.github/dependabot.yml`` exists and declares the ``npm`` **and**
    ``github-actions`` ecosystems (the lockfile + the workflow actions).
  * the root ``package.json`` carries a ``pnpm.overrides`` object — the escape
    hatch to pin/patch a vulnerable transitive (L124), present even when empty.

Cheap to satisfy, so an error severity: removing the governance config should be
a loud, deliberate act.
"""

import json
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

DEPENDABOT = ".github/dependabot.yml"
REQUIRED_ECOSYSTEMS = ("npm", "github-actions")


class SupplyChainGovernance(Checker):
    name = "supply_chain_governance"
    stage = "pre-push"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()

        # Only assert against a real repo root (skip partial test trees that
        # carry neither a root manifest nor a .github dir).
        manifest = cwd / "package.json"
        if not manifest.is_file():
            return reports

        reports.extend(self._check_dependabot(cwd))
        reports.extend(self._check_overrides(cwd, manifest))
        return reports

    def _check_dependabot(self, cwd: Path) -> list[Report]:
        path = cwd / DEPENDABOT
        if not path.is_file():
            return [Report(
                checker=self.name, severity="error",
                message=f"{DEPENDABOT} is missing — no automated dependency-update PRs (L123).",
                file=Path(DEPENDABOT),
                fix="Add .github/dependabot.yml with npm + github-actions ecosystems",
            )]
        try:
            text = path.read_text(encoding="utf-8")
        except OSError:  # pragma: no cover
            return []
        out: list[Report] = []
        for eco in REQUIRED_ECOSYSTEMS:
            if f'package-ecosystem: "{eco}"' not in text and f"package-ecosystem: {eco}" not in text:
                out.append(Report(
                    checker=self.name, severity="error",
                    message=f"{DEPENDABOT} does not declare the '{eco}' ecosystem — that update surface is ungoverned (L123).",
                    file=Path(DEPENDABOT),
                    fix=f'Add an updates entry with `package-ecosystem: "{eco}"`',
                ))
        return out

    def _check_overrides(self, cwd: Path, manifest: Path) -> list[Report]:
        try:
            data = json.loads(manifest.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as e:  # pragma: no cover
            return [Report(checker=self.name, severity="error",
                           message=f"could not parse root package.json: {e}", file=Path("package.json"))]
        overrides = data.get("pnpm", {}).get("overrides")
        if not isinstance(overrides, dict):
            return [Report(
                checker=self.name, severity="error",
                message="root package.json has no `pnpm.overrides` object — no escape hatch to pin/patch a vulnerable transitive (L124).",
                file=Path("package.json"),
                fix='Add `"pnpm": { "overrides": {} }` (present even when empty)',
            )]
        return []
