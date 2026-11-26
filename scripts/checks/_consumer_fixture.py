"""Shared consumer-fixture build helper for `consumer_fixture_matrix` and
`consumer_bundle_budget` (docs/audit-2026-07-unified.md §12/§14).

Underscore-prefixed so `check.py` does not treat it as a checker module.

Copies `fixtures/consumer/{vite,next}-template` into a scratch temp directory
per (package manager x framework) flavor, drops in the REAL `pnpm pack`
tarballs from `scripts.checks._pack.pack_all` (rewritten as `file:` deps so
npm/pnpm resolve `@liquidify/react`'s own `@liquidify/glass` /
`@liquidify/tokens` / `@liquidify/motion` dependencies locally instead of
hitting the public registry for unpublished packages), installs with the
real package manager, and runs the fixture's own `build` script.

Memoized per `check.py` process (mirrors `_pack.py`) so
`consumer_fixture_matrix` and `consumer_bundle_budget` — which both need a
built fixture — pay the install+build cost once, not twice.
"""

import atexit
import gzip
import json
import shutil
import subprocess
import tempfile
from dataclasses import dataclass
from pathlib import Path

from scripts.checks._pack import pack_all

FIXTURES_DIR = Path("fixtures/consumer")
TEMPLATES = {
    "vite": FIXTURES_DIR / "vite-template",
    "next": FIXTURES_DIR / "next-template",
}
PACKAGE_MANAGERS = ("npm", "pnpm")

# tarball name (from pack_all, keyed by package.json "name") -> vendor filename
# the fixture package.json's `file:./vendor/...` deps expect.
_VENDOR_NAMES = {
    "@liquidify/react": "liquidify-react.tgz",
    "@liquidify/glass": "liquidify-glass.tgz",
    "@liquidify/motion": "liquidify-motion.tgz",
    "@liquidify/tokens": "liquidify-tokens.tgz",
}

_INSTALL_TIMEOUT = 300
_BUILD_TIMEOUT = 180

_tmp_root: Path | None = None
_builds: dict[tuple[str, str], "FixtureBuild"] = {}
_built = False


@dataclass
class FixtureBuild:
    framework: str
    package_manager: str
    ok: bool
    fixture_dir: Path | None = None
    out_dir: Path | None = None
    error: str = ""
    css_text: str = ""
    html_text: str = ""
    js_text: str = ""


def _ensure_tmp_root() -> Path:
    global _tmp_root
    if _tmp_root is None:
        _tmp_root = Path(tempfile.mkdtemp(prefix="lq-consumer-fixture-"))
        atexit.register(shutil.rmtree, _tmp_root, ignore_errors=True)
    return _tmp_root


def _copy_template(template: Path, dest: Path) -> None:
    shutil.copytree(template, dest)


def _write_vendor(dest: Path, tarballs: dict[str, Path]) -> str | None:
    vendor = dest / "vendor"
    vendor.mkdir(exist_ok=True)
    for pkg_name, vendor_name in _VENDOR_NAMES.items():
        tgz = tarballs.get(pkg_name)
        if tgz is None:
            return f"no packed tarball for '{pkg_name}' (pack_all failed or package missing)"
        shutil.copy2(tgz, vendor / vendor_name)
    return None


def _install(dest: Path, pm: str) -> str | None:
    # Share a disposable cache within this fixture run; user-global cache
    # permissions and stale entries must not determine consumer compatibility.
    cmd = {
        "npm": ["npm", "install", "--no-audit", "--no-fund", "--loglevel=error",
                "--cache", str(_ensure_tmp_root() / "npm-cache")],
        "pnpm": ["pnpm", "install", "--no-frozen-lockfile", "--reporter=silent"],
    }[pm]
    try:
        result = subprocess.run(
            cmd, cwd=dest, capture_output=True, text=True, timeout=_INSTALL_TIMEOUT
        )
    except FileNotFoundError:
        return f"'{pm}' not found on PATH"
    except subprocess.TimeoutExpired:
        return f"'{pm} install' timed out after {_INSTALL_TIMEOUT}s"
    if result.returncode != 0:
        return (result.stdout + "\n" + result.stderr).strip()
    return None


def _build(dest: Path, pm: str) -> str | None:
    runner = "npm" if pm == "npm" else "pnpm"
    try:
        result = subprocess.run(
            [runner, "run", "build"],
            cwd=dest,
            capture_output=True,
            text=True,
            timeout=_BUILD_TIMEOUT,
        )
    except FileNotFoundError:
        return f"'{runner}' not found on PATH"
    except subprocess.TimeoutExpired:
        return f"build timed out after {_BUILD_TIMEOUT}s"
    if result.returncode != 0:
        return (result.stdout + "\n" + result.stderr).strip()
    return None


def _out_dir(framework: str, fixture_dir: Path) -> Path:
    return fixture_dir / ("dist" if framework == "vite" else "out")


