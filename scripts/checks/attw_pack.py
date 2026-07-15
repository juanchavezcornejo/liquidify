"""LQ-audit Phase 4 · §12/§14 · checker: attw_pack.py

External-tool half of the packaging gate: run `@arethetypeswrong/cli`
("Are the Types Wrong?") against the REAL `pnpm pack` tarball of every
publishable workspace package. ATTW re-resolves every declared entrypoint
under FOUR real TypeScript resolution algorithms — `node10` (legacy
`require`), `node16-cjs` / `node16-esm` (Node's conditional-exports
resolution, i.e. what `moduleResolution: "NodeNext"` implements), and
`bundler` (`moduleResolution: "bundler"`) — so this one gate is also the
"type resolution verified under NodeNext and bundler moduleResolution" gate
(docs/audit-2026-07-unified.md §14 Phase 4): the `node16-*` resolution kinds
below ARE the NodeNext behaviour, `bundler` IS the bundler behaviour, checked
against the package's own shipped `exports` map + files, not a hand-rolled
probe. `type_resolution_matrix` (this repo's own `tsc`, current version)
checks the same two resolution modes from the *consumer* side, as a second,
independent implementation — deliberate redundancy, not duplication: ATTW
bundles its own (older) TypeScript; a version-specific resolution bug could
slip past one and not the other.

`--ignore-rules no-resolution cjs-resolves-to-esm` — two rule classes are
false positives for THIS repo's declared shape, not gaps to fix:
  - `no-resolution`: legacy `node10` resolution predates the `exports` field
    entirely, so it can never see ANY entrypoint of an exports-only package
    (irrelevant given `engines.node >= 22`) — and it also fires for the
    intentionally-typeless `.css`/`.json` subpath exports (`variables.css`,
    `glass.css`, `tokens.json`, …), which correctly have no `.d.ts`.
  - `cjs-resolves-to-esm`: every package is `"type": "module"` with no
    `require` condition — deliberately ESM-only, not a dual-package hazard
    to paper over.
Every other rule class (false-cjs, false-esm, named-exports,
missing-export-equals, unexpected-module-syntax, internal-resolution-error,
untyped-resolution, …) stays enforced.

Packing is shared with `publint_pack` via `scripts/checks/_pack.py`.

Stage: pre-push — same rationale as `publint_pack`.
"""

import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._pack import pack_all
from scripts.lib.report import CheckReport

IGNORED_RULES = ("no-resolution", "cjs-resolves-to-esm")


class AttwPack(Checker):
    name = "attw_pack"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        tarballs, errors = pack_all(cwd)

        for name, message in sorted(errors.items()):
            report.add(
                self.name,
                f"{name}: 'pnpm pack' failed, cannot run attw:\n{message}",
                severity="error",
            )

        for name, tgz in sorted(tarballs.items()):
            try:
                result = subprocess.run(
                    ["pnpm", "exec", "attw", str(tgz), "--ignore-rules", *IGNORED_RULES],
                    capture_output=True,
                    text=True,
                    cwd=cwd,
                    timeout=60,
                )
            except FileNotFoundError:
                report.add(
                    self.name,
                    "Failed to invoke 'pnpm exec attw' — run 'pnpm install'.",
                    severity="error",
                )
                continue
            except subprocess.TimeoutExpired:
                report.add(self.name, f"{name}: attw timed out after 60s.", severity="error")
                continue

            if result.returncode != 0:
                output = (result.stdout + "\n" + result.stderr).strip()
                report.add(
                    self.name,
                    f"{name}: types resolve incorrectly for some entrypoint/resolver "
                    f"combination (node16/NodeNext, bundler, …):\n{output}",
                    severity="error",
                )

        return report
