"""LQ-519 · checker: provider_surface.py (ADR-0013)

The public provider surface is exactly three components (§24.4, D7):
``<Theme>`` (scheme) · ``<Material>`` (glass default + filter-host mount) ·
``<Backdrop>`` (volatility/perf scope). The era-one ``GlassRoot`` and the
§05 ``PlatformProvider`` are removed. Ban both identifiers in package
source so the old provider model cannot creep back in.

Scope: ``packages/*/src/**``, excluding test / spec / fixture files (which
may legitimately reference the identifiers to assert their absence).
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

TEXT_EXTS = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css")

BANNED: tuple[tuple[str, str], ...] = (
    ("GlassRoot", "renamed to <Material> — the provider surface is Theme/Material/Backdrop"),
    ("PlatformProvider", "the platform-switch provider is removed (ADR-0016)"),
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
    return "packages/" in posix and "/src/" in posix


class ProviderSurface(Checker):
    name = "provider_surface"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            posix = path.as_posix()
            if path.suffix.lower() not in TEXT_EXTS:
                continue
            if not _in_scope(posix):
                continue
            try:
                text = path.read_text(encoding="utf-8")
            except (OSError, UnicodeDecodeError):
                continue
            for lineno, line in enumerate(text.splitlines(), start=1):
                for needle, why in BANNED:
                    if needle in line:
                        report.add(
                            self.name,
                            f'"{needle}" is banned — {why} (D7, ADR-0013).',
                            file=posix,
                            line=lineno,
                            severity="error",
                        )

        return report