def _collect_text(out_dir: Path) -> tuple[str, str, str]:
    css = "\n".join(p.read_text(encoding="utf-8", errors="replace") for p in out_dir.rglob("*.css"))
    html = "\n".join(p.read_text(encoding="utf-8", errors="replace") for p in out_dir.rglob("*.html"))
    js = "\n".join(p.read_text(encoding="utf-8", errors="replace") for p in out_dir.rglob("*.js"))
    return css, html, js


def build_all(cwd: Path) -> dict[tuple[str, str], FixtureBuild]:
    """Build every (framework, package manager) fixture flavor once.

    Returns a dict keyed by ``(framework, package_manager)``, e.g.
    ``("vite", "npm")`` -> :class:`FixtureBuild`.
    """
    global _built
    if _built:
        return _builds
    _built = True

    tarballs, pack_errors = pack_all(cwd)
    root = _ensure_tmp_root()

    for framework, template_rel in TEMPLATES.items():
        template = cwd / template_rel
        for pm in PACKAGE_MANAGERS:
            key = (framework, pm)
            if not template.is_dir():
                _builds[key] = FixtureBuild(
                    framework, pm, ok=False, error=f"template missing: {template_rel}"
                )
                continue
            if pack_errors:
                _builds[key] = FixtureBuild(
                    framework,
                    pm,
                    ok=False,
                    error="cannot build consumer fixture — packing failed: "
                    + "; ".join(f"{n}: {m}" for n, m in sorted(pack_errors.items())),
                )
                continue

            dest = root / f"{framework}-{pm}"
            _copy_template(template, dest)

            vendor_error = _write_vendor(dest, tarballs)
            if vendor_error:
                _builds[key] = FixtureBuild(framework, pm, ok=False, fixture_dir=dest, error=vendor_error)
                continue

            install_error = _install(dest, pm)
            if install_error:
                _builds[key] = FixtureBuild(
                    framework, pm, ok=False, fixture_dir=dest, error=f"install failed:\n{install_error}"
                )
                continue

            build_error = _build(dest, pm)
            if build_error:
                _builds[key] = FixtureBuild(
                    framework, pm, ok=False, fixture_dir=dest, error=f"build failed:\n{build_error}"
                )
                continue

            out_dir = _out_dir(framework, dest)
            if not out_dir.is_dir():
                _builds[key] = FixtureBuild(
                    framework,
                    pm,
                    ok=False,
                    fixture_dir=dest,
                    error=f"build reported success but output dir {out_dir} does not exist",
                )
                continue

            css_text, html_text, js_text = _collect_text(out_dir)
            _builds[key] = FixtureBuild(
                framework,
                pm,
                ok=True,
                fixture_dir=dest,
                out_dir=out_dir,
                css_text=css_text,
                html_text=html_text,
                js_text=js_text,
            )

    return _builds


# --- Per-entry real bundle probes (consumer_bundle_budget) -----------------
#
# `build_all`'s Vite fixture bundles Button + Alert together into one chunk,
# useless for a PER-ENTRY budget. Reusing that same fixture's already
# `npm install`ed `node_modules` (no second install), this builds one tiny
# extra Vite bundle per `@liquidify/react` subpath entry with `react` /
# `react-dom` manually split into a separate "vendor" chunk — the remaining
# "entry" chunk is exactly the real, minified, tree-shaken consumer cost of
# importing that one subpath, gzip-measured for real (not a source-size
# proxy, unlike the pre-push `bundle_budget` source-gzip checker).

PROBE_COMPONENTS: dict[str, tuple[str, str]] = {
    # component key -> (subpath entry, JSX to mount)
    "button": ("button", '<Button aria-label="probe" onClick={() => {}}>probe</Button>'),
    "alert": (
        "alert",
        '<Alert title="probe" message="probe" defaultOpen '
        'actions={[{ id: "ok", label: "OK", role: "cancel" }]} />',
    ),
    "code-block": ("code-block", '<CodeBlock source={"const answer = 42;\\n"} filename="probe.ts" />'),
}
_PROBE_EXPORT = {"button": "Button", "alert": "Alert", "code-block": "CodeBlock"}
_PROBE_BUILD_TIMEOUT = 90


@dataclass
class ProbeResult:
    component: str
    ok: bool
    gzip_bytes: int = 0
    error: str = ""
    css_gzip_bytes: int | None = None
    vendor_gzip_bytes: int = 0
    includes_shiki: bool = False


