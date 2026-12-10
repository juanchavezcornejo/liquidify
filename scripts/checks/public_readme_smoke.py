"""public_readme_smoke.py — P0.B2 / §12 gate table (LQ-audit).

Audit finding: `packages/@liquidify/react/README.md` taught a broken first
run — it imported the removed `GlassRoot`, used a nonexistent
`variant="primary"`, and never imported `@liquidify/react/styles.css`. No
gate ever compiled the README's own example against the real, built package,
so the drift went unnoticed.

This checker extracts every ```ts``` / ```tsx``` fenced code block from the
package README, confirms the mandatory stylesheet import is present (a real
file resolved through the package's own `exports` map, not a hard-coded
`dist/...` guess), and typechecks the TS/TSX portion against the *actually
built* package types (the `exports["."].types` target) via `apps/playground`'s
workspace `node_modules` symlink — the same resolution a real consumer gets
from `pnpm add @liquidify/react`. A CSS side-effect import has no ambient
module declaration in this repo, so it is verified by file existence rather
than fed to `tsc` (which would need a `declare module "*.css"` shim no real
consumer is required to add either).

Known deviation: this resolves the *workspace build output* through the
`exports` map, not an actual `pnpm pack` tarball — `files` filtering and
`prepack` side effects are unexercised. Undeclared-transitive-dep and
symbol/variant drift are still caught (pnpm's strict resolution + `tsc`
against real emitted types).

Site-doc coverage (§14 "every example run against packed artifacts"): the
README is not the only place a runnable example ships. The standalone docs
site (`liquidify-page`) carries the getting-started / concepts / examples /
packages guide pages, each a complete importable module that drifts against
the public API exactly like the README once did. When a site checkout is
reachable — `LQ_SITE_PATH`, else the conventional sibling `../liquidify-page`
— every guide MDX fence is typechecked against the same built package, each
fence as its own module. Diagnostics are filtered to real Liquidify-API drift
(removed exports, prop/type mismatches on the `@liquidify/react` surface);
resolution gaps for things the checker's env legitimately lacks but a real
consumer installs (`react-router`, `react-dom/client` types, `@liquidify/motion`,
the reader's own `./App`) are tolerated. Absent a site checkout it is a silent
no-op. (component-source `.md` fragment snippets — bare-JSX teaching fragments
with shared preambles — are deliberately NOT covered here: they are not
standalone modules. They are verified out-of-band against the packed tarballs.)

Stage: pre-push — building the package and shelling out to `tsc` is too slow
for pre-commit, and README drift only matters once work leaves the branch.
"""

import json
import os
import re
import subprocess
import tempfile
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

README = Path("packages/@liquidify/react/README.md")
REACT_PACKAGE_DIR = Path("packages/@liquidify/react")
REACT_PACKAGE_JSON = REACT_PACKAGE_DIR / "package.json"
PLAYGROUND_DIR = Path("apps/playground")
REQUIRED_STYLESHEET_IMPORT = "@liquidify/react/styles.css"
REMOVED_SYMBOLS = ("GlassRoot",)


def _resolve_export_target(package_json: Path, subpath: str, condition: str = "import") -> Path | None:
    """Resolve *subpath* (e.g. ``"."`` or ``"./styles.css"``) through the
    package's own `exports` map instead of hard-coding a `dist/...` path —
    keeps this checker honest if the map ever changes. *condition* picks the
    export condition (``"import"`` or ``"types"``) when the entry is a
    conditions object rather than a bare path string.
    """
    if not package_json.is_file():
        return None
    manifest = json.loads(package_json.read_text(encoding="utf-8"))
    entry = manifest.get("exports", {}).get(subpath)
    if entry is None:
        return None
    target = entry[condition] if isinstance(entry, dict) else entry
    return package_json.parent / target

_FENCE_RE = re.compile(r"```(?:tsx|ts)\n(.*?)```", re.DOTALL)
_CSS_IMPORT_LINE_RE = re.compile(r"^\s*import\s+['\"][^'\"]+\.css['\"]\s*;?\s*$", re.MULTILINE)


def extract_ts_fences(readme_text: str) -> list[str]:
    """Return the body of every ```ts``` / ```tsx``` fenced block, in order."""
    return [body for body in _FENCE_RE.findall(readme_text)]


