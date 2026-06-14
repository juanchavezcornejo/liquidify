"""Unit tests for scripts/checks/no_story_styling.py (ADR-0022, LQ-534)."""

from pathlib import Path

from scripts.checks.no_story_styling import NoStoryStyling

REPO_ROOT = Path(__file__).resolve().parent.parent


def _run(tmp_path: Path, content: str) -> list:
    src = tmp_path / "Probe.stories.tsx"
    src.write_text(content)
    return NoStoryStyling(changed_files=[], stage="pre-commit").run([src])


CLEAN = """
import { Caption, Stack } from "@liquidify/react/story-kit"
import { Dropdown } from "../../lab/FlagshipMotion"

function DropdownPage() {
  return (
    <Stack>
      <Caption>A themed caption.</Caption>
      <Dropdown />
    </Stack>
  )
}
"""


def test_clean_catalog_story_passes(tmp_path):
    assert _run(tmp_path, CLEAN) == []


def test_inline_style_is_flagged(tmp_path):
    reports = _run(tmp_path, 'function P() { return <div style={{ padding: 8 }}>x</div> }\n')
    assert len(reports) == 1
    assert "style" in reports[0].message.lower()


def test_classname_is_flagged(tmp_path):
    reports = _run(tmp_path, 'function P() { return <div className="row">x</div> }\n')
    assert len(reports) == 1
    assert "classname" in reports[0].message.lower()


def test_engine_motion_tokens_are_out_of_scope():
    checker = NoStoryStyling(changed_files=[], stage="pre-commit")
    # Top-level dev-tooling inspectors are the ADR-0022 carve-out.
    for name in ("Engine", "Motion", "Tokens"):
        assert checker.matches(Path(f"apps/playground/src/stories/{name}.stories.tsx")) is False
    # Catalog stories are in scope.
    assert checker.matches(Path("apps/playground/src/stories/components/Dropdown.stories.tsx")) is True
    assert checker.matches(Path("packages/@liquidify/react/src/components/button/button.stories.tsx")) is True


def test_real_catalog_stories_are_clean():
    checker = NoStoryStyling(changed_files=[], stage="pre-commit")
    catalog = [
        *(REPO_ROOT / "apps/playground/src/stories/components").glob("*.stories.tsx"),
        REPO_ROOT / "packages/@liquidify/react/src/components/button/button.stories.tsx",
    ]
    reports = checker.run(catalog)
    assert reports == [], [(str(r.file), r.line, r.message) for r in reports]
