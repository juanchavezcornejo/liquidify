"""Unit tests for scripts/checks/padding_symmetry.py (ADR-0026, LQ-712).

A control's thumb/indicator inset on both axes must derive from one
``--lq-<comp>-pad`` token, so the horizontal and vertical thumb↔track gaps are
equal by construction. The checker keys off the pad token name and asserts
BOTH the vertical height (`track-h − 2·pad`) and the horizontal inset reference
that one pad.
"""

from pathlib import Path

from scripts.checks.padding_symmetry import PaddingSymmetry

REPO_ROOT = Path(__file__).resolve().parent.parent


def _run(tmp_path: Path, content: str) -> list:
    src = tmp_path / "packages" / "@liquidify" / "react" / "src" / "styles.css"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(content)
    return PaddingSymmetry(changed_files=[], stage="pre-commit").run([src])


# A Toggle-like control: ONE pad token feeds the vertical thumb height
# (`track-h − 2·pad`) AND the horizontal rest inset (via the hpad alias, which
# is itself just the pad token). The two thumb↔track gaps are equal by
# construction. This is the shape every control must satisfy.
PASS_SINGLE_PAD = """
.lq-toggle {
  --lq-toggle-pad: var(--lq-space-2);
  --lq-toggle-hpad: var(--lq-toggle-pad, var(--lq-space-2));
  --lq-toggle-track-h: var(--lq-space-32);
  --lq-toggle-thumb-h: calc(var(--lq-toggle-track-h) - 2 * var(--lq-toggle-pad));
}
"""

# Same, but the horizontal inset references the pad DIRECTLY (no alias hop) —
# the Slider/Segmented shape. Still single-pad, still passes.
PASS_DIRECT_PAD = """
.lq-slider {
  --lq-slider-pad: calc(var(--lq-space-8) + var(--lq-space-2));
  --lq-slider-thumb-w: var(--lq-space-32);
  --lq-slider-track-h: var(--lq-hit-target-touch);
  --lq-slider-thumb-h: calc(var(--lq-slider-track-h) - 2 * var(--lq-slider-pad));
  --lq-slider-clamp-rest: calc(var(--lq-slider-thumb-w) / 2 + var(--lq-slider-pad));
}
"""


def test_single_pad_both_axes_passes(tmp_path):
    assert _run(tmp_path, PASS_SINGLE_PAD) == []


def test_direct_pad_horizontal_passes(tmp_path):
    assert _run(tmp_path, PASS_DIRECT_PAD) == []


# FAIL 1 — separate horizontal source: the horizontal clamp is a bare half-pill
# (`thumb-w / 2`) with no pad term, so the end-gap is set independently of the
# vertical gap and the two axes can diverge.
FAIL_SEPARATE_HORIZONTAL = """
.lq-slider {
  --lq-slider-pad: var(--lq-space-8);
  --lq-slider-thumb-w: var(--lq-space-32);
  --lq-slider-track-h: var(--lq-hit-target-touch);
  --lq-slider-thumb-h: calc(var(--lq-slider-track-h) - 2 * var(--lq-slider-pad));
  --lq-slider-clamp-rest: calc(var(--lq-slider-thumb-w) / 2);
}
"""


def test_separate_horizontal_source_is_flagged(tmp_path):
    reports = _run(tmp_path, FAIL_SEPARATE_HORIZONTAL)
    assert len(reports) == 1
    assert "clamp-rest" in reports[0].message
    assert "half-pill" in reports[0].message


# FAIL 2 — per-size diverging inset: a [data-size] override re-declares the
# vertical thumb height WITHOUT the pad term, so at that size the top/bottom gap
# no longer equals the pad.
FAIL_PER_SIZE_DIVERGING = """
.lq-toggle {
  --lq-toggle-pad: var(--lq-space-2);
  --lq-toggle-hpad: var(--lq-toggle-pad, var(--lq-space-2));
  --lq-toggle-track-h: var(--lq-space-32);
  --lq-toggle-thumb-h: calc(var(--lq-toggle-track-h) - 2 * var(--lq-toggle-pad));
}
.lq-toggle[data-size="small"] {
  --lq-toggle-thumb-h: var(--lq-space-16);
}
"""


