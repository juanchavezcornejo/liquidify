"""LQ-audit Phase 4 · §12/§14 · checker: public_api_snapshot.py

"A checked public API report (public_api_report/public_api_snapshot —
renames require explicit snapshot acceptance)" (docs/audit-2026-07-unified.md
§12 gate table — the row explicitly notes B+A converge on one idea,
implemented once here).

Extracts every publishable package's public surface from its OWN built,
rolled-up `.d.ts` (name → declaration kind + normalized signature text, or
→ its re-export source for a passthrough — see
`scripts/checks/_public_api_extract.ts` for exactly what "signature" means)
and compares it against a committed `api-snapshot.json` sitting next to that
package's `package.json`. Any difference — a rename, a removed export, a
changed function/props signature, a newly-added export — fails the gate with
a readable added/removed/changed-signature summary.

This is a `spec_lock`-shaped contract deliberately: the snapshot is not
regenerated automatically by this checker. A real API change requires a
human to explicitly run the standalone regenerate script and commit the
result — "explicit snapshot acceptance":

    python3 scripts/public_api_snapshot.py write <package-name>
    python3 scripts/public_api_snapshot.py write   # all packages

A MISSING snapshot is an error (not a silently-skipped draft, unlike
`spec_lock`'s missing-lock allowance) — every publishable package here is
already shipping, not a draft component, so it must carry an accepted
snapshot from day one of this gate.

Stage: pre-push — whole-workspace (every publishable package, not just the
changed-file set), same rationale as `typecheck`/`publishable_artifact`: a
rename in one file can only be judged against the package's full surface.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._pack import publishable_packages
from scripts.checks._public_api import ExtractError, build_report, diff_summary, load_manifest, load_snapshot, snapshot_path
from scripts.lib.report import CheckReport


class PublicApiSnapshot(Checker):
    name = "public_api_snapshot"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        for pkg_dir in publishable_packages(cwd):
            manifest = load_manifest(pkg_dir)
            pkg_name = manifest.get("name", pkg_dir.name)
            rel_snapshot = str(snapshot_path(pkg_dir).relative_to(cwd))

            try:
                current = build_report(cwd, pkg_dir, manifest)
            except ExtractError as e:
                report.add(
                    self.name,
                    f"{pkg_name}: could not extract the public API report: {e}",
                    file=rel_snapshot,
                    severity="error",
                )
                continue

            committed = load_snapshot(pkg_dir)
            if committed is None:
                report.add(
                    self.name,
                    f"{pkg_name}: no committed {rel_snapshot} — run "
                    f"`python3 scripts/public_api_snapshot.py write {pkg_name}` "
                    "and commit the result to accept its current public API as the baseline.",
                    file=rel_snapshot,
                    severity="error",
                )
                continue

            if committed != current:
                summary = diff_summary(committed, current)
                report.add(
                    self.name,
                    f"{pkg_name}: public API drifted from the committed {rel_snapshot} "
                    "— a rename, removal, addition, or signature change needs explicit "
                    f"acceptance:\n{summary}\n"
                    f"If this change is intended, run `python3 scripts/public_api_snapshot.py "
                    f"write {pkg_name}` and commit the updated snapshot.",
                    file=rel_snapshot,
                    severity="error",
                )

        return report
