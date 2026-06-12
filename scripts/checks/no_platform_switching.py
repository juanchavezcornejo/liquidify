"""LQ-531 · checker: no_platform_switching.py

iOS-only engine (ADR-0016). The engine supports a single platform (iOS); the
old iOS/iPadOS/macOS variant switch is gone. Ban the platform-switching
vocabulary in engine source and codegen so a contributor cannot reintroduce
a `data-platform` read/selector, a per-platform token lookup table, or the
per-platform token type.

Scope: `packages/*/src/**` and `scripts/codegen/**`, excluding test / spec /
fixture files (which may legitimately reference the vocabulary to assert its
absence). Banned substrings (any non-test text file in scope):
  * ``data-platform``  — the removed document-root variant attribute
  * ``_BY_PLATFORM``   — ENGINE_TOKENS_BY_PLATFORM / MATERIAL_TOKENS_BY_PLATFORM
  * ``TokenPlatform``  — EngineTokenPlatform / MaterialTokenPlatform types

Preventive-green after the cut; fires at touch-time so it lands in the same PR
as the removal. The token *source files* under
`packages/@liquidify/tokens/src/raw/{macos,ipados}/**` are JSON data, not in
scope, and stay on disk (archived) per ADR-0016.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

TEXT_EXTS = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css")

BANNED: tuple[tuple[str, str], ...] = (
    ("data-platform", "the document-root platform attribute is removed (iOS only)"),
    ("_BY_PLATFORM", "per-platform token lookup tables are removed (iOS only)"),
    ("TokenPlatform", "the per-platform token type is removed (iOS only)"),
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


class NoPlatformSwitching(Checker):
    name = "no_platform_switching"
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
                            f'"{needle}" is banned — {why} (ADR-0016).',
                            file=posix,
                            line=lineno,
                            severity="error",
                        )

        return report
