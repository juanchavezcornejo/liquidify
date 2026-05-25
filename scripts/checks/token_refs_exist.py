"""token_refs_exist.py — verify var(--lq-*) references resolve (LQ-321).

Scans ``packages/*/src/**`` for ``var(--lq-<category>-<key>)``
references and validates each against the token manifest at
``packages/@liquidify/tokens/build/web/tokens.json``.
"""

import json
import re
from fnmatch import fnmatch
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

TOKEN_REF_RE = re.compile(r'var\(--lq-([a-z][a-z0-9-]*)-([a-z][a-z0-9-]*)\)', re.IGNORECASE)

FILE_GLOBS = (
    'packages/*/src/**/*.ts',
    'packages/*/src/**/*.tsx',
    'packages/*/src/**/*.css',
)

ALLOW_GLOBS = [
    'packages/@liquidify/tokens/src/raw/**',
    '*.test.tsx',
    '*.stories.tsx',
]


_TOKEN_KEYS_CACHE: set[str] | None = None


def _load_token_keys() -> set[str]:
    """Return the set of all ``--lq-<category>-<key>`` token names (cached)."""
    global _TOKEN_KEYS_CACHE
    if _TOKEN_KEYS_CACHE is not None:
        return _TOKEN_KEYS_CACHE
    tokens_path = Path(
        'packages/@liquidify/tokens/build/web/tokens.json'
    )
    if not tokens_path.exists():
        _TOKEN_KEYS_CACHE = set()
        return set()
    try:
        data = json.loads(tokens_path.read_text())
        keys: set[str] = set()
        for cat, entries in data.items():
            if isinstance(entries, dict):
                for key in entries:
                    keys.add(f'--lq-{cat}-{key}')
        _TOKEN_KEYS_CACHE = keys
        return keys
    except (json.JSONDecodeError, OSError):
        _TOKEN_KEYS_CACHE = set()
        return set()


class TokenRefsExist(Checker):
    name = 'token_refs_exist'
    file_globs = FILE_GLOBS
    stage = 'pre-commit'

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        token_keys = _load_token_keys()

        if not token_keys:
            return reports

        for fpath in files:
            fstr = str(fpath)
            if any(fnmatch(fstr, g) for g in ALLOW_GLOBS):
                continue

            try:
                content = fpath.read_text(errors='replace')
            except OSError:
                continue

            lower_keys = {k.lower() for k in token_keys}
            for lineno, line in enumerate(content.splitlines(), start=1):
                for m in TOKEN_REF_RE.finditer(line):
                    full_ref = m.group(0)
                    css_var = f'--lq-{m.group(1)}-{m.group(2)}'.lower()
                    if css_var not in lower_keys:
                        reports.append(Report(
                            checker=self.name,
                            severity='error',
                            message=f'Token reference "{full_ref}" does not resolve — not found in tokens.json',
                            file=fpath,
                            line=lineno,
                            fix=f'Verify the token exists in packages/@liquidify/tokens/src/raw/ and rebuild',
                        ))

        return reports
