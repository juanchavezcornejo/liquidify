"""LQ-518 · checker: material_scale.py (ADR-0012)

The material scale is ``frosted · regular · clear`` (§24 D6). The era-one
``interactive`` value is removed: its only delta was live pointer specular,
now a cross-cutting surface-light behaviour (§24.10), and ``frosted`` takes
its slot as the accessible tier. Ban the *quoted* ``interactive`` enum value
in engine source so the old scale cannot creep back into the
``data-glass-material`` cascade, the token codegen, or the ``GlassMaterial``
union. The unquoted English word stays usable in prose/comments.

Scope: ``packages/*/src/**`` and ``scripts/codegen/**``, excluding test /
spec / fixture files (which may legitimately reference the value to assert
its absence).
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

TEXT_EXTS = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css", ".json")

QUOTED_INTERACTIVE = re.compile(r"""['"]interactive['"]""")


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


class MaterialScale(Checker):
    name = "material_scale"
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
                if QUOTED_INTERACTIVE.search(line):
                    report.add(
                        self.name,
                        'the "interactive" material is removed — the scale is '
                        "frosted · regular · clear (D6, ADR-0012).",
                        file=posix,
                        line=lineno,
                        severity="error",
                    )

        return report
