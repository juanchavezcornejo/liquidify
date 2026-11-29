"""no_raw_css_units.py — ADR-0003 enforcement (LQ-320).

Denies raw px/em/pt values, raw colors, Tailwind utilities, and inline
style in ``packages/*/src/**``. Resolves suggestions against
``packages/@liquidify/tokens/build/web/tokens.json`` so errors
name the closest token.

Allow-list (ADR-0003 § Allow-list of paths):
  - ``packages/@liquidify/tokens/src/raw/**``
  - ``packages/@liquidify/tokens/src/transforms/**``
  - ``packages/*/src/**/generated/**``
  - ``apps/playground/**``
  - ``tests/**/__fixtures__/**``
  - ``*.test.tsx``, ``*.test.ts``, ``*.stories.tsx``
  - ``__screenshots__/**``

LQ-325 follow-ups landed here:
  - F-1 inline-style false-positive: ``style={{...}}`` is exempt iff the
    object literal sets only ``'--lq-*'`` custom-property keys whose
    values are ``var(--lq-*)`` references (the single ADR-0003 carve-out).
  - F-3 property-aware suggester: the suggestion picks the category that
    matches the surrounding CSS property (``border-radius: 8px`` →
    ``var(--lq-radius-8)`` rather than ``var(--lq-space-8)``).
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
# The remaining absolute CSS length units (cm/mm/pc/in). px and pt are flagged
# above; em (relative but still banned, rem is the only relative unit allowed)
# is flagged separately. Together these close the "no absolute length unit"
# rule (ADR-0003) — every length must be a var(--lq-*) token. `in` requires a
# digit immediately abutting it and a non-word/non-dot char before the number
# so it never matches inside a word (`margin`, `inset`, `0.5in` of a token).
RAW_CM_RE = re.compile(r'\b(\d+(?:\.\d+)?)\s*cm\b', re.IGNORECASE)
RAW_MM_RE = re.compile(r'\b(\d+(?:\.\d+)?)\s*mm\b', re.IGNORECASE)
RAW_PC_RE = re.compile(r'\b(\d+(?:\.\d+)?)\s*pc\b', re.IGNORECASE)
RAW_IN_RE = re.compile(r'(?<![\w.])(\d+(?:\.\d+)?)in\b', re.IGNORECASE)
# (unit suffix, human label) for the secondary absolute-length sweep.
RAW_ABS_LEN_RES = (
    (RAW_CM_RE, "cm"),
    (RAW_MM_RE, "mm"),
    (RAW_PC_RE, "pc"),
    (RAW_IN_RE, "in"),
)
RAW_COLOR_RE = re.compile(
    r'(?:#[0-9a-fA-F]{3,8}\b|'
    r'\brgba?\s*\([^)]+\)|'
    r'\bhsla?\s*\([^)]+\)|'
    r'\boklch\s*\([^)]+\))',
    re.IGNORECASE,
)
# A3 (ADR-0003 carve-out): a ``mask-image`` / ``-webkit-mask-image`` (or the
# ``mask`` shorthand) gradient uses ``#000`` / ``#fff`` as LUMINANCE stops, not
# theme colours — only the alpha/luminance channel is read, the hue is never
# painted, so a ``--lq-color-*`` token would be semantically wrong (it is not a
# colour anyone sees). Grayscale black/white hex inside a mask declaration is
# therefore exempt; a TINTED colour on a mask line still fails (it would be a
# real colour mistake). The mask declaration is tracked across wrapped lines
# (opened by a mask property, closed by its terminating ``;``), so a stop that
# sits on a continuation line of a multi-line ``mask: radial-gradient(…)`` is
# covered too.
MASK_PROP_RE = re.compile(
    r'(?:-webkit-)?mask(?:-image|-composite|-mode|-border[\w-]*)?\s*:',
    re.IGNORECASE,
)
MASK_LUMINANCE_HEX_RE = re.compile(
    r'^#(?:0{3,4}|f{3,4}|0{6}|f{6}|0{6}ff|f{8})$', re.IGNORECASE,
)

# `tailwind(?!-preset)`: @liquidify/tokens legitimately EXPORTS a Tailwind
# preset (`export { liquidifyPreset } from "./tailwind-preset"`); the module
# path must not trip the ban on *consuming* Tailwind utilities in src.
TAILWIND_RE = re.compile(r'\b(tw-|@apply\b|theme\(|config\(\'|tailwind(?!-preset))', re.IGNORECASE)
# §6.8/§12 gate table: a bare `\b` word boundary also fires between a hyphen
# and the following word char, so a compound DOM attribute NAME like
# `data-gauge-style={variant}` (Gauge's `geometryAttrs` object-spread dodge,
# gauge.tsx ~257-267) trips the same regex as the real banned `style={{...}}`
# prop. Require `style` to be a whole, non-compound attribute — not preceded
# by a hyphen (or any other identifier char) — so `-style=` no longer matches
# while the real `style=` prop still does.
INLINE_STYLE_RE = re.compile(r'(?<![\w-])style\s*=\s*\{', re.IGNORECASE)

# F-1 exception: ``style={{ '--lq-foo': 'var(--lq-bar)' }}``. The line
# must contain at least one ``'--lq-*': 'var(--lq-*'`` pair (single or
# double quotes) and must not contain any other property-name key. Kept
# loose intentionally — the surrounding RAW_* regexes still flag any
# raw value tucked into the same object literal.
INLINE_STYLE_TOKEN_EXCEPTION_RE = re.compile(
    r"""['"]--lq-[\w-]+['"]\s*:\s*['"]\s*var\(\s*--lq-""",
)
INLINE_STYLE_NONTOKEN_KEY_RE = re.compile(
    r"""[\{,]\s*['"]?(?!--lq-)[A-Za-z][\w-]*['"]?\s*:""",
)

# A2 (ADR-0025): block comments are prose, not shipped values. ``styles.css``
# documents Apple's pt measurements and reference hex colors in ``/* … */``
# notes (``a 44pt hit target``, ``the reference reads ≈#E6E6E6``); flagging
# those is a false positive. Blank comment spans (preserving offsets so line
# numbers stay accurate) before scanning. Only ``/* … */`` is stripped — CSS
# has no ``//`` comment and TS line comments are left untouched (no demonstrated
# raw-in-line-comment case, and ``//`` inside strings/URLs is ambiguous).
BLOCK_COMMENT_RE = re.compile(r'/\*.*?\*/', re.DOTALL)

# A2 (ADR-0025): a ``0px`` / ``0`` literal is sanctioned ONLY as a custom-prop
# fallback default — ``var(--lq-lens-x, 0px)`` — where the engine has not yet
# set the property on first paint. The unit is required (not unitless ``0``)
# because the fallback feeds length-percentage ``calc()`` contexts such as
# ``calc(var(--lq-lens-x, 0px) - 50%)``, where ``calc(0 - 50%)`` is a
# number−percentage type error and invalidates the declaration. Any other raw
# ``0px`` still fails.
VAR_ZERO_FALLBACK_RE = re.compile(
    r'var\(\s*--lq-[\w-]+\s*,\s*0(?:px)?\s*\)', re.IGNORECASE,
)

ALLOW_GLOBS = [
    'packages/@liquidify/tokens/src/raw/**',
    'packages/*/src/**/generated/**',
    'packages/@liquidify/tokens/src/transforms/**',
    'apps/playground/**',
    '**/__fixtures__/**',
    '**/story-kit/**',
    '*.test.tsx',
    '*.test.ts',
    '*.stories.tsx',
    # An e2e spec asserts what a story RENDERS, and stories are already exempt:
    # ColorPicker's story seeds `defaultValue="#ff2d55"`, so the spec asserting
    # `toHaveValue("#ff2d55")` is reading back test DATA, not authoring a style.
    # Same category as the unit tests above — nothing here is ever shipped CSS.
    '*.e2e.spec.ts',
    '**/__screenshots__/**',
    # LiquidTokenProvider is the sanctioned consumer token-override seam (A21):
    # it writes raw, consumer-supplied `--lq-*` custom-property VALUES onto its
    # own `display: contents` root via inline style — the one place raw values
    # legitimately enter, by design. Same engine carve-out as GlassPrimitive's
    # forwarded style and Theme's inline `color-scheme`.
    '**/LiquidTokenProvider.tsx',
]

# fnmatch's ``*`` crosses ``/``, so ``packages/*/src/*.css`` already matches
# BOTH a file directly in ``src/`` (``src/styles.css``) and a nested one
# (``src/components/x/x.css``). The ``**/`` form does NOT match direct-in-src
# files — it forces ≥1 intermediate dir — so the shared ``src/styles.css``
# went unscanned until the direct-in-src globs below were added (A1 / F-4).
FILE_GLOBS = (
    'packages/*/src/*.ts',
    'packages/*/src/*.tsx',
    'packages/*/src/*.css',
    'packages/*/src/**/*.ts',
    'packages/*/src/**/*.tsx',
    'packages/*/src/**/*.css',
)

TOKEN_CATEGORIES = [
    'space', 'radius', 'font-size', 'line-height', 'letter-spacing',
    'font-weight', 'color', 'shadow', 'duration', 'easing',
    'z', 'bp', 'hit-target', 'glass-engine',
]

# F-3 property → preferred token category. CamelCase JSX form
# (``borderRadius``) is normalised to kebab-case before lookup.
PROPERTY_CATEGORY: dict[str, str] = {
    'padding': 'space',
    'padding-top': 'space',
    'padding-right': 'space',
    'padding-bottom': 'space',
    'padding-left': 'space',
    'padding-inline': 'space',
    'padding-block': 'space',
    'padding-inline-start': 'space',
    'padding-inline-end': 'space',
    'padding-block-start': 'space',
    'padding-block-end': 'space',
    'margin': 'space',
    'margin-top': 'space',
    'margin-right': 'space',
    'margin-bottom': 'space',
    'margin-left': 'space',
    'margin-inline': 'space',
    'margin-block': 'space',
    'gap': 'space',
    'row-gap': 'space',
    'column-gap': 'space',
    'inset': 'space',
    'top': 'space',
    'right': 'space',
    'bottom': 'space',
    'left': 'space',
    'border-radius': 'radius',
    'border-top-left-radius': 'radius',
    'border-top-right-radius': 'radius',
    'border-bottom-left-radius': 'radius',
    'border-bottom-right-radius': 'radius',
    'font-size': 'font-size',
    'width': 'hit-target',
    'height': 'hit-target',
    'min-width': 'hit-target',
    'min-height': 'hit-target',
    'max-width': 'hit-target',
    'max-height': 'hit-target',
}

_CAMEL_RE = re.compile(r'([a-z0-9])([A-Z])')


def _camel_to_kebab(s: str) -> str:
    return _CAMEL_RE.sub(r'\1-\2', s).lower()


_PROPERTY_LEFT_RE = re.compile(
    r"""['"]?([A-Za-z][\w-]*)['"]?\s*:\s*[^;:]*$""",
)


def _property_before(line: str, idx: int) -> str | None:
    """Return the CSS/JSX property name that opens the rule containing idx."""
    before = line[:idx]
    m = _PROPERTY_LEFT_RE.search(before)
    if not m:
        return None
    return _camel_to_kebab(m.group(1))


_TOKEN_CACHE: dict[str, dict[str, str]] | None = None


def _load_tokens() -> dict[str, dict[str, str]]:
    """Load tokens from build/web/tokens.json, keyed by category (cached)."""
    global _TOKEN_CACHE
    if _TOKEN_CACHE is not None:
        return _TOKEN_CACHE
    tokens_path = Path(
        'packages/@liquidify/tokens/build/web/tokens.json'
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


# Default scan order when no property context narrows the search.
_DEFAULT_CATEGORY_ORDER = ('space', 'radius', 'font-size', 'bp', 'hit-target')


def _suggest_token(value: str, prop: str | None = None) -> str | None:
    """Suggest the closest ``--lq-*`` token for a raw value.

    F-3: when ``prop`` is known, prefer the token category whose
    semantics match the property (``border-radius`` → ``radius``).
    """
    tokens = _load_tokens()
    if not tokens:
        return None

    num_match = re.match(r'^(\d+(?:\.\d+)?)', value)
    if num_match:
        n = float(num_match.group(1))
        # Token values are in rem (after pt→rem build); convert px to rem.
        n_rem = n / 16.0
        preferred = PROPERTY_CATEGORY.get(prop) if prop else None
        order: tuple[str, ...]
        if preferred:
            order = (preferred, *(c for c in _DEFAULT_CATEGORY_ORDER if c != preferred))
        else:
            order = _DEFAULT_CATEGORY_ORDER
        for cat in order:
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


def _strip_block_comments(text: str) -> str:
    """Blank ``/* … */`` spans, preserving every other character offset.

    Newlines inside a comment are kept so line numbers in reports stay
    accurate; all other comment chars become spaces.
    """
    def _blank(m: re.Match[str]) -> str:
        return ''.join('\n' if c == '\n' else ' ' for c in m.group(0))

    return BLOCK_COMMENT_RE.sub(_blank, text)


def _zero_fallback_spans(line: str) -> list[tuple[int, int]]:
    """Char spans of ``var(--lq-*, 0px)`` zero-fallbacks on *line* (A2)."""
    return [(m.start(), m.end()) for m in VAR_ZERO_FALLBACK_RE.finditer(line)]


def _text_row_style_lines(content: str, fpath: Path) -> set[int]:
    """Exact SSR runtime-row literals, including the formatter's multiline form.

    Only normalized min/max expressions in the two text controls qualify.
    Raw units/colors are still checked on every line of the accepted literal.
    """
    for component, bounds in (("text-field", r"rowBounds\?\."), ("text-editor", r"bounds\.")):
        owner = Path(f"packages/@liquidify/react/src/components/{component}/{component}.tsx")
        if fpath.parts[-len(owner.parts):] != owner.parts:
            continue
        pattern = (
            r'''(?<![\w-])style\s*=\s*\{\s*\{\s*["']--lq-'''
            + component + r'''-rows-min["']\s*:\s*''' + bounds + r"min\s*,\s*"
            + r'''["']--lq-''' + component + r'''-rows-max["']\s*:\s*'''
            + bounds + r"max\s*,?\s*\}\s+as\s+CSSProperties\s*\}"
        )
        return {content.count("\n", 0, match.start()) + 1 for match in re.finditer(pattern, content)}
    return set()


def _theme_engine_line(line: str, fpath: Path | None, expected: str) -> bool:
    # Theme is an engine primitive: its DOM-free scope needs color-scheme on
    # first paint. Match only the existing owner and exact sanctioned line;
    # extra properties, styles or Tailwind calls remain subject to the gate.
    owner = Path('packages/@liquidify/glass/src/Theme.tsx')
    return bool(
        fpath is not None and fpath.parts[-len(owner.parts):] == owner.parts
        and line.strip() == expected
    )


def _inline_style_is_exempt(line: str, fpath: Path | None = None) -> bool:
    """F-1 — ADR-0003 carve-out for ``style={{ '--lq-*': 'var(--lq-*)' }}``."""
    if _theme_engine_line(line, fpath, '<div data-lq-theme={type} style={{ display: "contents", colorScheme }}>'):
        return True
    # StatusBar's normalized finite percentage is runtime geometry. Serialize
    # only this exact expression on its fill span so SSR needs no layout effect.
    if '--lq-sb-fill-w' in line and INLINE_STYLE_RE.search(line):
        owner = Path('packages/@liquidify/react/src/shared/status-bar.tsx')
        return bool(
            fpath is not None and fpath.parts[-len(owner.parts):] == owner.parts
            and len(list(INLINE_STYLE_RE.finditer(line))) == 1
            and re.search(r'''style\s*=\s*\{\{\s*["']--lq-sb-fill-w["']\s*:\s*fillWidth\s*\}\s+as\s+CSSProperties\s*\}''', line)
        )
    # Slider's finite normalized fraction is runtime geometry for initial SSR.
    if '--lq-slider-fraction' in line and INLINE_STYLE_RE.search(line):
        owner = Path('packages/@liquidify/react/src/components/slider/slider.tsx')
        return bool(
            fpath is not None and fpath.parts[-len(owner.parts):] == owner.parts
            and len(list(INLINE_STYLE_RE.finditer(line))) == 1
            and re.search(r'''style\s*=\s*\{\{\s*["']--lq-slider-fraction["']\s*:\s*fraction\s*\}\s+as\s+CSSProperties\s*\}''', line)
        )
    # Gauge's sanitized [0,1] fraction is runtime geometry, not a design value.
    # Keep this SSR seam exact: one property, one expression, one owning file.
    if '--lq-gauge-fraction' in line and INLINE_STYLE_RE.search(line):
        owner = Path('packages/@liquidify/react/src/components/gauge/gauge.tsx')
        return bool(
            fpath is not None and fpath.parts[-len(owner.parts):] == owner.parts
            and len(list(INLINE_STYLE_RE.finditer(line))) == 1
            and re.search(r'''style\s*=\s*\{\{\s*["']--lq-gauge-fraction["']\s*:\s*fraction\s*\}\s+as\s+CSSProperties\s*\}''', line)
        )
    # ColorPicker's normalized selected color is runtime input data, not a
    # palette literal. SSR must paint it before effects. Authorize only this
    # exact property/value expression in its owning source file; never exempt
    # another style, additional keys or the whole file.
    if '--lq-color-picker-value' in line and INLINE_STYLE_RE.search(line):
        owner = Path('packages/@liquidify/react/src/components/color-picker/color-picker.tsx')
        return bool(
            fpath is not None and fpath.parts[-len(owner.parts):] == owner.parts
            and len(list(INLINE_STYLE_RE.finditer(line))) == 1
            and re.search(r'''style\s*=\s*\{\{\s*["']--lq-color-picker-value["']\s*:\s*colour\s*\}\s+as\s+CSSProperties\s*\}''', line)
        )
    if not INLINE_STYLE_TOKEN_EXCEPTION_RE.search(line):
        return False
    # Reject if any non-token property key appears (e.g. ``color:``,
    # ``padding:``). Strip the leading ``style={`` so the open brace
    # itself does not count as a non-token key boundary.
    after = INLINE_STYLE_RE.split(line, maxsplit=1)[-1]
    return INLINE_STYLE_NONTOKEN_KEY_RE.search(after) is None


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

            content = _strip_block_comments(content)
            text_row_style_lines = _text_row_style_lines(content, fpath)
            # A3 multi-line: a mask declaration's luminance stops may wrap onto
            # continuation lines. Carry the "inside an open mask declaration"
            # state across lines — opened by a mask property, closed by the
            # declaration's terminating ``;`` — so a grayscale stop stays exempt
            # wherever it sits in the value. Reset per file.
            in_mask = False
            for lineno, line in enumerate(content.splitlines(), start=1):
                starts_mask = bool(MASK_PROP_RE.search(line))
                mask_context = in_mask or starts_mask
                self._check_line(reports, fpath, lineno, line, mask_context,
                                 lineno in text_row_style_lines and len(list(INLINE_STYLE_RE.finditer(line))) == 1)
                if starts_mask:
                    in_mask = True
                if ';' in line:
                    in_mask = False

        return reports

    def _check_line(self, reports: list[Report], fpath: Path,
                    lineno: int, line: str, mask_context: bool = False,
                    text_row_style_exempt: bool = False):
        zero_fallbacks = _zero_fallback_spans(line)
        for m in RAW_PX_RE.finditer(line):
            # A2: skip a ``0px`` that is a sanctioned ``var(--lq-*, 0px)`` default.
            if any(s <= m.start() < e for s, e in zero_fallbacks):
                continue
            val = m.group(1) + 'px'
            prop = _property_before(line, m.start())
            suggestion = _suggest_token(m.group(1), prop=prop)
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

        for unit_re, unit in RAW_ABS_LEN_RES:
            for m in unit_re.finditer(line):
                val = m.group(1) + unit
                reports.append(Report(
                    checker=self.name,
                    severity='error',
                    message=(
                        f'Raw {unit} value "{val}" is forbidden — absolute length '
                        f'units are banned (ADR-0003)'
                    ),
                    file=fpath,
                    line=lineno,
                    fix='Use a var(--lq-*) token (rem) instead',
                ))

        is_mask_line = mask_context or bool(MASK_PROP_RE.search(line))
        for m in RAW_COLOR_RE.finditer(line):
            val = m.group(0)
            # A3: grayscale luminance stop inside a mask gradient — exempt.
            if is_mask_line and MASK_LUMINANCE_HEX_RE.match(val):
                continue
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

        if TAILWIND_RE.search(line) and not _theme_engine_line(
            line, fpath, 'export function Theme({ children, type = "light" }: ThemeProps): ReactElement {'
        ):
            reports.append(Report(
                checker=self.name,
                severity='error',
                message='Tailwind utility or directive detected — not a runtime dep (ADR-0003)',
                file=fpath,
                line=lineno,
                fix='Use var(--lq-*) tokens and CSS modules instead',
            ))

        if INLINE_STYLE_RE.search(line) and not text_row_style_exempt and not _inline_style_is_exempt(line, fpath):
            reports.append(Report(
                checker=self.name,
                severity='error',
                message='Inline style={{}} detected — banned except for setting var(--lq-*) props (ADR-0003)',
                file=fpath,
                line=lineno,
                fix='Move styles to a CSS module or use a token-prop component API',
            ))
