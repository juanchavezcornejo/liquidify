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
from scripts.checks.no_raw_css_units import _strip_block_comments
from scripts.lib.report import Report

TOKEN_REF_RE = re.compile(r'var\(--lq-([a-z][a-z0-9-]*)-([a-z][a-z0-9-]*)\)', re.IGNORECASE)

# Custom-property DEFINITIONS (``  --lq-slider-rest-x:``). A bare ``var(--lq-x)``
# reference also resolves when ``--lq-x`` is a component-local custom property
# declared in the same file (e.g. ``styles.css`` defines and uses
# ``--lq-slider-rest-x`` / ``--lq-segmented-bloom-w``) — those are runtime vars,
# not design tokens, so they are absent from tokens.json yet resolve at paint.
# Leading-whitespace anchor (as in the material-tokens collection) so a value
# reference is never mistaken for a definition.
CSS_PROP_DEF_RE = re.compile(r'^\s*(--lq-[a-z][a-z0-9-]*)\s*:', re.IGNORECASE | re.MULTILINE)

# Direct-in-src globs (``src/*.css``) are listed alongside the nested
# (``src/**/*.css``) form: fnmatch's ``**/`` requires ≥1 intermediate dir, so
# the shared ``src/styles.css`` would otherwise go unscanned (A1 / F-4).
FILE_GLOBS = (
    'packages/*/src/*.ts',
    'packages/*/src/*.tsx',
    'packages/*/src/*.css',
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
    keys: set[str] = set()
    if tokens_path.exists():
        try:
            data = json.loads(tokens_path.read_text())
            for cat, entries in data.items():
                if isinstance(entries, dict):
                    for key in entries:
                        keys.add(f'--lq-{cat}-{key}')
        except (json.JSONDecodeError, OSError):
            pass

    # Load the generated material tokens (--lq-glass-material-*) from the tracked
    # CSS codegen artefact. Match only declarations (leading whitespace + name +
    # colon) so comments and value references are not mistaken for definitions.
    css_prop_re = re.compile(r'^\s*(--lq-[a-z][a-z0-9-]*)\s*:', re.MULTILINE)
    material_tokens_css = Path(
        'packages/@liquidify/glass/src/layers/generated/'
        'material-tokens.generated.css'
    )
    if material_tokens_css.exists():
        try:
            for m in css_prop_re.finditer(material_tokens_css.read_text()):
                keys.add(m.group(1))
        except OSError:
            pass

    # Load the system-colour palette (--lq-color-system-<hue>-{default,ic}-{light,
    # dark}). It lives in the generated system-color-classes.css, which is a
    # gitignored build artefact absent in a fresh CI checkout — so read the NAMES
    # from the tracked codegen SOURCE instead (scripts/codegen/
    # system-color-classes.mjs reads this same file). DTCG shape:
    # ``{"color": {"system-blue-ic-light": {"$value": "#…"}, …}}``.
    system_color_src = Path(
        'packages/@liquidify/tokens/src/raw/ios/system-color.json'
    )
    if system_color_src.exists():
        try:
            data = json.loads(system_color_src.read_text())
            entries = data.get('color', {})
            if isinstance(entries, dict):
                for key in entries:
                    if not key.startswith('$'):
                        keys.add(f'--lq-color-{key}')
        except (json.JSONDecodeError, OSError):
            pass

    _TOKEN_KEYS_CACHE = keys
    return keys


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

            # Block comments are prose, not references (a /* … */ note about a
            # removed token must not flag as "unresolved"). Strip them first —
            # the same correctness fix no_raw_css_units applies, kept in sync.
            content = _strip_block_comments(content)

            lower_keys = {k.lower() for k in token_keys}
            # Union the file's own custom-property definitions so a local var
            # referenced bare (no fallback) resolves against its declaration.
            lower_keys |= {m.group(1).lower() for m in CSS_PROP_DEF_RE.finditer(content)}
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
