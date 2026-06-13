"""LQ-520 · checker: no_capture.py (ADR-0011, D1)

No capture, ever (§24 D1). The engine never snapshots, rasterizes, or
streams the page behind the glass — refraction rides CSS `backdrop-filter`,
which samples the live backdrop for free. Ban the backdrop-capture APIs in
package source so a contributor cannot reintroduce a screenshot path (the
only way WebGL could refract live DOM, which D2 also forbids).

Preventive — green on the current tree (0 hits today); fires at touch-time
so any future capture lands red in the same PR.

Scope: ``packages/*/src/**``, excluding test / spec / fixture files.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

TEXT_EXTS = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs")

BANNED: tuple[tuple[str, str], ...] = (
    ("getDisplayMedia", "screen capture of the backdrop is forbidden"),
    ("html2canvas", "DOM rasterization is forbidden"),
    ("toDataURL", "canvas snapshotting is forbidden"),
    ("captureStream", "element stream capture is forbidden"),
    ("OffscreenCanvas", "offscreen rasterization is forbidden"),
    ('getContext("2d")', "2d canvas rasterization is forbidden"),
    ("getContext('2d')", "2d canvas rasterization is forbidden"),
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


class NoCapture(Checker):
    name = "no_capture"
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
                            f'"{needle}" is banned — {why} (D1, ADR-0011).',
                            file=posix,
                            line=lineno,
                            severity="error",
                        )

        return report