def test_per_size_diverging_inset_is_flagged(tmp_path):
    reports = _run(tmp_path, FAIL_PER_SIZE_DIVERGING)
    assert len(reports) == 1
    assert "thumb-h" in reports[0].message
    assert "override" in reports[0].message


# FAIL 3 — missing pad token: a control insets the thumb from the track
# (`track-h − 2·X`, an unambiguous two-edge inset) but never declares a single
# `--lq-<comp>-pad` anchor — so the two axes have no shared source to keep their
# gaps equal. The `X` here is a raw half-track expression, not a pad token.
FAIL_MISSING_PAD = """
.lq-segmented {
  --lq-segmented-track-h: var(--lq-space-32);
  --lq-segmented-rest-h: calc(
    var(--lq-segmented-track-h) - 2 * var(--lq-space-2)
  );
  --lq-segmented-col-w: calc(100% / 3 - 2 * var(--lq-space-2));
}
"""


def test_missing_pad_token_is_flagged(tmp_path):
    reports = _run(tmp_path, FAIL_MISSING_PAD)
    assert len(reports) == 1
    assert "no --lq-segmented-pad token" in reports[0].message


# A control that DOES declare the pad token but whose vertical inset is a
# hardcoded token (not `track-h − 2·pad`) — the vertical gap comes from a
# different source than the horizontal one, so the axes can diverge.
FAIL_VERTICAL_NOT_FROM_PAD = """
.lq-segmented {
  --lq-segmented-pad: var(--lq-space-2);
  --lq-segmented-track-h: var(--lq-space-32);
  --lq-segmented-rest-h: var(--lq-space-24);
  --lq-segmented-col-w: calc(100% / 3 - 2 * var(--lq-segmented-pad));
}
"""


def test_vertical_inset_not_from_pad_is_flagged(tmp_path):
    reports = _run(tmp_path, FAIL_VERTICAL_NOT_FROM_PAD)
    assert len(reports) == 1
    assert "rest-h" in reports[0].message
    assert "both edges" in reports[0].message


PADLESS_BLOCK = """
.lq-button {
  --lq-button-track-h: var(--lq-space-32);
  height: var(--lq-button-track-h);
}
"""


def test_block_without_pad_or_inset_is_not_a_control(tmp_path):
    # No `--lq-<comp>-pad` AND no `track-h − 2·X` inset ⇒ not a two-axis
    # control ⇒ outside the rule (no false positive on a plain box).
    assert _run(tmp_path, PADLESS_BLOCK) == []


# A control that declares the pad token but no thumb/indicator height at all is
# missing the vertical inset entirely — flagged.
FAIL_NO_VERTICAL = """
.lq-toggle {
  --lq-toggle-pad: var(--lq-space-2);
  --lq-toggle-hpad: var(--lq-toggle-pad);
}
"""


def test_pad_without_vertical_inset_is_flagged(tmp_path):
    reports = _run(tmp_path, FAIL_NO_VERTICAL)
    assert any("no vertical thumb" in r.message for r in reports)


# A control with a pad token + a vertical inset but no horizontal inset source
# at all — the left/right end-gap is unanchored.
FAIL_NO_HORIZONTAL = """
.lq-toggle {
  --lq-toggle-pad: var(--lq-space-2);
  --lq-toggle-track-h: var(--lq-space-32);
  --lq-toggle-thumb-h: calc(var(--lq-toggle-track-h) - 2 * var(--lq-toggle-pad));
}
"""


def test_pad_without_horizontal_inset_is_flagged(tmp_path):
    reports = _run(tmp_path, FAIL_NO_HORIZONTAL)
    assert any("no horizontal rest inset" in r.message for r in reports)


def test_real_styles_css_passes(tmp_path):
    # The real component stylesheet after ff0f80f unified each control on a
    # single pad token — it must be GREEN.
    styles = (
        REPO_ROOT / "packages" / "@liquidify" / "react" / "src" / "styles.css"
    )
    reports = PaddingSymmetry(changed_files=[], stage="pre-commit").run([styles])
    assert reports == [], [f"{r.file}:{r.line}: {r.message}" for r in reports]


