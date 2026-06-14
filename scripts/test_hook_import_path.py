"""Unit tests for scripts/checks/hook_import_path.py.

A React hook (a named import whose identifier matches ``use[A-Z]…``) imported
across an ``@liquidify/<pkg>`` boundary must come through that package's public
entry barrel — never a deep ``/src/`` specifier that reaches into the package's
internals and bypasses the curated ``exports`` surface.

Allowed:
  * barrel import         — ``import { useGlass } from "@liquidify/glass"``
  * declared subpath      — ``import { Caption } from "@liquidify/react/story-kit"``
                            (a public subpath; no hook, no ``/src/``)
  * same-package relative — ``import { useGlass } from "./useGlass"``

Forbidden:
  * deep internal reach   — ``import { useGlass } from "@liquidify/glass/src/useGlass"``
"""

from pathlib import Path

from scripts.checks.hook_import_path import HookImportPath

REPO_ROOT = Path(__file__).resolve().parent.parent


def _run(tmp_path: Path, content: str, rel: str = "packages/@liquidify/react/src/c.tsx") -> list:
    src = tmp_path / rel
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(content)
    return HookImportPath(changed_files=[], stage="pre-commit").run([src])


# --- passing cases --------------------------------------------------------

def test_barrel_hook_import_passes(tmp_path):
    css = 'import { useGlass } from "@liquidify/glass"\n'
    assert _run(tmp_path, css) == []


def test_declared_subpath_non_hook_passes(tmp_path):
    # story-kit is a public subpath (no /src/) and Caption/Stack are not hooks.
    css = 'import { Caption, Stack } from "@liquidify/react/story-kit"\n'
    assert _run(tmp_path, css) == []


def test_same_package_relative_hook_import_passes(tmp_path):
    css = 'import { useGlass } from "./useGlass"\n'
    assert _run(tmp_path, css) == []


def test_barrel_hook_among_mixed_named_imports_passes(tmp_path):
    css = 'import { type GlassMaterial, type GlassPerf, useGlass } from "@liquidify/glass"\n'
    assert _run(tmp_path, css) == []


def test_non_hook_deep_src_import_is_not_a_hook_concern(tmp_path):
    # A deep /src/ reach for a non-hook export is out of this checker's scope
    # (package_boundaries / export-map territory); only hooks are policed here.
    css = 'import { glassLayers } from "@liquidify/glass/src/layers"\n'
    assert _run(tmp_path, css) == []


# --- failing cases --------------------------------------------------------

def test_deep_src_hook_import_is_flagged(tmp_path):
    css = 'import { useGlass } from "@liquidify/glass/src/useGlass"\n'
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert "useGlass" in reports[0].message
    assert "@liquidify/glass" in reports[0].message
    assert reports[0].line == 1


def test_deep_src_hook_among_mixed_named_imports_is_flagged(tmp_path):
    css = 'import { type UseGlassResult, useGlass } from "@liquidify/glass/src/useGlass"\n'
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert "useGlass" in reports[0].message


def test_two_deep_src_hooks_two_reports(tmp_path):
    css = (
        'import { useGlass } from "@liquidify/glass/src/useGlass"\n'
        'import { useLiquidLens } from "@liquidify/glass/src/useLiquidLens"\n'
    )
    reports = _run(tmp_path, css)
    assert len(reports) == 2
    assert reports[1].line == 2


# --- real-tree green guard ------------------------------------------------

def test_real_packages_have_no_deep_hook_imports(tmp_path):
    files = [
        p
        for p in (REPO_ROOT / "packages").rglob("*.ts*")
        if "node_modules" not in p.parts
    ]
    reports = HookImportPath(changed_files=[], stage="pre-commit").run(files)
    assert reports == [], [f"{r.file}:{r.line} {r.message}" for r in reports]
