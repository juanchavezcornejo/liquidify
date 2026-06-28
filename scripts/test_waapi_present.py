"""Unit tests for scripts/checks/waapi_present.py."""

from pathlib import Path

from scripts.checks.waapi_present import WaapiPresent

REPO_ROOT = Path(__file__).resolve().parent.parent


def _make_component(tmp_path, name, files):
    comp_dir = tmp_path / "packages/@liquidify/react/src/components" / name
    comp_dir.mkdir(parents=True)
    for fname, content in files.items():
        (comp_dir / fname).write_text(content)
    return comp_dir


def _make_glass(tmp_path, files):
    d = tmp_path / "packages/@liquidify/glass/src"
    d.mkdir(parents=True, exist_ok=True)
    for fname, content in files.items():
        (d / fname).write_text(content)
    return d


class TestClean:
    def test_no_components_dir_passes(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        assert WaapiPresent().run([]) == []

    def test_non_animated_component_is_exempt(self, monkeypatch, tmp_path):
        _make_component(
            tmp_path,
            "Badge",
            {
                "Badge.tsx": "export const Badge = () => <span className='lq-badge' />\n",
                "Badge.test.tsx": "it('renders', () => {})\n",
            },
        )
        monkeypatch.chdir(tmp_path)
        assert WaapiPresent().run([]) == []

    def test_animation_none_reset_is_not_motion(self, monkeypatch, tmp_path):
        # `animation: none` / `transition: none` are reset blocks, not motion;
        # they must not trip the gate.
        _make_component(
            tmp_path,
            "Reset",
            {
                "Reset.tsx": "export const Reset = () => <div className='lq-reset' />\n",
                "Reset.css": ".lq-reset { animation: none; transition: none; }\n",
                "Reset.test.tsx": "it('renders', () => {})\n",
            },
        )
        monkeypatch.chdir(tmp_path)
        assert WaapiPresent().run([]) == []

    def test_motion_with_waapi_assertion_passes(self, monkeypatch, tmp_path):
        _make_component(
            tmp_path,
            "Switch",
            {
                "Switch.tsx": "// uses var(--lq-duration-quick)\nexport const Switch = () => null\n",
                "Switch.test.tsx": "it('animates', () => { expect(el.getAnimations()).toHaveLength(1) })\n",
            },
        )
        monkeypatch.chdir(tmp_path)
        assert WaapiPresent().run([]) == []


class TestRejections:
    def test_motion_without_waapi_assertion_flagged(self, monkeypatch, tmp_path):
        _make_component(
            tmp_path,
            "Switch",
            {
                "Switch.tsx": "// uses var(--lq-easing-spring-snappy)\nexport const Switch = () => null\n",
                "Switch.test.tsx": "it('renders', () => { expect(true).toBe(true) })\n",
            },
        )
        monkeypatch.chdir(tmp_path)
        reports = WaapiPresent().run([])
        assert len(reports) == 1
        assert "no Web Animations API assertion" in reports[0].message

    def test_motion_via_css_transition_flagged(self, monkeypatch, tmp_path):
        _make_component(
            tmp_path,
            "Sheet",
            {
                "Sheet.tsx": "export const Sheet = () => <div className='lq-sheet' />\n",
                "Sheet.css": ".lq-sheet { transition: opacity var(--lq-duration-quick); }\n",
                "Sheet.test.tsx": "it('renders', () => {})\n",
            },
        )
        monkeypatch.chdir(tmp_path)
        reports = WaapiPresent().run([])
        assert any("no Web Animations API assertion" in r.message for r in reports)

    def test_motion_without_test_file_flagged(self, monkeypatch, tmp_path):
        _make_component(
            tmp_path,
            "Switch",
            {"Switch.tsx": "// var(--lq-duration-smooth)\nexport const Switch = () => null\n"},
        )
        monkeypatch.chdir(tmp_path)
        reports = WaapiPresent().run([])
        assert any("no Switch.test.tsx" in r.message for r in reports)


class TestGlassControllers:
    """B17 — the glass rAF controllers (stepSpring) must verify motion too."""

    def test_controller_with_scheduler_test_passes(self, monkeypatch, tmp_path):
        _make_glass(tmp_path, {
            "liquid-lens.ts": "import { stepSpring } from '@liquidify/motion'\nexport const x = () => stepSpring(s, p, dt)\n",
            "liquid-lens.test.ts": "const { scheduler, tick } = fake(); createScheduler({}); tick(0.016)\n",
        })
        monkeypatch.chdir(tmp_path)
        assert WaapiPresent().run([]) == []

    def test_controller_without_raf_assertion_flagged(self, monkeypatch, tmp_path):
        _make_glass(tmp_path, {
            "warp-controller.ts": "import { stepSpring } from '@liquidify/motion'\n",
            "warp-controller.test.ts": "it('constructs', () => { expect(createWarpController(o)).toBeDefined() })\n",
        })
        monkeypatch.chdir(tmp_path)
        reports = WaapiPresent().run([])
        assert any("never steps the scheduler" in r.message for r in reports)

    def test_controller_without_test_flagged(self, monkeypatch, tmp_path):
        _make_glass(tmp_path, {"liquid-lens.ts": "import { stepSpring } from '@liquidify/motion'\n"})
        monkeypatch.chdir(tmp_path)
        reports = WaapiPresent().run([])
        assert any("no liquid-lens.test.ts" in r.message for r in reports)

    def test_non_motion_glass_module_exempt(self, monkeypatch, tmp_path):
        # The microtask coalescer is not rAF spring motion → exempt.
        _make_glass(tmp_path, {"coalesce.ts": "export const coalesce = () => queueMicrotask(fn)\n"})
        monkeypatch.chdir(tmp_path)
        assert WaapiPresent().run([]) == []

    def test_real_glass_controllers_verify_motion(self, monkeypatch):
        monkeypatch.chdir(REPO_ROOT)
        reports = WaapiPresent().run([])
        glass = [r for r in reports if "glass controller" in r.message]
        assert glass == [], [(str(r.file), r.message) for r in glass]
