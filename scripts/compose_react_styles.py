#!/usr/bin/env python3
"""compose_react_styles.py — LQ-audit Phase 4 (§14 · §6.7).

Deterministic decomposition of `@liquidify/react`'s single shipped
`src/styles.css` into a **shared-primitive layer** plus one **per-component CSS
module** — the CSS half of per-component subpath consumption (a Button-only
consumer must not pay for the whole catalog's selectors).

Design (why this shape):

  * `src/styles.css` stays the committed, authoritative aggregate. Several unit
    tests + gates read its SOURCE (`group-box.test.tsx`, `styles-*.test.ts`,
    `browser_floor`, `padding_symmetry`, `forced_colors_a11y`) and every visual
    baseline renders through the Storybook preview that loads it — so it must
    remain byte-for-byte stable. This generator therefore never *writes*
    styles.css; it DECOMPOSES it.
  * The aggregate is a **deterministic composition** of the emitted parts:
    `recompose()` re-joins the ordered line partition and asserts it equals
    styles.css byte-for-byte. That invariant is what `react_styles_composed_fresh`
    (scripts/checks) enforces, so the parts can never silently drift from the
    aggregate they were cut from.
  * Shared primitives (design-token @imports, the library focus ring, the
    forced-colors fallback, the shared tint axis, the Toggle/Slider thumb pill,
    the overlay/modal/popup/menu-row/popover/solid/card scaffolds) live in
    `src/styles/shared.css`, wrapped so the **shared-primitive layer orders
    ahead of** each component's own rules.
  * Each component module `src/styles/components/<name>.css` is
    `@import "../shared.css";` followed by that component's own rules, cut
    verbatim from the aggregate. A component subpath entry imports exactly this
    module → it ships the shared layer + its own selectors and nothing from any
    unrelated component (asserted by `css_selector_leakage`).

Run `python3 scripts/compose_react_styles.py --check` to verify freshness
without writing; omit `--check` to (re)generate the parts.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
REACT_SRC = REPO / "packages/@liquidify/react/src"
STYLES = REACT_SRC / "styles.css"
OUT_DIR = REACT_SRC / "styles"
COMPONENTS_DIR = OUT_DIR / "components"

# Ordered ownership map of styles.css. Each entry is (1-indexed start line,
# owner). A section runs until the next entry's start line. `_shared_*` owners
# collapse into the shared-primitive layer; every other owner is a component
# whose slug matches its subpath (and, where present, its component directory).
#
# Boundaries were cut on blank-line / banner seams and are VERIFIED by the
# byte-identical recompose assertion below — a wrong boundary fails the check.
SECTIONS: list[tuple[int, str]] = [
    (1, "_shared_header"),          # doc comment + F1 base-token @imports
    (51, "button"),                 # @keyframes + .lq-button …
    (614, "toggle"),
    (635, "_shared_thumb"),         # Toggle/Slider shared thumb-pill geometry
    (648, "toggle"),
    (1222, "_shared_progress_geom"),  # shared progress-bar geometry
    (1259, "slider"),
    (1561, "_shared_tint"),         # shared [data-tint] axis
    (1649, "slider"),
    (1702, "stepper"),
    (1937, "_shared_focus_ring"),   # LIBRARY FOCUS RING
    (1975, "icon"),
    (2085, "segmented-control"),
    (2619, "text-field"),
    (3046, "progress-indicator"),
    (3327, "_shared_popover"),      # shared overlay popover primitive
    (3402, "picker"),
    (4246, "menu"),                 # LQ-747 css_selector_leakage: this legacy
                                     # Menu block was cut inside picker's line
                                     # range by mistake — it paints .lq-menu-*
                                     # selectors that `menu` (not `picker`) owns.
    (4478, "_shared_forced_colors"),  # forced-colors focus-ring fallback
    (4516, "text"),
    (4711, "_shared_overlay"),
    (4821, "_shared_modal"),
    (4873, "sheet"),
    (5041, "_shared_popup"),
    (5207, "alert"),
    (5322, "dialog"),
    (5462, "action-sheet"),
    (5579, "popover"),
    (5617, "tooltip"),
    (5640, "_shared_menu_row"),
    (5699, "context-menu"),
    (5754, "menu"),
    (5897, "empty-state"),
    (6005, "gauge"),
    (6466, "disclosure-group"),
    (6655, "labeled-content"),
    (6708, "link"),
    (6773, "label"),
    (6816, "group-box"),
    (6895, "_shared_solid"),
    (6974, "_shared_card"),
    (7002, "form"),
    (7116, "divider"),
    (7157, "date-picker"),
    (7410, "page-control"),
    (7553, "banner"),
    # SearchField removed (SwiftUI has no SearchField view — `.searchable` is a
    # container modifier): TextField absorbed the search surface (leading icon,
    # in-field clear, type="search", Enter-submits / Escape-clears), so its whole
    # banner-to-banner block was cut from styles.css and the owner entry with it.
    # LQ-750 Combobox removed (no SwiftUI ComboBox to mirror): its whole
    # banner-to-banner block was cut from styles.css too.
    (7800, "text-editor"),
    (7966, "tabs"),
    (8358, "color-picker"),
    (8502, "panel"),
    (8554, "sidebar"),
    (8791, "control-group"),
    (8918, "bar-layout"),
    (9026, "minimizable-bar-region"),
    (9059, "expandable-bar-region"),
    (9087, "adaptive-app-layout"),
    (9521, "list"),
]

# Components that reuse another component's selectors as descendants (genuine
# cross-component composition, not leakage). Their module declares the
# dependency explicitly so the subpath still resolves those classes.
COMPONENT_DEPS: dict[str, list[str]] = {
    "list": ["icon", "text"],
    "control-group": ["button", "text", "icon"],
    # DatePicker reuses the DisclosureGroup header/chevron, the Picker wheel, and
    # renders Icon + Text inside its day cells.
    "date-picker": ["disclosure-group", "picker", "icon", "text"],
    # SegmentedControl's indicator reuses the Toggle coat lens element.
    "segmented-control": ["toggle"],
    # LabeledContent renders an optional leading Icon.
    "labeled-content": ["icon"],
    # Tabs renders Icon + Text inside each tab cell (glyph over caption).
    "tabs": ["icon", "text"],
    # Menu's rows are the shared MenuRow primitive, which renders Picker's
    # `.lq-picker-option` class verbatim (menu-row.tsx).
    "menu": ["button", "picker"],
    # Sidebar composes plain Button rows, decorative Icons, and Text labels.
    "sidebar": ["button", "icon", "text"],
    "minimizable-bar-region": ["button"],
    "expandable-bar-region": ["button"],
    "adaptive-app-layout": ["bar-layout", "minimizable-bar-region", "button", "icon", "text"],
}

SHARED_HEADER = """\
/* GENERATED by scripts/compose_react_styles.py — do not edit by hand.
   Shared-primitive layer for @liquidify/react's per-component CSS modules.
   Cut verbatim from src/styles.css (the authoritative aggregate); its freshness
   is enforced by scripts/checks/react_styles_composed_fresh.py. */
