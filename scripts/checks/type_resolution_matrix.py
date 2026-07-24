"""LQ-audit Phase 4 · §12/§14 · checker: type_resolution_matrix.py

"Type resolution verified under NodeNext and bundler moduleResolution"
(docs/audit-2026-07-unified.md §14 Phase 4). `attw_pack` already checks this
from the tool side (its `node16-*` / `bundler` resolution kinds ARE NodeNext
/ bundler resolution, run against the packed tarball's real `exports` map —
see that checker's docstring); this checker is the second, independent half:
a REAL `tsc` invocation — this repo's own TypeScript version, not ATTW's
bundled one — resolving each publishable package by name from an ACTUAL
in-workspace consumer, under two real tsconfigs that differ only in
`module`/`moduleResolution`:

  * `"module": "NodeNext", "moduleResolution": "NodeNext"`
  * `"module": "ESNext", "moduleResolution": "bundler"`

A workspace package is verified from the first other workspace member that
actually declares it as a dependency (preferring `apps/playground`, the
repo's real multi-package consumer) — resolution runs through that member's
own `node_modules`, so it exercises the exact files/exports shape a real
`pnpm add` consumer would see, without needing a synthetic install. A
package with no in-workspace consumer cannot be verified this way and is
reported as a warning, not a failure (nothing to resolve against yet).

Requires each package's public entry to already be built (`dist/index.d.ts`
etc., per its `exports["."].types`) — this checker treats a missing dist as
a "build first" error rather than silently skipping, mirroring
`public_readme_smoke`'s guard, so a fresh-clone false-green is impossible.

Stage: pre-push — shells out to `tsc` per package/resolution combination.
"""

import json
import os
import subprocess
import tempfile
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._pack import publishable_packages
from scripts.lib.report import CheckReport

WORKSPACE_GLOBS = ("apps/*/package.json", "packages/@liquidify/*/package.json")
PREFERRED_HOST = "apps/playground"

RESOLUTION_VARIANTS = (
    ("nodenext", {"module": "NodeNext", "moduleResolution": "NodeNext"}),
    ("bundler", {"module": "ESNext", "moduleResolution": "bundler"}),
)


def _load_manifest(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def _all_deps(manifest: dict) -> set[str]:
    out: set[str] = set()
    for key in ("dependencies", "devDependencies", "peerDependencies"):
        out |= set(manifest.get(key, {}) or {})
    return out


def _find_host(cwd: Path, pkg_name: str, self_dir: Path) -> Path | None:
    """First workspace member (preferring apps/playground) that depends on *pkg_name*."""
    preferred = cwd / PREFERRED_HOST
    if preferred != self_dir and pkg_name in _all_deps(_load_manifest(preferred / "package.json")):
        return preferred

    for pattern in WORKSPACE_GLOBS:
        for manifest_path in sorted(cwd.glob(pattern)):
            member_dir = manifest_path.parent
            if member_dir == self_dir or member_dir == preferred:
                continue
            if pkg_name in _all_deps(_load_manifest(manifest_path)):
                return member_dir
    return None


def _types_entry(manifest: dict) -> str | None:
    entry = manifest.get("exports", {}).get(".")
    if isinstance(entry, dict):
        return entry.get("types")
    return None


class TypeResolutionMatrix(Checker):
    name = "type_resolution_matrix"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        for pkg_dir in publishable_packages(cwd):
            manifest = _load_manifest(pkg_dir / "package.json")
            pkg_name = manifest.get("name")
            if not pkg_name:
                continue

            types_rel = _types_entry(manifest)
            if types_rel is None:
                continue  # no "." entry — nothing to type-resolve as a bare import
            types_path = pkg_dir / types_rel
            if not types_path.is_file():
                report.add(
                    self.name,
                    f"{pkg_name}: {types_path.relative_to(cwd)} is missing — run "
                    f"`pnpm --filter {pkg_name} build` before pushing so "
                    "type_resolution_matrix can resolve it from a real consumer.",
                    file=str(pkg_dir.relative_to(cwd) / "package.json"),
                    severity="error",
                )
                continue

            host_dir = _find_host(cwd, pkg_name, pkg_dir)
            if host_dir is None:
                report.add(
                    self.name,
                    f"{pkg_name}: no in-workspace consumer declares it as a dependency — "
                    "cannot verify NodeNext/bundler resolution from a real consumer.",
                    file=str(pkg_dir.relative_to(cwd) / "package.json"),
                    severity="warning",
                )
                continue

            for variant_name, options in RESOLUTION_VARIANTS:
                error = self._typecheck(cwd, host_dir, pkg_name, variant_name, options)
                if error is not None:
                    report.add(
                        self.name,
                        f"{pkg_name}: fails to resolve under moduleResolution="
                        f"\"{options['moduleResolution']}\" (via {host_dir.relative_to(cwd)}):\n{error}",
                        file=str(pkg_dir.relative_to(cwd) / "package.json"),
                        severity="error",
                    )

        return report

    @staticmethod
    def _typecheck(
        repo_root: Path, host_dir: Path, pkg_name: str, variant_name: str, options: dict
    ) -> str | None:
        with tempfile.TemporaryDirectory(dir=host_dir, prefix=f".type-res-probe-{variant_name}-") as tmp:
            tmp_dir = Path(tmp)
            probe = tmp_dir / "probe.ts"
            probe.write_text(f'import * as probeNS from "{pkg_name}";\nvoid probeNS;\n', encoding="utf-8")

            base_rel = Path(os.path.relpath(repo_root / "tsconfig.base.json", tmp_dir)).as_posix()
            tsconfig = tmp_dir / "tsconfig.json"
            tsconfig.write_text(
                json.dumps(
                    {
                        "extends": base_rel,
                        "compilerOptions": {
                            "noEmit": True,
                            "jsx": "react-jsx",
                            "skipLibCheck": True,
                            **options,
                        },
                        "include": ["probe.ts"],
                    }
                ),
                encoding="utf-8",
            )

            rel_tsconfig = tsconfig.relative_to(host_dir)
            try:
                result = subprocess.run(
                    ["pnpm", "exec", "tsc", "-p", str(rel_tsconfig)],
                    cwd=host_dir,
                    capture_output=True,
                    text=True,
                    timeout=120,
                )
            except (FileNotFoundError, subprocess.TimeoutExpired) as e:
                return str(e)

            if result.returncode != 0:
                return (result.stdout + "\n" + result.stderr).strip()
            return None
