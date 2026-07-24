"""LQ-audit Phase 4 · §12/§14 · checker: project_references_fresh.py

"Isolated typechecks cannot use stale .d.ts" (docs/audit-2026-07-unified.md
§14 Phase 4). The existing `typecheck` checker (pre-push) runs `pnpm -w
typecheck` → `turbo run typecheck`, whose `dependsOn: ["^build"]` forces
upstream packages to build before a downstream package is typechecked — but
that guarantee lives in `turbo.json`'s task graph, not in TypeScript itself.
Anyone who types `tsc --noEmit` inside a single package directory (an editor,
a script, a future CI job that doesn't go through turbo) resolves workspace
imports through `node_modules`'s symlinked `dist/*.d.ts` — whatever the LAST
build happened to leave there — with no mechanism to notice it is stale.

TS project references close that gap structurally: every workspace package's
`tsconfig.json` now sets `composite: true` and a `paths` entry that routes
its workspace-dependency imports to the sibling project's OWN composite build
output (`<pkg>/.tsbuild`, never `node_modules`'s tsup `dist/`), wired via
`references`. `tsc -b` (build mode) walks that graph, rebuilds any
out-of-date referenced project FIRST, and only then typechecks the dependent
— so the dependent can never see a stale declaration, regardless of what
invoked it or in what order. Verified empirically: a breaking signature
change in `@liquidify/motion` surfaces as real `tsc -b` errors in
`@liquidify/glass` (its dependent) in the same invocation, with no manual
rebuild step in between.

This checker runs that graph build from the repo-root aggregator
(`tsconfig.json` — carries no compiler options, just `references` to all
four workspace packages) and fails on any diagnostic. `.tsbuild/` is
gitignored and incremental (`tsconfig.tsbuildinfo` per package), so repeat
runs are fast; the check is still authoritative because `-b` always
re-verifies the graph's up-to-date-ness before skipping any project.

Stage: pre-push — a full composite rebuild is too slow for pre-commit and,
like `typecheck`, is a whole-workspace concern independent of the file-level
change set.
"""

import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

ROOT_CONFIG = "tsconfig.json"


class ProjectReferencesFresh(Checker):
    name = "project_references_fresh"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        if not (cwd / ROOT_CONFIG).is_file():
            report.add(
                self.name,
                f"{ROOT_CONFIG} (project-reference root) is missing — "
                "the workspace TS project-reference graph is not wired up.",
                severity="error",
            )
            return report

        try:
            result = subprocess.run(
                ["pnpm", "exec", "tsc", "-b", ROOT_CONFIG],
                capture_output=True,
                text=True,
                cwd=cwd,
                timeout=300,
            )
        except FileNotFoundError:
            report.add(
                self.name,
                "Failed to invoke 'pnpm exec tsc -b' — run 'pnpm install'.",
                severity="error",
            )
            return report
        except subprocess.TimeoutExpired:
            report.add(
                self.name,
                "'tsc -b tsconfig.json' timed out after 300s.",
                severity="error",
            )
            return report

        if result.returncode != 0:
            output = (result.stdout + "\n" + result.stderr).strip()
            report.add(
                self.name,
                "Workspace TS project-reference build failed — a package "
                "(or one of its workspace dependencies) does not typecheck "
                f"under the composite graph:\n{output}",
                severity="error",
            )

        return report
