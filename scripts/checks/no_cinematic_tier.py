"""LQ-517 · checker: no_cinematic_tier.py (ADR-0011)

The cinematic tier is removed with the WebGL (L4) pass (§24 D2). The v2
engine has no tier negotiation: every surface renders the CSS/SVG stack,
modulated only by the ``material`` scale and the ``<Backdrop>`` volatility
scope. Ban the dropped tier vocabulary so it cannot creep back in.

Scope: ``packages/*/src/**`` and ``scripts/codegen/**``, excluding test /
spec / fixture files (which may legitimately reference the vocabulary to
assert its absence). Banned substrings:
  * ``cinematic``           — the removed opt-in tier
  * ``tier-negotiation``    — the removed negotiator module
  * ``data-tier``           — the removed surface attribute
  * ``detectCapabilities``  — the removed WebGL probe
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

TEXT_EXTS = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css")

BANNED: tuple[tuple[str, str], ...] = (
    ("cinematic", "the cinematic tier is removed with the L4 pass"),
    ("tier-negotiation", "tier negotiation is removed — no tiers in v2"),
    ("data-tier", "the surface tier attribute is removed"),
    ("detectCapabilities", "the WebGL capability probe is removed"),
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


class NoCinematicTier(Checker):
    name = "no_cinematic_tier"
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
                            f'"{needle}" is banned — {why} (D2, ADR-0011).',
                            file=posix,
                            line=lineno,
                            severity="error",
                        )

        return report
