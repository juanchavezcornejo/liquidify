"""no_raw_css_time_values.py — §12 gate table (LQ-audit, token_economy adjacent).

ADR-0003 (tokens-only) already denies raw px/em/pt lengths and raw colors
(``no_raw_css_units.py``) but never closed the equivalent hole for CSS TIME
values — ``transition-duration: 350ms``, ``animation-delay: 500ms``,
``--lq-progress-spinner-period: 1s`` all currently slip through as raw
literals instead of ``var(--lq-duration-*)`` tokens, even though the
duration/easing token category already exists (``no_raw_css_units.py``'s
``TOKEN_CATEGORIES`` already lists ``duration``/``easing`` — no checker
enforced it for time values specifically). This checker denies raw ``s``/
``ms`` time literals in ``packages/*/src/**`` CSS/TS/TSX, the same tokens-
only-lengths rule extended to timing.

Zero is exempt (``0s`` / ``0ms``, and ``var(--lq-*, 0ms)`` fallbacks) for the
same reason ``no_raw_css_units`` exempts ``0px`` fallbacks — a literal
"no time" needs no token.
"""

import re
from fnmatch import fnmatch
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks.no_raw_css_units import ALLOW_GLOBS, _load_tokens, _strip_block_comments
from scripts.lib.report import Report

# `ms` first (more specific) so a `350ms` value is not also mis-flagged by
# the bare-`s` pattern eating "m" as a word boundary followed by "s".
RAW_MS_RE = re.compile(r'\b(\d+(?:\.\d+)?)\s*ms\b', re.IGNORECASE)
RAW_S_RE = re.compile(r'(?<![\w.])(\d+(?:\.\d+)?)s\b', re.IGNORECASE)

# `var(--lq-*, 0s)` / `var(--lq-*, 0ms)` zero fallback — same carve-out shape
# as no_raw_css_units's px fallback.
VAR_ZERO_TIME_FALLBACK_RE = re.compile(
    r'var\(\s*--lq-[\w-]+\s*,\s*0(?:ms|s)?\s*\)', re.IGNORECASE,
)

# A `//` line comment opener: start-of-line or whitespace before the slashes,
# so "https://…" inside a string never matches.
LINE_COMMENT_RE = re.compile(r'(?:^|(?<=\s))//')

FILE_GLOBS = (
    'packages/*/src/*.ts',
    'packages/*/src/*.tsx',
    'packages/*/src/*.css',
    'packages/*/src/**/*.ts',
    'packages/*/src/**/*.tsx',
    'packages/*/src/**/*.css',
)


def _zero_fallback_spans(line: str) -> list[tuple[int, int]]:
    return [(m.start(), m.end()) for m in VAR_ZERO_TIME_FALLBACK_RE.finditer(line)]


def _suggest_duration_token(value_ms: float) -> str | None:
    tokens = _load_tokens()
    duration_tokens = tokens.get('duration', {})
    for key, val in duration_tokens.items():
        val_clean = val.strip().lower()
        try:
            if val_clean.endswith('ms'):
                token_ms = float(val_clean[:-2])
            elif val_clean.endswith('s'):
                token_ms = float(val_clean[:-1]) * 1000
            else:
                token_ms = float(val_clean)
        except ValueError:
            continue
        if abs(token_ms - value_ms) < 0.5:
            return f'var(--lq-duration-{key})'
    return None


class NoRawCssTimeValues(Checker):
    name = 'no_raw_css_time_values'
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
            content = _strip_block_comments(content)
            is_script = fpath.suffix in ('.ts', '.tsx')
            for lineno, line in enumerate(content.splitlines(), start=1):
                # Prose in // line comments (e.g. "≈ 300–360ms" describing a
                # spring feel) is not a CSS time value — strip it in TS/TSX.
                # `\s//` avoids cutting protocol-relative strings ("https://").
                if is_script:
                    line = LINE_COMMENT_RE.split(line, maxsplit=1)[0]
                self._check_line(reports, fpath, lineno, line)
        return reports

    def _check_line(self, reports: list[Report], fpath: Path, lineno: int, line: str) -> None:
        zero_fallbacks = _zero_fallback_spans(line)
        claimed_spans: list[tuple[int, int]] = []

        for m in RAW_MS_RE.finditer(line):
            if any(s <= m.start() < e for s, e in zero_fallbacks):
                continue
            n = float(m.group(1))
            if n == 0:
                claimed_spans.append((m.start(), m.end()))
                continue
            claimed_spans.append((m.start(), m.end()))
            suggestion = _suggest_duration_token(n)
            hint = f'Did you mean {suggestion}?' if suggestion else 'Use a var(--lq-duration-*) token instead'
            reports.append(Report(
                checker=self.name,
                severity='error',
                message=f'Raw ms value "{m.group(1)}ms" is forbidden — timing must come from tokens (ADR-0003)',
                file=fpath,
                line=lineno,
                fix=hint,
            ))

        for m in RAW_S_RE.finditer(line):
            if any(s <= m.start() < e for s, e in claimed_spans):
                continue
            if any(s <= m.start() < e for s, e in zero_fallbacks):
                continue
            n = float(m.group(1))
            if n == 0:
                continue
            suggestion = _suggest_duration_token(n * 1000)
            hint = f'Did you mean {suggestion}?' if suggestion else 'Use a var(--lq-duration-*) token instead'
            reports.append(Report(
                checker=self.name,
                severity='error',
                message=f'Raw s value "{m.group(1)}s" is forbidden — timing must come from tokens (ADR-0003)',
                file=fpath,
                line=lineno,
                fix=hint,
            ))