def _collect_probe_result(component: str, output: Path) -> ProbeResult:
    """Measure transferred assets; React's vendor chunk is never entry cost."""
    if not (output / "entry.js").is_file():
        return ProbeResult(component, ok=False, error=f"probe build produced no {output / 'entry.js'}")
    css = sorted(output.glob("*.css"))
    if not css:
        return ProbeResult(component, ok=False, error="probe build produced no aggregate stylesheet")
    try:
        modules = json.loads((output / "probe-modules.json").read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        return ProbeResult(component, ok=False, error=f"probe module inventory unavailable: {exc}")
    vendor = [p for p in output.glob("*.js") if p.name == "chunk-vendor.js"]
    if not vendor or not modules.get("vendor"):
        return ProbeResult(component, ok=False, error="React vendor separation was not emitted")
    react_paths = ("/node_modules/react/", "/node_modules/react-dom/", "/node_modules/scheduler/")
    if any(any(part in name for part in react_paths) for name in modules.get("entry", [])):
        return ProbeResult(component, ok=False, error="React vendor modules leaked into entry cost")
    def gzip_size(paths: list[Path]) -> int:
        return sum(len(gzip.compress(p.read_bytes(), compresslevel=9, mtime=0)) for p in paths)
    entry = [p for p in output.glob("*.js") if p not in vendor]
    names = modules.get("entry", []) + modules.get("vendor", [])
    return ProbeResult(
        component, ok=True, gzip_bytes=gzip_size(entry),
        css_gzip_bytes=gzip_size(css), vendor_gzip_bytes=gzip_size(vendor),
        includes_shiki=any("/shiki/" in name or "/shiki@" in name or "/@shikijs/" in name for name in names),
    )


def _probe_config_text(component: str) -> str:
    return f"""import react from "@vitejs/plugin-react"
import {{ defineConfig }} from "vite"

export default defineConfig({{
  plugins: [react(), {{
    name: "liquidify-probe-modules",
    generateBundle(_, bundle) {{
      const inventory = {{ entry: [], vendor: [] }}
      for (const item of Object.values(bundle)) {{
        if (item.type !== "chunk") continue
        inventory[item.fileName === "chunk-vendor.js" ? "vendor" : "entry"].push(...Object.keys(item.modules))
      }}
      this.emitFile({{ type: "asset", fileName: "probe-modules.json", source: JSON.stringify(inventory) }})
    }},
  }}],
  build: {{
    outDir: "probe-dist/{component}",
    rollupOptions: {{
      input: "probe-{component}.html",
      output: {{
        entryFileNames: "entry.js",
        chunkFileNames: "chunk-[name].js",
        assetFileNames: "[name][extname]",
        manualChunks(id) {{
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/scheduler/")
          ) {{
            return "vendor"
          }}
          return undefined
        }},
      }},
    }},
  }},
}})
"""


def build_entry_probes(cwd: Path) -> dict[str, ProbeResult]:
    """Real minified+gzipped per-entry sizes, one Vite build per subpath
    entry, reusing the memoized `("vite", "npm")` fixture's `node_modules`.
    """
    builds = build_all(cwd)
    base = builds.get(("vite", "npm"))
    results: dict[str, ProbeResult] = {}

    if base is None or not base.ok or base.fixture_dir is None:
        error = base.error if base is not None else "vite/npm fixture never built"
        for component in PROBE_COMPONENTS:
            results[component] = ProbeResult(
                component, ok=False, error=f"base vite/npm fixture unavailable: {error}"
            )
        return results

    fixture_dir = base.fixture_dir
    vite_bin = fixture_dir / "node_modules" / ".bin" / "vite"

    for component, (subpath, jsx) in PROBE_COMPONENTS.items():
        export_name = _PROBE_EXPORT[component]
        html_name = f"probe-{component}.html"
        entry_name = f"probe-{component}.tsx"
        config_name = f"probe-{component}.vite.config.ts"

        (fixture_dir / html_name).write_text(
            f'<!doctype html><html><body><div id="root"></div>'
            f'<script type="module" src="/{entry_name}"></script></body></html>',
            encoding="utf-8",
        )
        (fixture_dir / entry_name).write_text(
            f'import {{ createRoot }} from "react-dom/client"\n'
            f'import {{ {export_name} }} from "@liquidify/react/{subpath}"\n'
            f'import "@liquidify/react/styles.css"\n\n'
            f'createRoot(document.getElementById("root") as HTMLElement).render({jsx})\n',
            encoding="utf-8",
        )
        (fixture_dir / config_name).write_text(_probe_config_text(component), encoding="utf-8")

        try:
            result = subprocess.run(
                [str(vite_bin), "build", "--config", config_name],
                cwd=fixture_dir,
                capture_output=True,
                text=True,
                timeout=_PROBE_BUILD_TIMEOUT,
            )
        except FileNotFoundError:
            results[component] = ProbeResult(component, ok=False, error=f"{vite_bin} not found")
            continue
        except subprocess.TimeoutExpired:
            results[component] = ProbeResult(
                component, ok=False, error=f"probe build timed out after {_PROBE_BUILD_TIMEOUT}s"
            )
            continue

        if result.returncode != 0:
            results[component] = ProbeResult(
                component, ok=False, error=(result.stdout + "\n" + result.stderr).strip()
            )
            continue

        results[component] = _collect_probe_result(component, fixture_dir / "probe-dist" / component)

    return results
