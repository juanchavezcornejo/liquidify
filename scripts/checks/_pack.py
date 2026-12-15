"""Shared `pnpm pack` helper for the external package-conformance checkers.

Underscore-prefixed so ``check.py`` does not treat it as a checker module
(``discover_checkers`` skips ``_*``). ``publint_pack`` and ``attw_pack`` both
need a real, freshly-built tarball per publishable package (``pnpm pack``
triggers each package's own ``prepack`` → ``pnpm run build``, so the tarball
is never stale) — this module packs each package exactly once per
``check.py`` process and hands both checkers the same path, instead of paying
the build+pack cost twice.

Mirrors ``scripts/ci/pack-validate.mjs``'s package discovery (dynamic, skips
``private: true``) rather than a hard-coded list, so a new publishable
package is picked up automatically.
"""

import atexit
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

PACKAGES_GLOB = "packages/@liquidify/*/package.json"

_tmp_dir: Path | None = None
_tarballs: dict[str, Path] = {}
_pack_errors: dict[str, str] = {}
_packed = False


def _ensure_tmp_dir() -> Path:
    global _tmp_dir
    if _tmp_dir is None:
        _tmp_dir = Path(tempfile.mkdtemp(prefix="lq-pack-conformance-"))
        atexit.register(shutil.rmtree, _tmp_dir, ignore_errors=True)
    return _tmp_dir


def publishable_packages(cwd: Path) -> list[Path]:
    """Every non-private ``packages/@liquidify/*`` directory, sorted."""
    dirs: list[Path] = []
    for manifest in sorted(cwd.glob(PACKAGES_GLOB)):
        try:
            data = json.loads(manifest.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if data.get("private") is True:
            continue
        dirs.append(manifest.parent)
    return dirs


def pack_all(cwd: Path) -> tuple[dict[str, Path], dict[str, str]]:
    """Pack every publishable package once; memoized for the process lifetime.

    Returns ``(tarballs, errors)`` keyed by package name (from its own
    ``package.json``). A package that failed to pack has an entry in
    ``errors`` and no entry in ``tarballs``.
    """
    global _packed
    if _packed:
        return _tarballs, _pack_errors
    _packed = True

    dest = _ensure_tmp_dir()
    for pkg_dir in publishable_packages(cwd):
        manifest = json.loads((pkg_dir / "package.json").read_text(encoding="utf-8"))
        name = manifest.get("name", pkg_dir.name)
        if source := os.environ.get("LQ_CI_PACKS"):
            archive = Path(source) / f"{name.lstrip('@').replace('/', '-')}-{manifest['version']}.tgz"
            if archive.is_file():
                _tarballs[name] = archive
            else:
                _pack_errors[name] = f"Missing CI artifact: {archive}"
            continue
        try:
            result = subprocess.run(
                ["pnpm", "pack", "--pack-destination", str(dest)],
                cwd=pkg_dir,
                capture_output=True,
                text=True,
                timeout=180,
            )
        except FileNotFoundError:
            _pack_errors[name] = "'pnpm' not found — run 'pnpm install'"
            continue
        except subprocess.TimeoutExpired:
            _pack_errors[name] = "'pnpm pack' timed out after 180s"
            continue

        if result.returncode != 0:
            _pack_errors[name] = (result.stdout + "\n" + result.stderr).strip()
            continue

        tgz = next((f for f in dest.glob("*.tgz") if f.name not in _tarball_names()), None)
        if tgz is None:
            _pack_errors[name] = "'pnpm pack' produced no new tarball"
            continue
        _tarballs[name] = tgz

    return _tarballs, _pack_errors


def _tarball_names() -> set[str]:
    return {p.name for p in _tarballs.values()}
