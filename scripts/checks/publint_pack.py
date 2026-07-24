"""LQ-audit Phase 4 · §12/§14 · checker: publint_pack.py

External-tool half of the packaging gate: run `publint` (the community
package-shape linter — bad `main`/`exports` fallbacks, missing `types`
conditions, wrong file casing, ESM/CJS mismatches, …) against the REAL
`pnpm pack` tarball of every publishable workspace package, not the source
tree or the `exports` map read statically. `pnpm pack` always triggers each
package's own `prepack` (→ `pnpm run build`), so the tarball can never be
stale, and packing (not just reading `package.json`) is what actually
exercises `files` filtering — the gap `public_readme_smoke`'s docstring
already calls out ("resolves the workspace build output through the exports
map, not an actual pnpm pack tarball").

`--strict` promotes publint's suggestions to failures — this is a green-field
gate for an unreleased library, so there is no reason to carry a "known
suggestions" allowlist.

Packing is shared with `attw_pack` via `scripts/checks/_pack.py` (memoized
per `check.py` process) so the two external-tool checkers don't each pay a
full workspace rebuild.

Stage: pre-push — packing rebuilds every publishable package from scratch,
too slow for pre-commit.
"""

import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._pack import pack_all
from scripts.lib.report import CheckReport


class PublintPack(Checker):
    name = "publint_pack"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        tarballs, errors = pack_all(cwd)

        for name, message in sorted(errors.items()):
            report.add(
                self.name,
                f"{name}: 'pnpm pack' failed, cannot run publint:\n{message}",
                severity="error",
            )

        for name, tgz in sorted(tarballs.items()):
            try:
                result = subprocess.run(
                    ["pnpm", "exec", "publint", "run", str(tgz), "--strict"],
                    capture_output=True,
                    text=True,
                    cwd=cwd,
                    timeout=60,
                )
            except FileNotFoundError:
                report.add(
                    self.name,
                    "Failed to invoke 'pnpm exec publint' — run 'pnpm install'.",
                    severity="error",
                )
                continue
            except subprocess.TimeoutExpired:
                report.add(self.name, f"{name}: publint timed out after 60s.", severity="error")
                continue

            if result.returncode != 0:
                output = (result.stdout + "\n" + result.stderr).strip()
                report.add(
                    self.name,
                    f"{name}: publint found packaging problems in the packed tarball:\n{output}",
                    severity="error",
                )

        return report
