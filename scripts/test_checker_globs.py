"""Meta-test for checker file_globs (A1 / F-4).

The shared component stylesheet lives DIRECTLY in ``src`` —
``packages/@liquidify/react/src/styles.css`` — where every
``.lq-toggle / .lq-slider / .lq-segmented`` rule is authored. A glob of the
form ``packages/*/src/**/*.css`` does NOT match it: ``fnmatch``'s ``*`` crosses
``/``, but the literal ``/`` after ``**`` forces at least one intermediate
directory, so a file sitting directly under ``src`` is silently skipped. That
left the single most important stylesheet unscanned for raw px/colors the
entire time (F-4).

The invariant that closes the whole bug class, going forward, is structural and
checker-agnostic: **any checker that scans a NESTED package-``src`` ``.css``
file must also scan the direct-in-``src`` shared stylesheet.** There is no
legitimate reason to lint ``src/components/x/x.css`` but not ``src/styles.css``.
This test asserts exactly that for every registered checker, so a future
checker that reintroduces the subdir-required form fails here instead of
shipping a hole.
"""

from pathlib import Path

import pytest

from scripts.check import discover_checkers

# The real file the hole hid (F-4) and the two nested probes that a CSS-scanning
# checker would match: a same-named nested stylesheet (catches styles.css-
# specific checkers like padding_symmetry) and an arbitrary nested component
# stylesheet (catches the general CSS scanners).
DIRECT_STYLES = Path("packages/@liquidify/react/src/styles.css")
NESTED_STYLES = Path("packages/@liquidify/react/src/components/toggle/styles.css")
NESTED_COMPONENT_CSS = Path("packages/@liquidify/react/src/components/toggle/toggle.css")

# Checkers that, by name, MUST see the shared stylesheet (explicit guard with a
# readable failure message; the generic test below also covers them).
CSS_SCANNERS_THAT_MUST_SEE_STYLES = {
    "no_raw_css_units",
    "token_refs_exist",
    "contrast_color_only",
    "css_namespaced",
    "glass_root_stamp",
    "padding_symmetry",
}


@pytest.fixture(scope="module")
def checkers():
    return {c.name: c for c in discover_checkers()}


def test_named_css_scanners_match_direct_in_src_styles(checkers):
    for name in CSS_SCANNERS_THAT_MUST_SEE_STYLES:
        assert name in checkers, f"expected checker '{name}' to be registered"
        inst = checkers[name]()
        assert inst.matches(DIRECT_STYLES), (
            f"{name}.file_globs miss the direct-in-src shared stylesheet "
            f"{DIRECT_STYLES} — a 'src/**/*.css'-only glob skips it (F-4). "
            f"Add a 'packages/*/src/*.css' glob. Current globs: {inst.file_globs}"
        )


@pytest.mark.parametrize("nested", [NESTED_STYLES, NESTED_COMPONENT_CSS])
def test_any_nested_css_scanner_also_scans_direct_in_src(checkers, nested):
    """Structural class-wide guard: nested-src CSS scanned ⟹ direct-src scanned."""
    offenders = []
    for name, cls in checkers.items():
        inst = cls()
        if inst.matches(nested) and not inst.matches(DIRECT_STYLES):
            offenders.append(f"{name} (globs={inst.file_globs})")
    assert not offenders, (
        "these checkers scan nested package-src CSS but miss the direct-in-src "
        f"shared stylesheet {DIRECT_STYLES} (the F-4 bug class):\n  "
        + "\n  ".join(offenders)
    )


def test_no_raw_css_units_scans_the_exact_f4_file(checkers):
    # The literal file named in F-4 — the regression that motivated A1.
    inst = checkers["no_raw_css_units"]()
    assert inst.matches(DIRECT_STYLES)
