"""Shared public-API extraction/snapshot plumbing.

Underscore-prefixed so ``check.py`` does not treat it as a checker module.
Shared by ``scripts/checks/public_api_snapshot.py`` (the pre-push gate) and
``scripts/public_api_snapshot.py`` (the standalone regenerate CLI a human
runs to explicitly accept a public-API change — mirrors ``spec_lock.py`` /
``scripts/spec_lock.py``'s signer pattern).
"""

import json
import subprocess
from pathlib import Path

EXTRACT_SCRIPT = Path("scripts/checks/_public_api_extract.ts")
SNAPSHOT_NAME = "api-snapshot.json"


def load_manifest(pkg_dir: Path) -> dict:
    return json.loads((pkg_dir / "package.json").read_text(encoding="utf-8"))


def typed_entries(manifest: dict, pkg_dir: Path) -> dict[str, Path]:
    """Every ``exports`` subpath whose ``types`` target is a real ``.d.ts``.

    Keyed by the export subpath (``"."``, ``"./tailwind-preset"``, …) so a
    package with multiple TS entries (tokens: ``.`` + ``./tailwind-preset``)
    gets one report section per entry.
    """
    out: dict[str, Path] = {}
    exports = manifest.get("exports", {})
    if not isinstance(exports, dict):
        return out
    for subpath, entry in exports.items():
        target = entry.get("types") if isinstance(entry, dict) else entry
        if isinstance(target, str) and target.endswith(".d.ts"):
            out[subpath] = pkg_dir / target
    return out


class ExtractError(RuntimeError):
    pass


def extract(repo_root: Path, dts_paths: list[Path]) -> dict[str, dict]:
    """Run ``_public_api_extract.ts`` once over *dts_paths*.

    Returns ``{absolute_path_str: {"exports": {...}}}``. Raises
    :class:`ExtractError` if the helper cannot run or a file fails to parse.
    """
    if not dts_paths:
        return {}
    stdin_input = "\n".join(str(p) for p in dts_paths)
    try:
        result = subprocess.run(
            ["pnpm", "exec", "tsx", str(EXTRACT_SCRIPT)],
            input=stdin_input,
            capture_output=True,
            text=True,
            cwd=repo_root,
            timeout=60,
        )
    except FileNotFoundError as e:
        raise ExtractError(f"failed to invoke _public_api_extract.ts: {e}") from e
    except subprocess.TimeoutExpired as e:
        raise ExtractError("_public_api_extract.ts timed out after 60s") from e

    if result.returncode != 0 and not result.stdout.strip():
        raise ExtractError(
            f"_public_api_extract.ts exited {result.returncode}: {result.stderr.strip()}"
        )

    out: dict[str, dict] = {}
    for line in result.stdout.strip().splitlines():
        line = line.strip()
        if not line:
            continue
        parsed = json.loads(line)
        if "error" in parsed:
            raise ExtractError(f"{parsed['file']}: {parsed['error']}")
        out[parsed["file"]] = {"exports": parsed["exports"]}
    return out


def build_report(repo_root: Path, pkg_dir: Path, manifest: dict) -> dict[str, dict]:
    """``{entry_subpath: {export_name: export_entry}}`` for one package."""
    entries = typed_entries(manifest, pkg_dir)
    missing = [str(p.relative_to(repo_root)) for p in entries.values() if not p.is_file()]
    if missing:
        raise ExtractError(
            "missing built declaration file(s), run "
            f"`pnpm --filter {manifest.get('name')} build` first: {', '.join(missing)}"
        )

    extracted = extract(repo_root, list(entries.values()))
    report: dict[str, dict] = {}
    for subpath, dts_path in sorted(entries.items()):
        parsed = extracted.get(str(dts_path))
        report[subpath] = parsed["exports"] if parsed else {}
    return report


def snapshot_path(pkg_dir: Path) -> Path:
    return pkg_dir / SNAPSHOT_NAME


def load_snapshot(pkg_dir: Path) -> dict | None:
    path = snapshot_path(pkg_dir)
    if not path.is_file():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def serialize(report: dict[str, dict]) -> str:
    return json.dumps(report, indent=2, sort_keys=True) + "\n"


def write_snapshot(pkg_dir: Path, report: dict[str, dict]) -> None:
    snapshot_path(pkg_dir).write_text(serialize(report), encoding="utf-8")


def diff_summary(old: dict[str, dict], new: dict[str, dict]) -> str:
    """Human-readable per-entry added/removed/changed export names."""
    lines: list[str] = []
    entries = sorted(set(old) | set(new))
    for entry in entries:
        old_exports = old.get(entry, {})
        new_exports = new.get(entry, {})
        added = sorted(set(new_exports) - set(old_exports))
        removed = sorted(set(old_exports) - set(new_exports))
        changed = sorted(
            name
            for name in set(old_exports) & set(new_exports)
            if old_exports[name] != new_exports[name]
        )
        if not (added or removed or changed):
            continue
        lines.append(f"  entry \"{entry}\":")
        if added:
            lines.append(f"    + added: {', '.join(added)}")
        if removed:
            lines.append(f"    - removed: {', '.join(removed)}")
        if changed:
            lines.append(f"    ~ changed signature: {', '.join(changed)}")
    return "\n".join(lines)
