"""token_category.py — pin the raw token category vocabulary.

The raw token sources at
``packages/@liquidify/tokens/src/raw/<platform>/<category>.json`` feed Style
Dictionary, which is configured with the source glob
``src/raw/<platform>/**/*.json`` — it swallows *every* JSON file in the tree.
Each file declares its category twice: as the filename stem and as the
top-level JSON key. The canonical category vocabulary lives in one place,
``style-dictionary.config.ts`` (the ``CATEGORIES`` array).

Because the glob is unconditional, a typo'd category filename (``colour.json``)
or a renamed top-level key (a ``color.json`` whose root key became ``colors``)
is emitted silently as ``--lq-colour-*`` / ``--lq-colors-*``. ``token_refs_exist``
only validates *references* against whatever the build produced — it cannot tell
a mistyped category from an intended one. This checker closes that gap: a raw
token file may only declare a known category, by both filename and top-level key.

Allowed categories:
  - every member of ``CATEGORIES`` in ``style-dictionary.config.ts`` (parsed at
    runtime so adding a category there needs no edit here); plus
  - ``material`` and ``vibrant`` — the codegen-only source consumed by
    ``scripts/codegen/material-tokens.mjs`` (``material.json``), which is not a
    plain CSS-variable category but still lives in ``src/raw/``.

Documented filename → top-level-key aliases:
  - ``system-color.json`` carries the ``color`` top-level key (by design);
  - ``material.json`` carries ``material`` (+ optional ``vibrant``).
"""

import json
import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

FILE_GLOBS = (
    "packages/@liquidify/tokens/src/raw/*/*.json",
)

# A raw token source is a *.json file directly under src/raw/<platform>/.
# Matching on this path suffix (rather than the file_globs, which only fnmatch
# relative repo paths) lets the in-run scope guard work for absolute tmp paths
# and direct callers alike. The orchestrator still pre-filters by file_globs.
_RAW_SUFFIX_RE = re.compile(
    r"(?:^|/)packages/@liquidify/tokens/src/raw/[^/]+/[^/]+\.json$"
)

# Codegen-only categories that live in src/raw/ but are not part of the Style
# Dictionary CSS-variable CATEGORIES list (consumed by material-tokens.mjs).
_CODEGEN_CATEGORIES = frozenset({"material", "vibrant"})

# Filename-stem → the top-level JSON key(s) that stem is allowed to declare.
# Everything not listed here defaults to "the stem itself". These are the two
# documented aliases where stem != top-level key.
_STEM_KEY_ALIASES: dict[str, frozenset[str]] = {
    "system-color": frozenset({"color"}),
    "material": frozenset({"material", "vibrant"}),
}

# Source of truth for the canonical category vocabulary.
_CONFIG_PATH = Path(
    "packages/@liquidify/tokens/style-dictionary.config.ts"
)

# Match `export const CATEGORIES = [ ... ]` and capture the bracket body.
_CATEGORIES_BLOCK_RE = re.compile(
    r"CATEGORIES\s*=\s*\[(?P<body>.*?)\]", re.DOTALL
)
_STRING_LITERAL_RE = re.compile(r"""['"]([a-z][a-z0-9-]*)['"]""")

# Fallback vocabulary if the config cannot be read/parsed (matches the
# ADR-0003 baseline + ADR-0006 glass-engine + LQ-530 font-family + system-color).
_FALLBACK_CATEGORIES = frozenset({
    "space", "radius", "font-size", "line-height", "letter-spacing",
    "font-family", "font-weight", "color", "shadow", "duration", "easing",
    "z", "bp", "hit-target", "glass-engine", "system-color",
})


def _line_of_key(text: str, key: str) -> int:
    """Best-effort line number of a top-level ``"key"`` occurrence (else 1)."""
    m = re.search(r'"' + re.escape(key) + r'"\s*:', text)
    if m:
        return text.count("\n", 0, m.start()) + 1
    return 1


class TokenCategory(Checker):
    name = "token_category"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    @classmethod
    def _canonical_categories(cls) -> frozenset[str]:
        """The allowed category vocabulary, parsed from style-dictionary.config.ts.

        Adds the codegen-only categories. Falls back to the ADR baseline when the
        config file is absent (e.g. a partial checkout) so the checker never
        crashes — only its precision degrades.
        """
        cats: set[str] = set()
        try:
            text = _CONFIG_PATH.read_text(errors="replace")
        except OSError:
            text = ""
        block = _CATEGORIES_BLOCK_RE.search(text)
        if block:
            cats = set(_STRING_LITERAL_RE.findall(block.group("body")))
        if not cats:
            cats = set(_FALLBACK_CATEGORIES)
        cats |= _CODEGEN_CATEGORIES
        return frozenset(cats)

    def _allowed_top_keys(self, stem: str) -> frozenset[str]:
        """Top-level JSON keys the file *stem* may declare."""
        return _STEM_KEY_ALIASES.get(stem, frozenset({stem}))

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        categories = self._canonical_categories()

        for fpath in files:
            # Defensive scope guard: the orchestrator pre-filters by file_globs,
            # but a direct caller (or a test) may pass out-of-scope paths (figma
            # extracts, the build/web manifest). Only raw token sources apply.
            if not _RAW_SUFFIX_RE.search(fpath.as_posix()):
                continue

            stem = fpath.stem

            # 1) filename stem must be a known category.
            if stem not in categories:
                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f'Unknown token category "{stem}" — raw token file '
                        f'"{fpath.name}" is not a known category. The build '
                        f"glob emits it silently as --lq-{stem}-* with no "
                        f"reference check to catch the typo"
                    ),
                    file=fpath,
                    line=1,
                    fix=(
                        "Rename the file to a category in CATEGORIES "
                        "(style-dictionary.config.ts), or add the category "
                        "there first if it is genuinely new"
                    ),
                ))
                # Stem is unknown, so we cannot derive expected top-level keys;
                # skip the body check for this file.
                continue

            # 2) top-level JSON key(s) must be valid for this stem.
            try:
                content = fpath.read_text(errors="replace")
            except OSError:
                continue
            try:
                data = json.loads(content)
            except json.JSONDecodeError as exc:
                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f'Invalid JSON in raw token file "{fpath.name}": {exc.msg} '
                        f"(line {exc.lineno})"
                    ),
                    file=fpath,
                    line=exc.lineno or 1,
                    fix="Fix the JSON syntax so the token category can be validated",
                ))
                continue

            if not isinstance(data, dict):
                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f'Raw token file "{fpath.name}" must be a JSON object '
                        f"whose top-level key is the category, not a "
                        f"{type(data).__name__}"
                    ),
                    file=fpath,
                    line=1,
                    fix='Wrap the tokens under a top-level category key, e.g. {"%s": {…}}' % stem,
                ))
                continue

            allowed = self._allowed_top_keys(stem)
            for key in data:
                # Style Dictionary metadata keys ($description etc.) are allowed
                # at any level; only real (non-$) category keys are validated.
                if key.startswith("$"):
                    continue
                if key not in allowed and key not in categories:
                    reports.append(Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f'Top-level key "{key}" in "{fpath.name}" is not a '
                            f"known token category — it would emit --lq-{key}-* "
                            f"with no reference check to catch it"
                        ),
                        file=fpath,
                        line=_line_of_key(content, key),
                        fix=(
                            f'Use the category key "{"/".join(sorted(allowed))}" '
                            f"for this file, or declare a new category in "
                            f"style-dictionary.config.ts"
                        ),
                    ))

        return reports
