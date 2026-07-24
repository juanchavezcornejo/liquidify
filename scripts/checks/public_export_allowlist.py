"""public_export_allowlist.py — P0.B2 / §12 gate table (LQ-audit).

Audit finding: `story-kit` is a fully public npm subpath
(`@liquidify/react/story-kit`, declared in `package.json` `exports`) despite
being documented as dev-only Storybook chrome (not part of the shipped
component surface — see `src/story-kit/index.ts`). A consumer installing the
package from npm can `import` it like any other public API, which was never
the intent.

This checker enforces a denylist over every `packages/@liquidify/*/package.json`
`exports` map: no subpath key may match a known dev-only marker (currently
`story-kit`; extend `DEV_ONLY_MARKERS` if another internal-tooling subpath
shows up). Dev-only helpers belong to playground tooling or a private
package, never a public npm subpath.

Stage: pre-commit — package.json is small and always staged when its exports
change, so catching this at commit time is cheap and immediate.
"""

import json
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

PACKAGE_JSON_GLOBS = ("packages/@liquidify/*/package.json",)

# Subpath-export key fragments that must never appear in a published
# package's `exports` map — dev-only tooling that a consumer must not be able
# to `import` from npm.
DEV_ONLY_MARKERS = ("story-kit",)


def find_dev_only_exports(exports: dict[str, object]) -> list[str]:
    """Return the subpath export keys that match a dev-only marker."""
    flagged: list[str] = []
    for key in exports:
        if key == ".":
            continue
        lowered = key.lower()
        if any(marker in lowered for marker in DEV_ONLY_MARKERS):
            flagged.append(key)
    return flagged


class PublicExportAllowlist(Checker):
    name = "public_export_allowlist"
    stage = "pre-commit"
    file_globs = PACKAGE_JSON_GLOBS
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()

        candidates = files if files else self._all_package_jsons(cwd)

        for rel in candidates:
            path = cwd / rel
            if not path.is_file():
                continue
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError):
                continue

            exports = data.get("exports")
            if not isinstance(exports, dict):
                continue

            for key in find_dev_only_exports(exports):
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"'{key}' is a dev-only subpath export in a published "
                            f"package.json ({rel}) — it can be imported by any npm "
                            "consumer as public API, which contradicts its "
                            "dev-only documentation."
                        ),
                        file=rel,
                        fix=(
                            f"Remove '{key}' from `exports` and move its consumers to "
                            "playground tooling / a private, unpublished package."
                        ),
                    )
                )

        return reports

    @staticmethod
    def _all_package_jsons(cwd: Path) -> list[Path]:
        root = cwd / "packages" / "@liquidify"
        if not root.is_dir():
            return []
        found: list[Path] = []
        for pkg_dir in sorted(root.iterdir()):
            pj = pkg_dir / "package.json"
            if pj.is_file():
                found.append(pj.relative_to(cwd))
        return found
