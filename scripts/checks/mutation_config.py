"""LQ-70B · B7 · checker: mutation_config.py

Keep real mutation testing wired (the L16 class).

The merge-blocking falsifiability signal was a commit-trailer presence check
(`mutation_probe`) that never executed a single mutation. B7 introduces real
Stryker mutation testing for `@liquidify/react`; this cheap gate makes sure that
wiring stays present and coherent — without paying mutation runtime on every
commit — so "mutation testing silently un-wired" cannot recur. The actual
mutation run is a separate (heavy) job; `mutation_probe` remains as a cheap
per-commit complement.

Invariants (pre-push):

  * `packages/@liquidify/react/stryker.conf.json` exists, parses, names the
    `vitest` test runner, and has a non-empty `mutate` array;
  * the package declares a `mutation` script that runs Stryker;
  * the Stryker devDependencies are actually declared (so the config is not
    orphaned).

Cheap to satisfy → error severity.
"""

import json
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

PKG = "packages/@liquidify/react"
CONF = f"{PKG}/stryker.conf.json"
MANIFEST = f"{PKG}/package.json"
REQUIRED_DEVDEPS = ("@stryker-mutator/core", "@stryker-mutator/vitest-runner")


class MutationConfig(Checker):
    name = "mutation_config"
    stage = "pre-push"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()
        manifest = cwd / MANIFEST
        if not manifest.is_file():
            return reports  # not the react package tree (partial test tree) — no-op

        conf = cwd / CONF
        if not conf.is_file():
            reports.append(Report(checker=self.name, severity="error",
                                  message=f"{CONF} is missing — real mutation testing is un-wired (L16).",
                                  file=Path(CONF),
                                  fix="Add stryker.conf.json (testRunner: vitest, mutate over src)"))
        else:
            try:
                data = json.loads(conf.read_text(encoding="utf-8"))
                if data.get("testRunner") != "vitest":
                    reports.append(Report(checker=self.name, severity="error",
                                          message=f"{CONF}: testRunner must be 'vitest'.", file=Path(CONF)))
                mutate = data.get("mutate")
                if not isinstance(mutate, list) or not mutate:
                    reports.append(Report(checker=self.name, severity="error",
                                          message=f"{CONF}: `mutate` must be a non-empty array.", file=Path(CONF)))
            except json.JSONDecodeError as e:
                reports.append(Report(checker=self.name, severity="error",
                                      message=f"{CONF}: invalid JSON — {e}", file=Path(CONF)))

        try:
            pkg = json.loads(manifest.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:  # pragma: no cover
            reports.append(Report(checker=self.name, severity="error",
                                  message=f"{MANIFEST}: invalid JSON — {e}", file=Path(MANIFEST)))
            return reports

        if "stryker" not in (pkg.get("scripts") or {}).get("mutation", ""):
            reports.append(Report(checker=self.name, severity="error",
                                  message=f"{MANIFEST}: needs a `mutation` script that runs Stryker (`stryker run`).",
                                  file=Path(MANIFEST), fix='Add "mutation": "stryker run" to scripts'))

        devdeps = pkg.get("devDependencies") or {}
        for dep in REQUIRED_DEVDEPS:
            if dep not in devdeps:
                reports.append(Report(checker=self.name, severity="error",
                                      message=f"{MANIFEST}: missing devDependency `{dep}` — the Stryker config is orphaned.",
                                      file=Path(MANIFEST), fix=f"pnpm --filter @liquidify/react add -D {dep}"))
        return reports