# --------------------------------------------------------------------------
# §6.8 / §16.5 — explicit moving-thumb registry (the "vestigial checker
# anchors" fix).
#
# `padding_symmetry.py:51` currently infers moving-control geometry from ANY
# component that happens to declare a `--lq-<comp>-pad` token, with no notion
# of which components actually own a moving thumb/indicator. Static,
# presentational components (EmptyState, Gauge, DisclosureGroup,
# LabeledContent, GroupBox, Card, Form, Section) were forced to grow FAKE
# `--lq-<comp>-track-h` / `-thumb-h` / `-hpad` "vestigial checker anchor"
# declarations — CSS with no rendering purpose, authored solely to satisfy
# this checker's over-broad inference (styles.css ~5175–6370, each block
# explicitly commented "vestigial checker anchor").
#
# Fix: scope the checker to an explicit registry of components that own a
# real moving thumb/indicator (Toggle, Slider, SegmentedControl, Picker, …) —
# or infer only from selectors that apply the pad token to a REAL moving
# element — so a non-registry component's `-pad` token (declared for any
# other legitimate reason, e.g. plain content padding) is never required to
# carry a fake thumb/track/hpad trio.
# --------------------------------------------------------------------------

# A presentational component's `-pad` token is ordinary content padding, not a
# thumb/indicator inset — it has NO track-h/thumb-h at all. Today this trips
# BOTH the "no vertical inset" and "no horizontal inset" errors even though
# the component has no moving element to keep symmetric.
NON_CONTROL_PLAIN_PAD = """
.lq-empty-state {
  --lq-empty-state-pad: var(--lq-space-24);
  padding-block: var(--lq-empty-state-pad, var(--lq-space-24));
  padding-inline: var(--lq-empty-state-pad, var(--lq-space-24));
}
"""


def test_non_registry_component_with_plain_pad_token_is_not_flagged(tmp_path):
    # EmptyState is not a moving-thumb control (no Sizes axis, no thumb, no
    # track) — a `-pad` token it owns for ordinary content padding must not
    # be required to carry a fake thumb/track pair.
    reports = _run(tmp_path, NON_CONTROL_PLAIN_PAD)
    assert reports == [], [r.message for r in reports]


# Real controls (Toggle-shaped) must still be enforced — the registry scope
# must not accidentally exempt everything.
def test_registry_component_missing_horizontal_inset_still_flagged(tmp_path):
    reports = _run(tmp_path, FAIL_NO_HORIZONTAL)
    assert any("no horizontal rest inset" in r.message for r in reports)


# Meta-test (explicitly required, §6.8/§16.5): "a static presentational
# component needs no fake track/thumb tokens". Pinned against the REAL
# production stylesheet's documented vestigial-anchor components — once the
# checker is scoped by registry, these fake anchors serve no purpose and must
# be deleted; this test enforces that cleanup by asserting the components have
# NO `--lq-<comp>-track-h` / `-thumb-h` declarations left at all.
STATIC_PRESENTATIONAL_COMPONENTS = (
    "empty-state",
    "gauge",
    "disclosure-group",
    "labeled-content",
    "group-box",
    "card",
    "form",
    "section",
)


def test_static_presentational_components_carry_no_vestigial_thumb_tokens():
    styles = (
        REPO_ROOT / "packages" / "@liquidify" / "react" / "src" / "styles.css"
    )
    content = styles.read_text()
    offenders = []
    for comp in STATIC_PRESENTATIONAL_COMPONENTS:
        for suffix in ("track-h", "thumb-h"):
            token = f"--lq-{comp}-{suffix}"
            if token in content:
                offenders.append(token)
    assert offenders == [], (
        "Static presentational components still declare vestigial "
        f"checker-only thumb/track tokens: {offenders}. These exist only to "
        "satisfy padding_symmetry's over-broad inference (§6.8/§16.5) — once "
        "the checker is scoped to an explicit moving-thumb registry, delete "
        "these fake declarations from styles.css."
    )
