"""glass_root_stamp.py — scheme-stamp invariant (LQ-534, ADR-0011/0020).

The engine's whole light/dark wiring rests on one CSS rule: the scheme stamp
(`color-scheme`) belongs ONLY to the document root and to `<Theme>`'s inline
wrapper — never to a below-root stylesheet rule.

  - `glass.css` seeds ``color-scheme: light dark`` on ``:root`` — the
    zero-config default that lets every ``light-dark()`` token resolve to dark
    when no ``<Theme>`` is present.
  - ``<Theme>`` re-scopes the scheme per subtree via an *inline* ``color-scheme``
    on its ``display: contents`` wrapper (TSX, not CSS — out of this file's
    scope by construction).

The moment a below-root CSS rule (``.lq-glass``, ``[data-lq-theme]``, a
component class, an ``@media`` body, …) ALSO declares ``color-scheme``, that
declaration outranks the scheme ``<Theme>`` set on an ancestor: ``light-dark()``
then follows the OS instead of the provider, and the recurring "black text in
dark mode" regression returns catalog-wide.

This is the deterministic, build-time twin of the ``glass-css.test.ts`` runtime
assertions ("seeds color-scheme: light dark at :root" / "does not pin
color-scheme on .lq-glass"). Two halves, both CSS-only:

  - presence — a file that owns a ``:root`` block must seed the stamp there; and
  - exclusivity — no below-root selector block may declare ``color-scheme``.

Scope: hand-authored engine / component stylesheets. Generated token CSS
(``**/generated/**``) is codegen output, not wiring, and is skipped.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

# `**` and `*` both translate to `.*` under fnmatch, so a single-`*` segment
# that would otherwise stop at a scoped-package boundary (`@liquidify/glass`) is
# matched by `**`; `src/*.css` covers files directly under `src/` (glass.css,
# styles.css) and `src/**/*.css` covers nested ones. Generated CSS still matches
# here but is excluded explicitly in `run` (it is codegen output, not wiring).
FILE_GLOBS = (
    "packages/**/src/*.css",
    "packages/**/src/**/*.css",
    "apps/**/src/*.css",
    "apps/**/src/**/*.css",
)

# The required root seed, normalised: `color-scheme : light dark` with any
# inner whitespace. Matched inside a `:root { … }` block only.
ROOT_STAMP_RE = re.compile(r"color-scheme\s*:\s*light\s+dark", re.IGNORECASE)
# Any `color-scheme:` declaration (used to flag below-root re-pins).
ANY_COLOR_SCHEME_RE = re.compile(r"(?<![-\w])color-scheme\s*:", re.IGNORECASE)
# A selector header that targets the document root. `:root` (optionally chained,
# e.g. `:root[data-x]`) is the root; everything else is below-root.
ROOT_SELECTOR_RE = re.compile(r"(^|,)\s*:root(?![\w-])", re.IGNORECASE)
# CSS block comments. Stripped (length-preserving) before brace scanning so a
# comment body can never masquerade as a selector header or hide a `}`.
COMMENT_RE = re.compile(r"/\*.*?\*/", re.DOTALL)


def _strip_comments(css: str) -> str:
    """Blank out `/* … */` comments, preserving every byte's offset and line.

    Newlines inside a comment are kept so line numbers stay exact; all other
    comment characters become spaces.
    """
    return COMMENT_RE.sub(lambda m: re.sub(r"[^\n]", " ", m.group(0)), css)


def _block_end(text: str, open_brace: int) -> int:
    """Index just past the `}` matching the `{` at *open_brace* (brace counting)."""
    depth = 0
    for i in range(open_brace, len(text)):
        c = text[i]
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                return i + 1
    return len(text)


def _line_of(text: str, idx: int) -> int:
    return text.count("\n", 0, idx) + 1


def _header_for(css: str, brace: int) -> str:
    """The selector/at-rule header for the block opening at *brace*."""
    start = max(css.rfind("}", 0, brace), css.rfind("{", 0, brace)) + 1
    return css[start:brace]


class GlassRootStamp(Checker):
    name = "glass_root_stamp"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for fpath in files:
            if "/generated/" in fpath.as_posix():
                continue
            try:
                content = fpath.read_text(errors="replace")
            except OSError:
                continue
            reports.extend(self._scan(fpath, content))
        return reports

    def _scan(self, fpath: Path, raw: str) -> list[Report]:
        # Strip comments first (offset-preserving) so a comment body can never
        # be read as a selector header or swallow a brace. Line numbers stay
        # exact because newlines are preserved.
        css = _strip_comments(raw)
        reports: list[Report] = []
        has_root_block = False
        root_block_is_stamped = False

        for m in re.finditer(r"\{", css):
            brace = m.start()
            header = _header_for(css, brace)
            # `@media`/`@supports` wrappers are not selector blocks — their inner
            # rules carry the real selectors and are visited on their own braces.
            if header.lstrip().startswith("@"):
                continue

            is_root = ROOT_SELECTOR_RE.search(header) is not None
            # The declaration body is just this block (not nested children); a
            # `:root` whose body is a bare `{ … }` has no nested braces anyway.
            block = css[brace + 1 : _block_end(css, brace) - 1]

            if is_root:
                has_root_block = True
                if ROOT_STAMP_RE.search(block):
                    root_block_is_stamped = True
                continue

            # Below-root block: no `color-scheme` may appear here.
            for fm in ANY_COLOR_SCHEME_RE.finditer(block):
                selector = " ".join(header.split()) or "(rule)"
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f'"color-scheme" declared on below-root selector "{selector}" — '
                            f"the scheme stamp belongs only to :root and <Theme>'s inline "
                            f"wrapper; a below-root color-scheme outranks <Theme> and breaks "
                            f"per-subtree dark mode (ADR-0011/0020)"
                        ),
                        file=fpath,
                        line=_line_of(css, brace + 1 + fm.start()),
                        fix="Remove color-scheme here; seed `color-scheme: light dark` at :root and let <Theme> re-scope it inline",
                    )
                )

        # Presence: a file that owns a :root block must seed the stamp there.
        if has_root_block and not root_block_is_stamped:
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        "engine root stylesheet declares :root but never seeds "
                        "`color-scheme: light dark` there — without the root stamp "
                        "light-dark() tokens never resolve to dark when no <Theme> "
                        "is present (ADR-0011/0020)"
                    ),
                    file=fpath,
                    line=1,
                    fix="Add `color-scheme: light dark;` to the :root block",
                )
            )
        return reports
