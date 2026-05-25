"""no_raw_css_units.py — ADR-0003 enforcement (LQ-320).

Denies raw px/em/pt values, raw colors, Tailwind utilities, and inline
style in ``packages/*/src/**``. Resolves suggestions against
``packages/@liquidify/tokens/build/web/macos/tokens.json`` so errors
name the closest token.

Allow-list (ADR-0003 § Allow-list of paths):
  - ``packages/@liquidify/tokens/src/raw/**``
  - ``packages/@liquidify/tokens/src/transforms/**``
  - ``apps/playground/**``, ``apps/docs/**``
  - ``tests/**/__fixtures__/**``
  - ``*.test.tsx``, ``*.test.ts``, ``*.stories.tsx``
  - ``__screenshots__/**``
"""

import json
import re
from fnmatch import fnmatch
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

RAW_PX_RE = re.compile(r'\b(\d+(?:\.\d+)?)\s*px\b', re.IGNORECASE)
RAW_EM_RE = re.compile(r'\b(\d+(?:\.\d+)?)\s*em\b', re.IGNORECASE)
RAW_PT_RE = re.compile(r'\b(\d+(?:\.\d+)?)\s*pt\b', re.IGNORECASE)
RAW_COLOR_RE = re.compile(
    r'(?:#[0-9a-fA-F]{3,8}\b|'
    r'\brgba?\s*\([^)]+\)|'
    r'\bhsla?\s*\([^)]+\)|'
    r'\boklch\s*\([^)]+\))',
    re.IGNORECASE,
)
TAILWIND_RE = re.compile(r'\b(tw-|@apply\b|theme\(|config\(\'|tailwind)', re.IGNORECASE)
INLINE_STYLE_RE = re.compile(r'\bstyle\s*=\s*\{', re.IGNORECASE)

ALLOW_GLOBS = [
    'packages/@liquidify/tokens/src/raw/**',
    'packages/@liquidify/tokens/src/transforms/**',
    'apps/playground/**',
    'apps/docs/**',
    '**/__fixtures__/**',
    '*.test.tsx',
    '*.test.ts',
    '*.stories.tsx',
    '**/__screenshots__/**',
]

FILE_GLOBS = (
    'packages/*/src/**/*.ts',
    'packages/*/src/**/*.tsx',
    'packages/*/src/**/*.css',
)

TOKEN_CATEGORIES = [
    'space', 'radius', 'font-size', 'line-height', 'letter-spacing',
    'font-weight', 'color', 'shadow', 'duration', 'easing',
    'z', 'bp', 'hit-target',
]


_TOKEN_CACHE: dict[str, dict[str, str]] | None = None


def _load_tokens() -> dict[str, dict[str, str]]:
    """Load tokens from build/web/tokens.json, keyed by category (cached)."""
    global _TOKEN_CACHE
    if _TOKEN_CACHE is not None:
        return _TOKEN_CACHE
    tokens_path = Path(
        'packages/@liquidify/tokens/build/web/macos/tokens.json'
    )
    if not tokens_path.exists():
        _TOKEN_CACHE = {}
        return {}
    try:
        data = json.loads(tokens_path.read_text())
        result: dict[str, dict[str, str]] = {}
        for cat, entries in data.items():
            if isinstance(entries, dict):
                result[cat] = {k: str(v) if not isinstance(v, str) else v
                               for k, v in entries.items()}
        _TOKEN_CACHE = result
        return result
    except (json.JSONDecodeError, OSError):
        _TOKEN_CACHE = {}
        return {}


def _suggest_token(value: str) -> str | None:
    """Suggest the closest ``--lq-*`` token for a raw value."""
    tokens = _load_tokens()
    if not tokens:
        return None

    num_match = re.match(r'^(\d+(?:\.\d+)?)', value)
    if num_match:
        n = float(num_match.group(1))
        # Token values are in rem (after pt→rem build); convert px to rem for comparison.
        n_rem = n / 16.0
        for cat in ('space', 'radius', 'font-size', 'bp', 'hit-target'):
            cat_tokens = tokens.get(cat, {})
            for key, val in cat_tokens.items():
                val_clean = val.replace('rem', '').replace('px', '')
                try:
                    if abs(float(val_clean) - n_rem) < 0.001:
                        return f'var(--lq-{cat}-{key})'
                except ValueError:
                    continue

    if re.match(r'^#[0-9a-fA-F]{3,8}$', value):
        color_tokens = tokens.get('color', {})
        for key, val in color_tokens.items():
            if val.lower() == value.lower():
                return f'var(--lq-color-{key})'

    return None


class NoRawCssUnits(Checker):
    name = 'no_raw_css_units'
    file_globs = FILE_GLOBS
    stage = 'pre-commit'

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []

        for fpath in files:
            fstr = str(fpath)
            if any(fnmatch(fstr, g) for g in ALLOW_GLOBS):
                continue

            try:
                content = fpath.read_text(errors='replace')
            except OSError:
                continue

            for lineno, line in enumerate(content.splitlines(), start=1):
                self._check_line(reports, fpath, lineno, line)

        return reports

    def _check_line(self, reports: list[Report], fpath: Path,
                    lineno: int, line: str):
        for m in RAW_PX_RE.finditer(line):
            val = m.group(1) + 'px'
            suggestion = _suggest_token(m.group(1))
            hint = f'Did you mean {suggestion}?' if suggestion else 'Use a var(--lq-*) token instead'
            reports.append(Report(
                checker=self.name,
                severity='error',
                message=f'Raw px value "{val}" is forbidden (ADR-0003)',
                file=fpath,
                line=lineno,
                fix=hint,
            ))

        for m in RAW_EM_RE.finditer(line):
            val = m.group(1) + 'em'
            reports.append(Report(
                checker=self.name,
                severity='error',
                message=f'Raw em value "{val}" is forbidden — em is banned (ADR-0003)',
                file=fpath,
                line=lineno,
                fix='Use a var(--lq-*) token with rem instead',
            ))

        for m in RAW_PT_RE.finditer(line):
            val = m.group(1) + 'pt'
            reports.append(Report(
                checker=self.name,
                severity='error',
                message=f'Raw pt value "{val}" is forbidden — pt is source-only (ADR-0003)',
                file=fpath,
                line=lineno,
                fix='Use a var(--lq-*) token (pt→rem conversion is automatic at build time)',
            ))

        for m in RAW_COLOR_RE.finditer(line):
            val = m.group(0)
            suggestion = _suggest_token(val)
            hint = f'Did you mean {suggestion}?' if suggestion else 'Define a --lq-color-* token instead'
            reports.append(Report(
                checker=self.name,
                severity='error',
                message=f'Raw color value "{val}" is forbidden — tokens-only (ADR-0003)',
                file=fpath,
                line=lineno,
                fix=hint,
            ))

        if TAILWIND_RE.search(line):
            reports.append(Report(
                checker=self.name,
                severity='error',
                message='Tailwind utility or directive detected — not a runtime dep (ADR-0003)',
                file=fpath,
                line=lineno,
                fix='Use var(--lq-*) tokens and CSS modules instead',
            ))

        if INLINE_STYLE_RE.search(line):
            reports.append(Report(
                checker=self.name,
                severity='error',
                message='Inline style={{}} detected — banned except for setting var(--lq-*) props (ADR-0003)',
                file=fpath,
                line=lineno,
                fix='Move styles to a CSS module or use a token-prop component API',
            ))
