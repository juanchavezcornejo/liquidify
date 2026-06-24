"""LQ-70B · B4 · checker: publishable_artifact.py (ADR-0013)

Static publish-shape invariants for every publishable package (the L162/L133
class).

CI never validated the publishable artifact, so a broken ``exports`` target, a
missing build hook, or a re-introduced ``private:true`` would only surface on a
real (failed) publish. This is the deterministic half (no build needed); the
dynamic half — ``pnpm pack`` + tarball inspection — runs in CI via
``scripts/ci/pack-validate.mjs``.

For each ``packages/@liquidify/*/package.json`` that is **not** ``private``:

  * ``exports`` is an object map and ``files`` is a non-empty array;
  * every ``exports`` target resolves to a path **covered by ``files``** — i.e.
    it actually ships in the tarball (a target outside ``files`` 404s on resolve
    in the published package — the L133 class);
  * a ``prepack`` or ``prepublishOnly`` script builds the package, so ``npm
    pack`` / ``npm publish`` can never ship an empty/stale ``dist``.

Stage: pre-push.
"""

import json
from fnmatch import fnmatch
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

PACKAGES_GLOB = "packages/@liquidify/*/package.json"


def _export_targets(exports: dict) -> list[str]:
    """Flatten an exports map to the list of string target paths."""
    out: list[str] = []

    def walk(node: object) -> None:
        if isinstance(node, str):
            out.append(node)
        elif isinstance(node, dict):
            for v in node.values():
                walk(v)

    walk(exports)
    return out


def _covered_by_files(target: str, files: list[str]) -> bool:
    """True when *target* (an exports path) ships under one of the *files* entries."""
    t = target.lstrip("./")
    for raw in files:
        f = raw.lstrip("./").rstrip("/")
        if t == f or t.startswith(f + "/") or fnmatch(t, f) or fnmatch(t, f + "/**"):
            return True
    return False


class PublishableArtifact(Checker):
    name = "publishable_artifact"
    stage = "pre-push"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()
        for manifest in sorted(cwd.glob(PACKAGES_GLOB)):
            rel = manifest.relative_to(cwd)
            try:
                data = json.loads(manifest.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError) as e:  # pragma: no cover
                reports.append(Report(checker=self.name, severity="error",
                                      message=f"could not parse {rel}: {e}", file=rel))
                continue
            if data.get("private") is True:
                continue  # not published — not this gate's concern

            self._check_manifest(data, rel, reports)
        return reports

    def _check_manifest(self, data: dict, rel: Path, reports: list[Report]) -> None:
        exports = data.get("exports")
        files_field = data.get("files")

        if not isinstance(exports, dict):
            reports.append(Report(checker=self.name, severity="error",
                                  message=f"{rel}: publishable package needs an `exports` object map (ADR-0013).", file=rel))
            return
        if not isinstance(files_field, list) or not files_field:
            reports.append(Report(checker=self.name, severity="error",
                                  message=f"{rel}: publishable package needs a non-empty `files` array — without it nothing (or everything) ships.", file=rel))
            return

        for target in _export_targets(exports):
            if not _covered_by_files(target, files_field):
                reports.append(Report(
                    checker=self.name, severity="error",
                    message=(f"{rel}: exports target `{target}` is not covered by `files` {files_field} — it 404s on "
                             f"resolve in the published tarball (L133)."),
                    file=rel,
                    fix=f"Add the path to `files`, or fix the exports target",
                ))

        scripts = data.get("scripts") or {}
        hook = scripts.get("prepack") or scripts.get("prepublishOnly") or ""
        if "build" not in hook:
            reports.append(Report(
                checker=self.name, severity="error",
                message=(f"{rel}: no `prepack`/`prepublishOnly` script that builds — `npm pack`/`npm publish` could "
                         f"ship an empty or stale dist (L162)."),
                file=rel,
                fix='Add `"prepack": "pnpm run build"` so the artifact is always built before packing',
            ))
