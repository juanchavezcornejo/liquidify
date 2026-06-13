"""LQ-519 · checker: backdrop_prop_guard.py (§24.4)

``<Backdrop>`` is a performance/volatility scope, **not** a background
renderer (§24.4 rule). There is no ``<Backdrop src=…>``: the provider
declares how volatile the backdrop *behind* the glass is; it never paints
one. Ban ``src``/``source`` props on a ``<Backdrop`` JSX open tag so the
misread cannot ship.

Scope: ``packages/*/src/**`` and ``apps/*/src/**`` TSX/JSX, excluding test /
spec / fixture files. The open tag is matched across lines (multi-line
props), so the guard cannot be dodged by formatting.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

JSX_EXTS = (".tsx", ".jsx")

# A <Backdrop …> open tag, non-greedy to its closing ">" across lines.
OPEN_TAG = re.compile(r"<Backdrop\b[^>]*>", re.DOTALL)
BANNED_PROP = re.compile(r"\b(src|source)\s*=")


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
    in_packages = "packages/" in posix and "/src/" in posix
    in_apps = "apps/" in posix and "/src/" in posix
    return in_packages or in_apps


class BackdropPropGuard(Checker):
    name = "backdrop_prop_guard"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            posix = path.as_posix()
            if path.suffix.lower() not in JSX_EXTS:
                continue
            if not _in_scope(posix):
                continue
            try:
                text = path.read_text(encoding="utf-8")
            except (OSError, UnicodeDecodeError):
                continue
            for match in OPEN_TAG.finditer(text):
                if BANNED_PROP.search(match.group(0)):
                    lineno = text.count("\n", 0, match.start()) + 1
                    report.add(
                        self.name,
                        "<Backdrop> is a perf scope, not a background renderer — "
                        "it takes no src/source prop (§24.4). Declare volatility "
                        'via type="static|low|high" and paint the backdrop as '
                        "ordinary DOM behind the glass.",
                        file=posix,
                        line=lineno,
                        severity="error",
                    )

        return report
