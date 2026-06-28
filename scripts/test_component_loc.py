"""Unit tests for scripts/checks/component_loc.py · LQ-70B B19."""

from pathlib import Path

from scripts.checks.component_loc import (
    DEFAULT_CEILING,
    OVERRIDES,
    ComponentLoc,
)


def _impl(tmp_path, name: str, non_blank: int) -> Path:
    d = tmp_path / "packages/@liquidify/react/src/components" / name
    d.mkdir(parents=True)
    p = d / f"{name}.tsx"
    p.write_text("\n".join(f"const l{i} = {i}" for i in range(non_blank)) + "\n")
    return Path("packages/@liquidify/react/src/components") / name / f"{name}.tsx"


class TestRun:
    def test_under_ceiling_passes(self, monkeypatch, tmp_path):
        rel = _impl(tmp_path, "toggle", DEFAULT_CEILING - 1)
        monkeypatch.chdir(tmp_path)
        assert ComponentLoc().run([rel]) == []

    def test_at_ceiling_passes(self, monkeypatch, tmp_path):
        rel = _impl(tmp_path, "toggle", DEFAULT_CEILING)
        monkeypatch.chdir(tmp_path)
        assert ComponentLoc().run([rel]) == []

    def test_over_ceiling_blocks(self, monkeypatch, tmp_path):
        rel = _impl(tmp_path, "toggle", DEFAULT_CEILING + 1)
        monkeypatch.chdir(tmp_path)
        reports = ComponentLoc().run([rel])
        assert len(reports) == 1
        assert reports[0].severity == "error"
        assert f"{DEFAULT_CEILING}-line component-source ceiling" in reports[0].message

    def test_grandfathered_override_applies(self, monkeypatch, tmp_path):
        # picker under its override passes even though it is way over the default.
        rel = _impl(tmp_path, "picker", OVERRIDES["picker"] - 1)
        monkeypatch.chdir(tmp_path)
        assert ComponentLoc().run([rel]) == []

    def test_grandfathered_over_override_blocks_with_ratchet_message(self, monkeypatch, tmp_path):
        rel = _impl(tmp_path, "picker", OVERRIDES["picker"] + 1)
        monkeypatch.chdir(tmp_path)
        reports = ComponentLoc().run([rel])
        assert len(reports) == 1
        assert "grandfathered override" in reports[0].message

    def test_test_and_story_files_ignored(self, monkeypatch, tmp_path):
        d = tmp_path / "packages/@liquidify/react/src/components/toggle"
        d.mkdir(parents=True)
        for sib in ("toggle.test.tsx", "toggle.stories.tsx"):
            (d / sib).write_text("\n".join(f"l{i}" for i in range(900)) + "\n")
        monkeypatch.chdir(tmp_path)
        rels = [
            Path("packages/@liquidify/react/src/components/toggle/toggle.test.tsx"),
            Path("packages/@liquidify/react/src/components/toggle/toggle.stories.tsx"),
        ]
        assert ComponentLoc().run(rels) == []


class TestMetadata:
    def test_name_stage_severity(self):
        assert ComponentLoc.name == "component_loc"
        assert ComponentLoc.stage == "pre-commit"
        assert ComponentLoc.default_severity == "error"

    def test_overrides_are_above_default(self):
        for v in OVERRIDES.values():
            assert v > DEFAULT_CEILING