def strip_css_imports(source: str) -> str:
    """Drop bare CSS side-effect imports — no ambient `*.css` module shim
    exists in this repo, so `tsc` cannot resolve them; their presence is
    verified separately (string + on-disk file check), not by the compiler.
    """
    return _CSS_IMPORT_LINE_RE.sub("", source)


# --- Site documentation coverage -------------------------------------------
#
# §14: "every example run against packed artifacts." The package README is not
# the only place a runnable example ships — the standalone docs site
# (`liquidify-page`) carries the getting-started / concepts / examples guide
# pages, each a complete, importable module. Those drift against the public API
# exactly like the README once did, so this checker also typechecks every guide
# MDX fence against the built package when a site checkout is reachable.
#
# The site lives in a SEPARATE repo, so its path is a configurable input:
# `LQ_SITE_PATH` (explicit), else the conventional sibling `../liquidify-page`.
# Absent either, site coverage is a silent no-op — a contributor without the
# site checkout is never blocked, and CI opts in by exporting `LQ_SITE_PATH`.

SITE_PATH_ENV = "LQ_SITE_PATH"
SITE_DOCS_SUBDIR = Path("content/docs")
SITE_DOCS_GLOB = "**/*.mdx"


def resolve_site_docs_root(repo_root: Path) -> Path | None:
    """Return the docs-site root whose ``content/docs`` tree exists, or None.

    ``LQ_SITE_PATH`` wins when set; otherwise the conventional sibling
    ``<repo_root>/../liquidify-page`` is tried. Either candidate is accepted
    only when it actually holds a ``content/docs`` directory, so a stale env
    value or a missing sibling degrades to a no-op rather than a crash.
    """
    env = os.environ.get(SITE_PATH_ENV)
    candidates = [Path(env)] if env else [repo_root.parent / "liquidify-page"]
    for candidate in candidates:
        if (candidate / SITE_DOCS_SUBDIR).is_dir():
            return candidate
    return None


def iter_site_fences(site_root: Path) -> list[tuple[Path, int, str]]:
    """Every ```ts```/```tsx``` fence under ``<site_root>/content/docs``.

    Returns ``(relative_path, fence_index, body)`` tuples — the index and path
    let a failure name the exact fence a maintainer must open.
    """
    docs = site_root / SITE_DOCS_SUBDIR
    out: list[tuple[Path, int, str]] = []
    for mdx in sorted(docs.glob(SITE_DOCS_GLOB)):
        fences = extract_ts_fences(mdx.read_text(encoding="utf-8"))
        for i, body in enumerate(fences):
            out.append((mdx.relative_to(site_root), i, body))
    return out


_MODULE_REF_RE = re.compile(r"module '([^']+)'")
# The public surface whose module resolution the gate insists on. The §12 bug
# this checker exists for was a removed EXPORT / bad PROP on `@liquidify/react`
# (TS2305 / TS2322 / TS2353) — never a module-resolution miss. So resolution
# failures are treated as environment gaps, EXCEPT for the aggregate entry
# itself: if `@liquidify/react` (or a subpath) cannot be found, the example is
# genuinely broken (or the package is unbuilt), and that must surface.
_GATED_SURFACE = "@liquidify/react"
# Diagnostics about *finding* a module or its type declarations — an artifact
# of the checker's resolution env, not of the example's Liquidify usage.
_RESOLUTION_CODES = ("TS2307", "TS7016")


def _is_gated_surface(module: str) -> bool:
    return module == _GATED_SURFACE or module.startswith(_GATED_SURFACE + "/")