"""

MODULE_HEADER = """\
/* GENERATED by scripts/compose_react_styles.py — do not edit by hand.
   Per-component CSS module for `{name}`. Imports the shared-primitive layer,
   then this component's own rules (cut verbatim from src/styles.css). Shipped by
   the `@liquidify/react/{name}` subpath; carries no unrelated component's
   selectors (enforced by scripts/checks/css_selector_leakage.py). */
"""


def _lines() -> list[str]:
    return STYLES.read_text(encoding="utf-8").split("\n")


def partition() -> list[tuple[str, list[str]]]:
    """Return [(owner, lines)] covering styles.css in original order."""
    lines = _lines()
    n = len(lines)
    bounds = [start for start, _ in SECTIONS]
    out: list[tuple[str, list[str]]] = []
    for idx, (start, owner) in enumerate(SECTIONS):
        end = bounds[idx + 1] - 1 if idx + 1 < len(bounds) else n
        out.append((owner, lines[start - 1 : end]))
    return out


def recompose(parts: list[tuple[str, list[str]]]) -> str:
    """Re-join the partition in original order — must equal styles.css."""
    flat: list[str] = []
    for _, chunk in parts:
        flat.extend(chunk)
    return "\n".join(flat)


def _normalize(text: str) -> str:
    """Collapse 3+ consecutive newlines to one blank line and end on a single
    trailing newline — the composition's chunk joins can stack the blank lines
    the aggregate never has; Biome's CSS formatter rejects those."""
    import re

    return re.sub(r"\n{3,}", "\n\n", text).rstrip("\n") + "\n"


def _shared_body(parts: list[tuple[str, list[str]]]) -> str:
    """Shared-primitive layer text: the token @imports first (CSS requires
    @import to precede rules), then every shared chunk in original order."""
    chunks = [chunk for owner, chunk in parts if owner.startswith("_shared_")]
    body = "\n".join("\n".join(c) for c in chunks)
    return _normalize(SHARED_HEADER + "\n" + body)


def _component_bodies(parts: list[tuple[str, list[str]]]) -> dict[str, str]:
    own: dict[str, list[str]] = {}
    for owner, chunk in parts:
        if owner.startswith("_shared_"):
            continue
        own.setdefault(owner, []).append("\n".join(chunk))
    modules: dict[str, str] = {}
    for name, chunks in own.items():
        imports = ['@import "../shared.css";']
        for dep in COMPONENT_DEPS.get(name, []):
            imports.append(f'@import "./{dep}.css";')
        header = MODULE_HEADER.format(name=name)
        modules[name] = _normalize(header + "\n".join(imports) + "\n\n" + "\n\n".join(chunks))
    return modules


def build() -> dict[Path, str]:
    parts = partition()
    got = recompose(parts)
    want = STYLES.read_text(encoding="utf-8")
    if got != want:
        # Locate first divergence for a useful error.
        gl, wl = got.split("\n"), want.split("\n")
        for i, (a, b) in enumerate(zip(gl, wl)):
            if a != b:
                raise SystemExit(
                    f"partition does not recompose styles.css (line {i + 1}):\n"
                    f"  got : {a!r}\n  want: {b!r}"
                )
        raise SystemExit("partition length mismatch vs styles.css")

    outputs: dict[Path, str] = {OUT_DIR / "shared.css": _shared_body(parts)}
    for name, body in _component_bodies(parts).items():
        outputs[COMPONENTS_DIR / f"{name}.css"] = body
    return outputs


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="verify without writing")
    args = ap.parse_args()

    outputs = build()
    if args.check:
        stale = [p for p, text in outputs.items() if not p.exists() or p.read_text(encoding="utf-8") != text]
        if stale:
            rels = "\n".join(f"  - {p.relative_to(REPO)}" for p in stale)
            print(
                "react style modules are stale — run "
                "`python3 scripts/compose_react_styles.py`:\n" + rels,
                file=sys.stderr,
            )
            return 1
        return 0

    COMPONENTS_DIR.mkdir(parents=True, exist_ok=True)
    for path, text in outputs.items():
        path.write_text(text, encoding="utf-8")
    print(f"wrote {len(outputs)} files under {OUT_DIR.relative_to(REPO)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
