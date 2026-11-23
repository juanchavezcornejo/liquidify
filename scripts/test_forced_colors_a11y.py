"""Unit tests for scripts/checks/forced_colors_a11y.py · LQ-70B B11."""

from pathlib import Path

from scripts.checks.forced_colors_a11y import (
    NON_INTERACTIVE,
    ForcedColorsA11y,
)

REPO_ROOT = Path(__file__).resolve().parent.parent


def _component(tmp_path, name, *, unit_axe=True, forced_colors=True, has_impl=True):
    d = tmp_path / "packages/@liquidify/react/src/components" / name
    d.mkdir(parents=True)
    if has_impl:
        (d / f"{name}.tsx").write_text("export const C = () => null\n")
    test_body = "expect(await runAxeUnit(container)).toEqual([])" if unit_axe else "expect(true).toBe(true)"
    (d / f"{name}.test.tsx").write_text(f"it('a', () => {{ {test_body} }})\n")
    e2e_body = "await expectForcedColorsFocusRing(page, focus)" if forced_colors else "await page.goto(STORY)"
    (d / f"{name}.e2e.spec.ts").write_text(f"test('a', async () => {{ {e2e_body} }})\n")


class TestRun:
    def test_complete_interactive_passes(self, monkeypatch, tmp_path):
        _component(tmp_path, "toggle", unit_axe=True, forced_colors=True)
        monkeypatch.chdir(tmp_path)
        assert ForcedColorsA11y().run([]) == []

    def test_missing_unit_axe_flagged(self, monkeypatch, tmp_path):
        _component(tmp_path, "toggle", unit_axe=False, forced_colors=True)
        monkeypatch.chdir(tmp_path)
        reports = ForcedColorsA11y().run([])
        assert len(reports) == 1
        assert "unit-tier axe" in reports[0].message
        assert reports[0].severity == "error"

    def test_interactive_missing_forced_colors_flagged(self, monkeypatch, tmp_path):
        _component(tmp_path, "toggle", unit_axe=True, forced_colors=False)
        monkeypatch.chdir(tmp_path)
        reports = ForcedColorsA11y().run([])
        assert len(reports) == 1
        assert "forced-colors" in reports[0].message

    def test_raw_forcedColors_signal_accepted(self, monkeypatch, tmp_path):
        # An e2e that emulates forcedColors directly (not via the shared helper)
        # still satisfies the signal.
        d = tmp_path / "packages/@liquidify/react/src/components/toggle"
        d.mkdir(parents=True)
        (d / "toggle.tsx").write_text("export const C = () => null\n")
        (d / "toggle.test.tsx").write_text("it('a', () => { runAxeUnit(c) })\n")
        (d / "toggle.e2e.spec.ts").write_text("test('a', async () => { await page.emulateMedia({ forcedColors: 'active' }) })\n")
        monkeypatch.chdir(tmp_path)
        assert ForcedColorsA11y().run([]) == []

    def test_non_interactive_exempt_from_forced_colors(self, monkeypatch, tmp_path):
        # progress-indicator has no focus ring: needs unit-axe, NOT forced-colors.
        name = next(iter(NON_INTERACTIVE))
        _component(tmp_path, name, unit_axe=True, forced_colors=False)
        monkeypatch.chdir(tmp_path)
        assert ForcedColorsA11y().run([]) == []

    def test_non_interactive_still_needs_unit_axe(self, monkeypatch, tmp_path):
        name = next(iter(NON_INTERACTIVE))
        _component(tmp_path, name, unit_axe=False, forced_colors=False)
        monkeypatch.chdir(tmp_path)
        reports = ForcedColorsA11y().run([])
        assert len(reports) == 1
        assert "unit-tier axe" in reports[0].message

    def test_non_impl_dir_ignored(self, monkeypatch, tmp_path):
        # A dir with no <name>.tsx is not a component.
        _component(tmp_path, "scratch", unit_axe=False, forced_colors=False, has_impl=False)
        monkeypatch.chdir(tmp_path)
        assert ForcedColorsA11y().run([]) == []

    def test_absent_root_is_noop(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        assert ForcedColorsA11y().run([]) == []


class TestRealTree:
    def test_real_tree_green(self, monkeypatch):
        # Ship-green invariant: every real component carries both proofs today.
        monkeypatch.chdir(REPO_ROOT)
        assert ForcedColorsA11y().run([]) == []


class TestMetadata:
    def test_name_stage_severity(self):
        assert ForcedColorsA11y.name == "forced_colors_a11y"
        assert ForcedColorsA11y.stage == "pre-push"
        assert ForcedColorsA11y.default_severity == "error"

    def test_non_interactive_set(self):
        # The non-focusable components exempt from the forced-colors proof:
        # progress-indicator (role=progressbar), text (typography primitive),
        # sheet (presentational container), empty-state (role=region placeholder
        # view), label (icon+title pairing, a plain <span>), group-box
        # (role=group titled container), gauge (role=meter read-only display),
        # labeled-content (role=group label/value row), and the divider
        # (role=separator) / form (role=group) layout primitives — none take a
        # tab stop.
        assert NON_INTERACTIVE == frozenset(
            {
                "code",
        "figure",
        "heading",
        "divider",
                "empty-state",
                "form",
                "gauge",
                "group-box",
                "label",
                "labeled-content",
                "panel",
                "progress-indicator",
                "sheet",
                "text",
            }
        )