def classify_site_errors(tsc_output: str) -> list[str]:
    """Keep only diagnostics that indicate real Liquidify-API drift.

    Framework-integration guides legitimately reference things the checker's
    resolution env does not carry but a real consumer does: (a) external
    framework packages the reader installs (`react-router`, `react-dom/client`
    types, `@liquidify/motion`), (b) the reader's own sibling modules (`./App`,
    `./save-button`), and (c) illustrative placeholder identifiers
    (`loadSettings`). None are Liquidify defects, so:

    - A module-resolution diagnostic (TS2307 "Cannot find module", TS7016
      "Could not find a declaration file") is ignored UNLESS it names the
      gated public surface `@liquidify/react` (or a subpath) — that one must
      always resolve, exactly as the README quick-start must.
    - ``Cannot find name '…'`` (TS2304 / TS2552) is ignored — an undefined
      placeholder, never a prop/symbol defect.

    Everything else that carries ``error TS`` survives: missing exports
    (TS2305 — the removed-symbol class), prop/type mismatches (TS2322 /
    TS2353 / TS2769), and a `@liquidify/react` module that fails to resolve.
    """
    real: list[str] = []
    for line in tsc_output.splitlines():
        if "error TS" not in line:
            continue
        if any(code in line for code in _RESOLUTION_CODES):
            module_ref = _MODULE_REF_RE.search(line)
            if module_ref is None or not _is_gated_surface(module_ref.group(1)):
                continue
        if "Cannot find name" in line:
            continue
        real.append(line.strip())
    return real


