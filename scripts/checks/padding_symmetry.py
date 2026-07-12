"""padding_symmetry.py — ADR-0026 enforcement (LQ-712).

Equal thumb/indicator ↔ track padding by construction. A sizable control
(Toggle, Slider, Segmented, and any future control dir) must derive the inset
between its MOVING element (thumb / selected indicator) and the track from ONE
shared ``--lq-<comp>-pad`` token on BOTH axes, so the vertical (top/bottom) and
horizontal (left/right end) gaps are equal — and stay equal across state
changes — instead of coming from two independently-drifting sources.

The rule, per control (keyed off the ``--lq-<comp>-pad`` token name):

  1. a ``--lq-<comp>-pad`` custom property is declared, AND
  2. the VERTICAL thumb height (or rest-h) is the single-pad vertical inset —
     a ``calc(... var(--lq-<comp>-track-h …) … - 2 * var(--lq-<comp>-pad …) …)``
     (``track-h − 2·pad`` ⇒ top/bottom gap = pad), AND
  3. the HORIZONTAL rest inset / clamp / column references
     ``var(--lq-<comp>-pad …)`` — directly, or through an alias custom property
     whose own value is ``var(--lq-<comp>-pad …)`` (Toggle's ``--lq-<comp>-hpad``
     indirection). The horizontal end-gap is then the SAME pad as the vertical.

Divergence is the error: a horizontal inset built from a different source — a
``… / 2`` half-pill clamp with no pad term, a separate hardcoded inset token, or
a per-size override that re-declares the height inset WITHOUT the pad — means the
two axes can drift apart, which is exactly what this checker forbids.

This is the structural half of ADR-0026; the runtime half is the ``@geometry``
e2e test (before/after a state change). It relates to ADR-0023 (control
presentational hierarchy) and ADR-0003 (tokens-only lengths) and is layered
under ``no_raw_css_units`` (ADR-0025).
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

FILE_GLOBS = (
    "packages/*/src/styles.css",
    "packages/*/src/**/styles.css",
)

# A control is any comp that declares a `--lq-<comp>-pad` custom property. This
# auto-extends to future component dirs without an allow-list edit.
PAD_DECL_RE = re.compile(r"--lq-([a-z][a-z0-9-]*?)-pad\s*:", re.IGNORECASE)

# §6.8 / §16.5 — explicit registry of components that own a REAL moving
# thumb/indicator. Only these carry the two-axis pad contract; any other
# component's `--lq-<comp>-pad` token (declared for ordinary content padding,
# or any other legitimate reason) is out of scope for this checker. Verified
# against the shipped stylesheet: each of these renders a thumb/knob/selected
# indicator that slides within a track. Extend this list — never widen the
# inference — when a new moving-thumb control ships.
MOVING_THUMB_REGISTRY: frozenset[str] = frozenset({
    "toggle",
    "slider",
    "segmented",
    "segmented-control",
    "picker",
    "progress-indicator",
})

# Comp names that are not controls with a moving thumb/indicator and therefore
# carry no two-axis pad contract even if they happened to declare a `*-pad`
# token. Empty today; present so a future non-control `-pad` token can be
# excused explicitly rather than silently.
NON_CONTROL_COMPS: frozenset[str] = frozenset()


def _strip_comments(css: str) -> str:
    """Blank out /* … */ comments, preserving offsets (so line numbers hold)."""
    out: list[str] = []
    i = 0
    n = len(css)
    while i < n:
        if css[i] == "/" and i + 1 < n and css[i + 1] == "*":
            j = css.find("*/", i + 2)
            end = (j + 2) if j != -1 else n
            for k in range(i, end):
                out.append("\n" if css[k] == "\n" else " ")
            i = end
        else:
            out.append(css[i])
            i += 1
    return "".join(out)


def _line_of(text: str, idx: int) -> int:
    return text.count("\n", 0, idx) + 1


def _declarations(css: str, comp: str) -> dict[str, list[str]]:
    """Map every ``--lq-<comp>-<name>`` custom property to its declared values.

    A property can be declared more than once (base rule + a per-size or
    per-count override); each value is collected so divergence in an override
    is visible. Values keep their inner whitespace collapsed to single spaces.
    """
    decls: dict[str, list[str]] = {}
    # Match `--lq-<comp>-<name>: <value>;` — value runs to the next top-level `;`.
    decl_re = re.compile(
        r"--lq-" + re.escape(comp) + r"-([a-z0-9-]+)\s*:\s*([^;]*);",
        re.IGNORECASE,
    )
    for m in decl_re.finditer(css):
        name = m.group(1).lower()
        value = re.sub(r"\s+", " ", m.group(2)).strip()
        decls.setdefault(name, []).append(value)
    return decls


def _refs_pad(value: str, comp: str) -> bool:
    """True if *value* references ``var(--lq-<comp>-pad …)``."""
    return re.search(
        r"var\(\s*--lq-" + re.escape(comp) + r"-pad\b",
        value,
        re.IGNORECASE,
    ) is not None


def _pad_alias_names(decls: dict[str, list[str]], comp: str) -> set[str]:
    """Names of custom props that are pure aliases of the pad token.

    e.g. Toggle's ``--lq-toggle-hpad: var(--lq-toggle-pad, …)`` — a horizontal
    inset built from such an alias still derives from the one pad token.
    """
    aliases: set[str] = set()
    # A pure alias is a single `var(--lq-<comp>-pad …)` reference and nothing
    # else (Toggle's `--lq-toggle-hpad: var(--lq-toggle-pad, …)`). Requiring the
    # value to be ONLY the pad reference keeps the alias set tight — a calc that
    # merely happens to mention the pad (a column width, the vertical inset) is
    # not an alias, so it can never stand in for a missing horizontal pad term.
    pure_alias_re = re.compile(
        r"^var\(\s*--lq-" + re.escape(comp) + r"-pad\b[^)]*\)$",
        re.IGNORECASE,
    )
    for name, values in decls.items():
        if name == "pad":
            continue
        if all(pure_alias_re.match(v) for v in values):
            aliases.add(name)
    return aliases


def _refs_pad_or_alias(value: str, comp: str, aliases: set[str]) -> bool:
    if _refs_pad(value, comp):
        return True
    for alias in aliases:
        if re.search(
            r"var\(\s*--lq-" + re.escape(comp) + r"-" + re.escape(alias) + r"\b",
            value,
            re.IGNORECASE,
        ):
            return True
    return False


# A value is a "vertical single-pad inset" when it subtracts two pads from the
# track height: it references the comp's track-h AND carries a `- 2 * pad` term.
def _is_vertical_single_pad(value: str, comp: str) -> bool:
    has_track_h = re.search(
        r"var\(\s*--lq-" + re.escape(comp) + r"-track-h\b", value, re.IGNORECASE
    )
    # `- 2 * var(--lq-<comp>-pad …)` with flexible whitespace / operator order.
    minus_two_pad = re.search(
        r"-\s*2\s*\*\s*var\(\s*--lq-" + re.escape(comp) + r"-pad\b",
        value,
        re.IGNORECASE,
    ) or re.search(
        r"var\(\s*--lq-" + re.escape(comp) + r"-pad\b[^)]*\)\s*\*\s*2\b",
        value,
        re.IGNORECASE,
    )
    return bool(has_track_h and minus_two_pad)


# A horizontal inset that does NOT reference the pad but DOES build an inset from
# a bare half-width (`… / 2`) is the classic diverging source. Used only to
# sharpen the error message; absence of a pad reference is itself the failure.
_HALF_WIDTH_RE = re.compile(r"/\s*2\b")

# Custom-property name suffixes that carry the HORIZONTAL rest inset. The first
# match found (per control) is the horizontal-axis source we check.
HORIZONTAL_INSET_NAMES = ("hpad", "clamp-rest", "rest-inset", "col-w", "inset-x")
# Names that carry the VERTICAL inset (the thumb / indicator rest height).
VERTICAL_INSET_NAMES = ("thumb-h", "rest-h", "indicator-h", "inset-y")


class PaddingSymmetry(Checker):
    name = "padding_symmetry"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for fpath in files:
            try:
                raw = fpath.read_text(errors="replace")
            except OSError:
                continue
            reports.extend(self._scan(fpath, raw))
        return reports

    def _scan(self, fpath: Path, raw: str) -> list[Report]:
        css = _strip_comments(raw)
        reports: list[Report] = []

        # A control is detected two ways, both tight:
        #   (a) it declares a `--lq-<comp>-pad` token (the intended shape), or
        #   (b) it derives a thumb/indicator height as `track-h − 2·<X>` — an
        #       unambiguous "inset from the track on both edges" pattern. If (b)
        #       holds without (a), the control is missing its single pad anchor
        #       and is flagged (the "missing pad token" failure).
        pad_comps: dict[str, int] = {}
        for m in PAD_DECL_RE.finditer(css):
            comp = m.group(1).lower()
            if comp in NON_CONTROL_COMPS or comp not in MOVING_THUMB_REGISTRY:
                continue
            pad_comps.setdefault(comp, _line_of(css, m.start()))

        padless_comps = self._padless_inset_comps(css, pad_comps)
        for comp, line in padless_comps.items():
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"`.lq-{comp}` insets the thumb/indicator from the track "
                        f"(`track-h − 2·X`) but declares no --lq-{comp}-pad token "
                        f"(ADR-0026); both axes must derive from one pad"
                    ),
                    file=fpath,
                    line=line,
                    fix=(
                        f"Declare --lq-{comp}-pad and build the height "
                        f"(track-h − 2·pad) and horizontal inset from it"
                    ),
                )
            )

        for comp, pad_line in pad_comps.items():
            reports.extend(self._check_comp(fpath, css, comp, pad_line))
        return reports

    def _padless_inset_comps(
        self, css: str, pad_comps: dict[str, int]
    ) -> dict[str, int]:
        """Comps with a `track-h − 2·X` inset height but NO pad token declared."""
        found: dict[str, int] = {}
        inset_re = re.compile(
            r"--lq-([a-z][a-z0-9-]*?)-(?:thumb-h|rest-h|indicator-h|inset-y)\s*:"
            r"\s*calc\([^;]*?var\(\s*--lq-\1-track-h\b[^;]*?"
            r"-\s*2\s*\*",
            re.IGNORECASE,
        )
        for m in inset_re.finditer(css):
            comp = m.group(1).lower()
            if comp in pad_comps or comp in NON_CONTROL_COMPS:
                continue
            if comp not in MOVING_THUMB_REGISTRY:
                continue
            found.setdefault(comp, _line_of(css, m.start()))
        return found

    def _check_comp(
        self, fpath: Path, css: str, comp: str, pad_line: int
    ) -> list[Report]:
        reports: list[Report] = []
        decls = _declarations(css, comp)
        aliases = _pad_alias_names(decls, comp)

        def err(message: str, line: int, fix: str) -> None:
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=message,
                    file=fpath,
                    line=line,
                    fix=fix,
                )
            )

        # (2) VERTICAL single-pad inset — the thumb/indicator rest height.
        vert_name = next((n for n in VERTICAL_INSET_NAMES if n in decls), None)
        if vert_name is None:
            err(
                f"`.lq-{comp}` declares --lq-{comp}-pad but no vertical thumb "
                f"height (thumb-h / rest-h) derived from it (ADR-0026)",
                pad_line,
                f"Add --lq-{comp}-thumb-h: calc(var(--lq-{comp}-track-h) - 2 * "
                f"var(--lq-{comp}-pad)) so the top/bottom gap is the pad",
            )
        else:
            vert_values = decls[vert_name]
            # Any declaration of the vertical inset (base or override) that is
            # NOT the single-pad form means an axis can diverge.
            bad = [v for v in vert_values if not _is_vertical_single_pad(v, comp)]
            if bad:
                diverged = len(vert_values) > len(bad)
                detail = (
                    "a per-size override re-declares it without the pad"
                    if diverged
                    else "it is not `track-h − 2·pad`"
                )
                err(
                    f"`.lq-{comp}` vertical inset (--lq-{comp}-{vert_name}) does "
                    f"not derive from --lq-{comp}-pad on both edges — {detail} "
                    f"(ADR-0026); the two axes can diverge",
                    pad_line,
                    f"Make every --lq-{comp}-{vert_name} declaration "
                    f"calc(var(--lq-{comp}-track-h) - 2 * var(--lq-{comp}-pad))",
                )

        # (3) HORIZONTAL inset references the same pad token (or an alias of it).
        horiz_name = next((n for n in HORIZONTAL_INSET_NAMES if n in decls), None)
        if horiz_name is None:
            err(
                f"`.lq-{comp}` has no horizontal rest inset "
                f"(hpad / clamp-rest / col-w) derived from --lq-{comp}-pad "
                f"(ADR-0026); the left/right end-gap is set elsewhere",
                pad_line,
                f"Derive the horizontal inset from var(--lq-{comp}-pad) so the "
                f"end-gap equals the top/bottom gap",
            )
        else:
            horiz_values = decls[horiz_name]
            bad = [
                v
                for v in horiz_values
                if not _refs_pad_or_alias(v, comp, aliases)
            ]
            if bad:
                half_only = any(
                    _HALF_WIDTH_RE.search(v) and not _refs_pad_or_alias(v, comp, aliases)
                    for v in bad
                )
                detail = (
                    "it is a bare half-pill (`… / 2`) with no pad term"
                    if half_only
                    else "it references a different source"
                )
                err(
                    f"`.lq-{comp}` horizontal inset (--lq-{comp}-{horiz_name}) "
                    f"does not reference --lq-{comp}-pad — {detail} (ADR-0026); "
                    f"the horizontal and vertical gaps come from different "
                    f"sources and can diverge",
                    pad_line,
                    f"Build --lq-{comp}-{horiz_name} from var(--lq-{comp}-pad) "
                    f"(e.g. thumb-w/2 + pad, or column − 2·pad)",
                )

        return reports
