"""LQ-520 · checker: use_client_preserved.py (ADR-0015, D5)

Pure npm distribution must be RSC-safe (§24.12): a module that uses
client-only React features has to carry the ``"use client"`` directive so
the bundler (tsup/rollup) preserves the client boundary and the package
imports cleanly into a React Server Components tree. Enforce that any
package source file using a client-only hook / API begins with the
directive, *before* any import (the directive is inert if it follows one).

Pure modules (layer builders, token maps, type-only files) use no client
feature and need no directive; barrels that only re-export inherit the
boundary from their leaves.

Scope: ``packages/*/src/**`` TS/TSX, excluding test / spec / fixture files.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

TS_EXTS = (".ts", ".tsx")

# Client-only React features. Word-boundary matched so `useStateMachine` or a
# substring in a comment URL does not trip it.
CLIENT_FEATURES = (
    "useState",
    "useEffect",
    "useLayoutEffect",
    "useReducer",
    "useRef",
    "useImperativeHandle",
    "useContext",
    "useSyncExternalStore",
    "createContext",
    "useGlass",
    "useGlassLight",
    "createRoot",
)
FEATURE_RE = re.compile(r"\b(" + "|".join(CLIENT_FEATURES) + r")\b")
DIRECTIVE_RE = re.compile(r"""^["']use client["'];?$""")

# Strip comments and module-specifier statements before looking for a feature,
# so a re-export barrel (`export { useGlass } from "./useGlass"`) or a TSDoc
# mention of a hook is not mistaken for a client-feature *call*.
BLOCK_COMMENT_RE = re.compile(r"/\*.*?\*/", re.DOTALL)
LINE_COMMENT_RE = re.compile(r"//[^\n]*")
IMPORT_FROM_RE = re.compile(r"\bimport\b[^;]*?\bfrom\b\s*['\"][^'\"]+['\"]", re.DOTALL)
EXPORT_FROM_RE = re.compile(r"\bexport\b[^;]*?\bfrom\b\s*['\"][^'\"]+['\"]", re.DOTALL)
BARE_IMPORT_RE = re.compile(r"\bimport\b\s*['\"][^'\"]+['\"]")


def _code_only(text: str) -> str:
    """Drop comments and import/re-export statements so only executable code
    (where a real hook call lives) remains for feature detection."""
    text = BLOCK_COMMENT_RE.sub("", text)
    text = LINE_COMMENT_RE.sub("", text)
    text = IMPORT_FROM_RE.sub("", text)
    text = EXPORT_FROM_RE.sub("", text)
    text = BARE_IMPORT_RE.sub("", text)
    return text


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


def _strip_leading_comments(lines: list[str]) -> int:
    """Index of the first significant (non-blank, non-comment) line."""
    i = 0
    in_block = False
    while i < len(lines):
        s = lines[i].strip()
        if in_block:
            if "*/" in s:
                in_block = False
            i += 1
            continue
        if s == "":
            i += 1
            continue
        if s.startswith("//"):
            i += 1
            continue
        if s.startswith("/*"):
            if "*/" not in s:
                in_block = True
            i += 1
            continue
        break
    return i


class UseClientPreserved(Checker):
    name = "use_client_preserved"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            posix = path.as_posix()
            if path.suffix.lower() not in TS_EXTS:
                continue
            if not _in_scope(posix):
                continue
            try:
                text = path.read_text(encoding="utf-8")
            except (OSError, UnicodeDecodeError):
                continue
            if not FEATURE_RE.search(_code_only(text)):
                continue
            lines = text.splitlines()
            first = _strip_leading_comments(lines)
            has_directive = first < len(lines) and DIRECTIVE_RE.match(lines[first].strip()) is not None
            if not has_directive:
                report.add(
                    self.name,
                    'client module is missing the leading `"use client"` '
                    "directive — it uses a client-only React feature but would "
                    "break a React Server Components import (D5, ADR-0015). Add "
                    '`"use client"` as the first line, before any import.',
                    file=posix,
                    line=1,
                    severity="error",
                )

        return report
