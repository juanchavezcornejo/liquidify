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
  * Lint specificity ordering is disabled only for this aggregate and its
    generated parts: separate component/state selectors intentionally share
    target suffixes without being overrides. Their source order is preserved;
    formatting, selector leakage, scoping and token gates remain enforced.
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
# Boundaries must be at the top level, on blank-line / banner seams. The
# structural guard rejects cuts inside rules; recomposition verifies byte identity.
SECTIONS: list[tuple[int, str]] = [
    (1, "_shared_header"),
    (52, "button"),
    (632, "toggle"),
    (653, "_shared_thumb"),
    (667, "toggle"),
    (1252, "_shared_progress_geom"),
    (1289, "slider"),
    (1639, "_shared_tint"),
    (1728, "slider"),
    (1780, "stepper"),
    (2028, "_shared_focus_ring"),
    (2070, "icon"),
    (2180, "segmented-control"),
    (2750, "text-field"),
    (3177, "progress-indicator"),
    (3510, "_shared_popover"),
    (3585, "picker"),
    (4429, "menu"),
    (4661, "_shared_forced_colors"),
    (4701, "text"),
    (4948, "_shared_overlay"),
    (5060, "_shared_modal"),
    (5112, "sheet"),
    (5343, "_shared_popup"),
    (5509, "alert"),
    (5638, "dialog"),
    (5789, "action-sheet"),
    (5906, "popover"),
    (5949, "tooltip"),
    (5972, "_shared_menu_row"),
    (6031, "context-menu"),
    (6086, "menu"),
    (6229, "empty-state"),
    (6342, "gauge"),
    (6871, "disclosure-group"),
    (7069, "labeled-content"),
    (7133, "link"),
    (7198, "label"),
    (7241, "group-box"),
    (7327, "_shared_solid"),
    (7406, "_shared_card"),
    (7434, "form"),
    (7548, "divider"),
    (7616, "date-picker"),
    (7889, "page-control"),
    (8130, "banner"),
    (8377, "text-editor"),
    (8543, "tabs"),
    (8960, "color-picker"),
    (9104, "panel"),
    (9156, "sidebar"),
    (9416, "control-group"),
    (9543, "bar-layout"),
    (9658, "minimizable-bar-region"),
    (9691, "expandable-bar-region"),
    (9719, "navigation-split-view"),
    (9787, "app-bar"),
    (9795, "navigation-split-view"),
    (10188, "app-bar"),
    (10191, "list"),
    (10343, "heading"),
    (10349, "code"),
    (10360, "figure"),
    (10379, "table"),
    (10649, "code-block"),
    (10752, "navigation-stack"),
    (10823, "navigation-split-view"),
    (10869, "code-block"),
    (10873, "table"),
    (10877, "navigation-split-view"),
]

# Components that reuse another component's selectors as descendants (genuine
# cross-component composition, not leakage). Their module declares the
# dependency explicitly so the subpath still resolves those classes.
COMPONENT_DEPS: dict[str, list[str]] = {
    # Toggle's checkbox labels render Text through the shared TextLabel helper.
    "toggle": ["text"],
    # ProgressIndicator's primitive labels and labelProps use Text's CSS axes.
    "progress-indicator": ["text"],
    "heading": ["text"],
    "table": ["button", "disclosure-group", "slider", "text", "toggle"],
    "code-block": ["button", "icon", "text"],
    "code": ["text"],
    "figure": ["text"],
    "navigation-stack": ["button", "icon"],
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
    "app-bar": ["bar-layout", "minimizable-bar-region", "expandable-bar-region"],
    "minimizable-bar-region": ["button"],
    "expandable-bar-region": ["button"],
    "navigation-split-view": ["app-bar", "bar-layout", "minimizable-bar-region", "button", "icon", "text"],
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
    own.setdefault("app-bar", [])
    modules: dict[str, str] = {}
    for name, chunks in own.items():
        imports = ['@import "../shared.css";']
        for dep in COMPONENT_DEPS.get(name, []):
            imports.append(f'@import "./{dep}.css";')
        header = MODULE_HEADER.format(name=name)
        modules[name] = _normalize(header + "\n".join(imports) + "\n\n" + "\n\n".join(chunks))
    return modules


def _verify_section_boundaries(source: str) -> None:
    """A byte-identical partition can still split a CSS rule across modules."""
    import re

    # Ignore braces in comments and quoted strings (including escaped quotes).
    tokens = iter(re.finditer(r"/\*[\s\S]*?\*/|\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*'|[{}]", source))
    token = next(tokens, None)
    lines = source.splitlines(keepends=True)
    offsets = [0]
    for line in lines:
        offsets.append(offsets[-1] + len(line))
    depth = 0
    for start, owner in SECTIONS:
        if start < 1 or start > len(lines):
            raise SystemExit(f"invalid CSS section boundary {owner}: line {start}")
        while token is not None and token.start() < offsets[start - 1]:
            if token.group() == "{":
                depth += 1
            elif token.group() == "}":
                depth -= 1
            token = next(tokens, None)
        if depth != 0:
            raise SystemExit(f"CSS section {owner} at line {start} starts inside a CSS block; update SECTIONS")


def build() -> dict[Path, str]:
    _verify_section_boundaries(STYLES.read_text(encoding="utf-8"))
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
    # Renamed or removed public components must not leave shipped CSS behind.
    # Only files owned by this generator are candidates for pruning.
    obsolete = [
        path for path in COMPONENTS_DIR.glob("*.css")
        if path not in outputs
        and path.read_text(encoding="utf-8").startswith("/* GENERATED by scripts/compose_react_styles.py")
    ]
    if args.check:
        stale = [p for p, text in outputs.items() if not p.exists() or p.read_text(encoding="utf-8") != text]
        stale.extend(obsolete)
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
    for path in obsolete:
        path.unlink()
    print(f"wrote {len(outputs)} files under {OUT_DIR.relative_to(REPO)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
