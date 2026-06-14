"""LQ-517 · checker: engine_css_svg_only.py (ADR-0009)

CSS/SVG only — WebGL (L4) is dropped (§04 D2). The engine refracts the live
backdrop exclusively through CSS ``backdrop-filter`` + SVG filters; a GPU
pass cannot read the backdrop without capturing it, which D1 forbids. Ban
the WebGL/GLSL vocabulary and the removed ``layers/l4/`` path so the pass
cannot be reintroduced.

Scope: ``packages/*/src/**`` and ``scripts/codegen/**``, excluding test /
spec / fixture files (which may legitimately reference the vocabulary to
assert its absence).

Banned by *path* (no content read needed):
  * any path containing ``layers/l4/``
  * any ``*.glsl`` file

Banned by *content* (case-insensitive substrings):
  * ``webgl`` — context requests, type names, probe caches
  * ``glsl``  — shader-source builders
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

TEXT_EXTS = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css")

BANNED_SUBSTRINGS: tuple[tuple[str, str], ...] = (
    ("webgl", "the WebGL (L4) pass is removed — CSS/SVG only (D2)"),
    ("glsl", "GPU shader sources are removed — CSS/SVG only (D2)"),
)


def _is_test_file(posix: str) -> bool:
    name = posix.rsplit("/", 1)[-1]
    return (
        name.endswith((".test.ts", ".test.tsx", ".spec.ts", ".spec.tsx", ".e2e.spec.ts"))
        or "/__tests__/" in posix
        or "/__fixtures__/" in posix
    )


def _in_scope(posix: str) -> bool:
    if _is_test_file(posix):
        return False
    if "scripts/codegen/" in posix:
        return True
    return "packages/" in posix and "/src/" in posix


class EngineCssSvgOnly(Checker):
    name = "engine_css_svg_only"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            posix = path.as_posix()
            if not _in_scope(posix):
                continue

            if "layers/l4/" in posix:
                report.add(
                    self.name,
                    "the layers/l4/ WebGL pass is removed — CSS/SVG only (D2, ADR-0009).",
                    file=posix,
                    severity="error",
                )
                continue
            if path.suffix.lower() == ".glsl":
                report.add(
                    self.name,
                    "GLSL shader files are banned — CSS/SVG only (D2, ADR-0009).",
                    file=posix,
                    severity="error",
                )
                continue

            if path.suffix.lower() not in TEXT_EXTS:
                continue
            try:
                text = path.read_text(encoding="utf-8")
            except (OSError, UnicodeDecodeError):
                continue
            for lineno, line in enumerate(text.splitlines(), start=1):
                lowered = line.lower()
                for needle, why in BANNED_SUBSTRINGS:
                    if needle in lowered:
                        report.add(
                            self.name,
                            f'"{needle}" is banned — {why} (ADR-0009).',
                            file=posix,
                            line=lineno,
                            severity="error",
                        )

        return report
