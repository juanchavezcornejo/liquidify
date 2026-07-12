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

Stage: pre-push — building the package and shelling out to `tsc` is too slow
for pre-commit, and README drift only matters once work leaves the branch.
"""

import json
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

        typecheck_error = self._typecheck(playground_dir, strip_css_imports(combined))
        if typecheck_error is not None:
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        "README example fails to typecheck against the built package "
                        f"(via apps/playground):\n{typecheck_error}"
                    ),
                    file=README,
                )
            )

        return reports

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