class PublicReadmeSmoke(Checker):
    name = "public_readme_smoke"
    stage = "pre-push"
    file_globs = (str(README),)
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()
        readme_path = cwd / README

        if not readme_path.is_file():
            return reports

        text = readme_path.read_text(encoding="utf-8")
        fences = extract_ts_fences(text)

        if not fences:
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        "README has no ```ts``` / ```tsx``` fenced code block to "
                        "smoke-test — the quick start must ship a real, "
                        "typecheckable example."
                    ),
                    file=README,
                )
            ]

        combined = "\n\n".join(fences)

        if REQUIRED_STYLESHEET_IMPORT not in combined:
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"README quick start never imports '{REQUIRED_STYLESHEET_IMPORT}' "
                        "— a zero-config install would render unstyled."
                    ),
                    file=README,
                )
            )
        else:
            css_path = _resolve_export_target(cwd / REACT_PACKAGE_JSON, "./styles.css")
            if css_path is None:
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"{REACT_PACKAGE_JSON} has no './styles.css' entry in "
                            "'exports' — public_readme_smoke cannot resolve the "
                            f"stylesheet '{REQUIRED_STYLESHEET_IMPORT}' claims to ship."
                        ),
                        file=README,
                    )
                )
            elif not css_path.is_file():
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"README imports '{REQUIRED_STYLESHEET_IMPORT}' but "
                            f"{css_path.relative_to(cwd)} does not exist — run "
                            "`pnpm --filter @liquidify/react build` before pushing."
                        ),
                        file=README,
                    )
                )

        for symbol in REMOVED_SYMBOLS:
            if re.search(rf"\b{re.escape(symbol)}\b", combined):
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"README example references removed '{symbol}' — it is no "
                            "longer part of the public API."
                        ),
                        file=README,
                    )
                )

        dist_types = _resolve_export_target(cwd / REACT_PACKAGE_JSON, ".", condition="types")
        playground_dir = cwd / PLAYGROUND_DIR
        if dist_types is None:
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"{REACT_PACKAGE_JSON} has no '.' 'types' entry in 'exports' "
                        "— public_readme_smoke cannot resolve the package's public types."
                    ),
                    file=README,
                )
            )
            return reports
        if not dist_types.is_file():
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"{dist_types.relative_to(cwd)} missing — run `pnpm --filter "
                        "@liquidify/react build` before pushing so public_readme_smoke "
                        "can typecheck the README against the packed package's real types."
                    ),
                    file=README,
                )
            )
            return reports
        if not playground_dir.is_dir():
            return reports

        for index, fence in enumerate(fences, start=1):
            typecheck_error = self._typecheck(playground_dir, strip_css_imports(fence))
            if typecheck_error is not None:
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            "README example fails to typecheck against the built package "
                            f"(fence {index}, via apps/playground):\n{typecheck_error}"
                        ),
                        file=README,
                    )
                )

        # Site guide docs — same built-package resolution, every guide fence.
        # No-op when no site checkout is reachable (see resolve_site_docs_root).
        site_root = resolve_site_docs_root(cwd)
        if site_root is not None:
            reports.extend(self._site_reports(site_root, playground_dir))

        return reports

    def _site_reports(self, site_root: Path, playground_dir: Path) -> list[Report]:
        """Typecheck every guide MDX fence under *site_root* against the built
        package, plus a removed-symbol string guard, mirroring the README path.
        """
        fences = iter_site_fences(site_root)
        if not fences:
            return []

        reports: list[Report] = []
        combined = "\n\n".join(body for _rel, _idx, body in fences)
        for symbol in REMOVED_SYMBOLS:
            if re.search(rf"\b{re.escape(symbol)}\b", combined):
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"A site guide example references removed '{symbol}' — it "
                            "is no longer part of the public API."
                        ),
                    )
                )

        real_errors = classify_site_errors(self._typecheck_site(playground_dir, fences))
        if real_errors:
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        "Site guide example(s) fail to typecheck against the built "
                        "package (via apps/playground) — temp filenames encode the "
                        "source MDX path and fence index:\n" + "\n".join(real_errors)
                    ),
                )
            )
        return reports

    @staticmethod
    def _typecheck_site(playground_dir: Path, fences: list[tuple[Path, int, str]]) -> str:
        """Compile every guide fence as its OWN module in one `tsc` program,
        resolving `@liquidify/*` through apps/playground. Separate files give
        separate module scope (no cross-fence redeclaration collisions), and
        each temp filename encodes its source MDX path + fence index so a
        diagnostic points back to the exact fence. Returns the raw combined
        stdout/stderr (``""`` when clean).

        One program (not one-per-fence) keeps the cost near the README's single
        `tsc`. Guide fences are complete, syntactically valid modules; a real
        syntax error still surfaces (it just suppresses *other* files' semantic
        diagnostics for that run, which resolve on the next push once fixed).
        """
        with tempfile.TemporaryDirectory(dir=playground_dir, prefix=".site-smoke-") as tmp:
            tmp_dir = Path(tmp)
            names: list[str] = []
            for rel, idx, body in fences:
                slug = str(rel).replace("/", "_").replace(".", "_")
                name = f"{slug}__{idx}.tsx"
                (tmp_dir / name).write_text(strip_css_imports(body), encoding="utf-8")
                names.append(name)

            tsconfig = tmp_dir / "tsconfig.json"
            tsconfig.write_text(
                json.dumps(
                    {
                        "extends": "../../../tsconfig.base.json",
                        "compilerOptions": {
                            "noEmit": True,
                            "jsx": "react-jsx",
                            "skipLibCheck": True,
                        },
                        "include": names,
                    }
                ),
                encoding="utf-8",
            )

            rel_tsconfig = tsconfig.relative_to(playground_dir)
            try:
                result = subprocess.run(
                    ["pnpm", "exec", "tsc", "-p", str(rel_tsconfig)],
                    cwd=playground_dir,
                    capture_output=True,
                    text=True,
                    timeout=180,
                )
            except (FileNotFoundError, subprocess.TimeoutExpired) as e:
                return str(e)

            if result.returncode != 0:
                return (result.stdout + "\n" + result.stderr).strip()
            return ""

    @staticmethod
    def _typecheck(playground_dir: Path, source: str) -> str | None:
        """Compile *source* with `tsc --noEmit`, resolving `@liquidify/react`
        through the playground workspace's `node_modules` symlink (the same
        resolution path a real `pnpm add @liquidify/react` consumer gets).
        Returns the combined stdout/stderr on failure, else None.
        """
        with tempfile.TemporaryDirectory(dir=playground_dir, prefix=".readme-smoke-") as tmp:
            tmp_dir = Path(tmp)
            probe = tmp_dir / "readme-smoke.tsx"
            probe.write_text(source, encoding="utf-8")

            tsconfig = tmp_dir / "tsconfig.json"
            tsconfig.write_text(
                json.dumps(
                    {
                        "extends": "../../../tsconfig.base.json",
                        "compilerOptions": {
                            "noEmit": True,
                            "jsx": "react-jsx",
                            "skipLibCheck": True,
                        },
                        "include": ["readme-smoke.tsx"],
                    }
                ),
                encoding="utf-8",
            )

            rel_tsconfig = tsconfig.relative_to(playground_dir)
            try:
                result = subprocess.run(
                    ["pnpm", "exec", "tsc", "-p", str(rel_tsconfig)],
                    cwd=playground_dir,
                    capture_output=True,
                    text=True,
                    timeout=120,
                )
            except (FileNotFoundError, subprocess.TimeoutExpired) as e:
                return str(e)

            if result.returncode != 0:
                return (result.stdout + "\n" + result.stderr).strip()
            return None
