"""Unit tests for scripts/checks/story_id_exists.py (P0.A2 / §16.7 / LQ-audit).

The bug this gate exists to prevent: `share-link.e2e.spec.ts` navigated to
`/iframe.html?id=controls-sharelink--disabled` and `...--enabled`, but
`share-link.stories.tsx` only exported `Default` — Storybook rendered "story
not found" and every assertion downstream ran against an empty/error page,
so the state-baseline gate for that component verified nothing while staying
green.

The checker pairs each `<name>.e2e.spec.ts` with its sibling
`<name>.stories.tsx`, computes the CSF story-id Storybook itself would produce
(`toId(kebab(title), kebab(exportName))` joined by `--`) for every exported
story, and flags any `id=<story-id>` referenced in a `page.goto(...)` /
literal string in the spec that is NOT in that set — a spec can never target a
nonexistent story again.
"""

from pathlib import Path

import pytest

from scripts.checks.story_id_exists import StoryIdExists

COMPONENT_DIR = Path("packages/@liquidify/react/src/components/widget")


def _write_pair(tmp_path: Path, *, stories_body: str, spec_body: str) -> tuple[Path, Path]:
    comp_dir = tmp_path / COMPONENT_DIR
    comp_dir.mkdir(parents=True)
    stories = comp_dir / "widget.stories.tsx"
    spec = comp_dir / "widget.e2e.spec.ts"
    stories.write_text(stories_body)
    spec.write_text(spec_body)
    return stories, spec


def _run(spec: Path) -> list:
    return StoryIdExists(changed_files=[], stage="pre-push").run([spec])


VALID_STORIES = """
const meta = {
  title: "Controls/Widget",
}
export default meta

export const Default = { render: renderPage }
export const Disabled = { args: { disabled: true } }
"""


def test_spec_targeting_an_exported_story_passes(tmp_path):
    _, spec = _write_pair(
        tmp_path,
        stories_body=VALID_STORIES,
        spec_body="""
import { test } from "@playwright/test"
const STORY = "/iframe.html?id=controls-widget--default&viewMode=story"
test("renders", async ({ page }) => { await page.goto(STORY) })
""",
    )
    assert _run(spec) == []


def test_spec_targeting_a_second_exported_story_passes(tmp_path):
    _, spec = _write_pair(
        tmp_path,
        stories_body=VALID_STORIES,
        spec_body="""
import { test } from "@playwright/test"
test("disabled state", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-widget--disabled&viewMode=story")
})
""",
    )
    assert _run(spec) == []


# The share-link bug, reproduced exactly: two navigated ids that were never
# exported by the sibling stories file.
def test_nonexistent_story_id_is_flagged(tmp_path):
    _, spec = _write_pair(
        tmp_path,
        stories_body=VALID_STORIES,
        spec_body="""
import { test } from "@playwright/test"
test("disabled twin", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-widget--enabled&viewMode=story")
})
""",
    )
    reports = _run(spec)
    assert len(reports) == 1
    assert "controls-widget--enabled" in reports[0].message
    assert reports[0].severity == "error"


def test_multiple_nonexistent_ids_each_reported(tmp_path):
    _, spec = _write_pair(
        tmp_path,
        stories_body=VALID_STORIES,
        spec_body="""
import { test } from "@playwright/test"
test("a", async ({ page }) => { await page.goto("/iframe.html?id=controls-widget--enabled") })
test("b", async ({ page }) => { await page.goto("/iframe.html?id=controls-widget--missing") })
""",
    )
    reports = _run(spec)
    ids = {r.message for r in reports}
    assert len(reports) == 2
    assert any("controls-widget--enabled" in m for m in ids)
    assert any("controls-widget--missing" in m for m in ids)


def test_typo_in_component_segment_is_flagged(tmp_path):
    # A plausible near-miss: right export, wrong component slug.
    _, spec = _write_pair(
        tmp_path,
        stories_body=VALID_STORIES,
        spec_body="""
import { test } from "@playwright/test"
test("typo", async ({ page }) => { await page.goto("/iframe.html?id=controls-widgt--default") })
""",
    )
    reports = _run(spec)
    assert len(reports) == 1
    assert "controls-widgt--default" in reports[0].message


def test_missing_sibling_stories_file_is_flagged_not_silently_skipped(tmp_path):
    comp_dir = tmp_path / COMPONENT_DIR
    comp_dir.mkdir(parents=True)
    spec = comp_dir / "widget.e2e.spec.ts"
    spec.write_text(
        """
import { test } from "@playwright/test"
test("x", async ({ page }) => { await page.goto("/iframe.html?id=controls-widget--default") })
"""
    )
    reports = _run(spec)
    assert len(reports) == 1
    assert "stories" in reports[0].message.lower()


def test_shared_integration_spec_validates_each_component_story(tmp_path):
    src = tmp_path / "packages/@liquidify/react/src"
    shared = src / "shared"
    shared.mkdir(parents=True)
    (shared / "overlays.stories.tsx").write_text(
        'export default {title: "Shared/Overlays"}\nexport const Interactions = {}'
    )
    component = src / "components/widget"
    component.mkdir(parents=True)
    (component / "widget.stories.tsx").write_text(VALID_STORIES)
    spec = shared / "context-verification.e2e.spec.ts"
    spec.write_text(
        'page.goto("/iframe.html?id=shared-overlays--interactions")\n'
        'page.goto("/iframe.html?id=controls-widget--disabled")'
    )
    assert _run(spec) == []
    spec.write_text(spec.read_text() + '\npage.goto("/iframe.html?id=controls-widget--missing")')
    reports = _run(spec)
    assert len(reports) == 1
    assert "controls-widget--missing" in reports[0].message


def test_component_spec_cannot_borrow_another_components_story(tmp_path):
    _, spec = _write_pair(
        tmp_path,
        stories_body=VALID_STORIES,
        spec_body='page.goto("/iframe.html?id=controls-other--default")',
    )
    (spec.parent / "other.stories.tsx").write_text(
        'export default {title: "Controls/Other"}\nexport const Default = {}'
    )
    assert len(_run(spec)) == 1


def test_fix_hint_names_the_valid_exports(tmp_path):
    _, spec = _write_pair(
        tmp_path,
        stories_body=VALID_STORIES,
        spec_body="""
import { test } from "@playwright/test"
test("x", async ({ page }) => { await page.goto("/iframe.html?id=controls-widget--enabled") })
""",
    )
    reports = _run(spec)
    assert reports[0].fix is not None
    assert "controls-widget--default" in reports[0].fix
    assert "controls-widget--disabled" in reports[0].fix


class TestStoryNameFromExportStartCase:
    """Storybook 8.6 computes a story id as
    ``toId(title, storyNameFromExport(exportKey))`` — and
    ``storyNameFromExport`` runs ``toStartCaseStr`` first, so a PascalCase /
    camelCase export name is word-split BEFORE the id sanitizer collapses the
    inserted spaces to hyphens (``AsChildDisabled`` → ``As Child Disabled`` →
    ``as-child-disabled``). The checker must reproduce that, or it flags a
    correct multi-word navigation as targeting a nonexistent story.
    """

    MULTIWORD_STORIES = """
const meta = {
  title: "Controls/Button",
}
export default meta

export const Default = { render: renderPage }
export const AsChildDisabled = { render: renderPage }
"""

    def test_multiword_export_matches_startcased_storybook_id(self, tmp_path):
        # The real Storybook id is hyphenated between the word boundaries.
        _, spec = _write_pair(
            tmp_path,
            stories_body=self.MULTIWORD_STORIES,
            spec_body="""
import { test } from "@playwright/test"
test("asChild disabled", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-button--as-child-disabled&viewMode=story")
})
""",
        )
        assert _run(spec) == []

    def test_naive_concatenated_id_is_flagged(self, tmp_path):
        # The pre-fix (buggy) slug — a bare lowercase concatenation with no
        # word boundaries — is NOT a real Storybook id and must be rejected.
        _, spec = _write_pair(
            tmp_path,
            stories_body=self.MULTIWORD_STORIES,
            spec_body="""
import { test } from "@playwright/test"
test("wrong slug", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-button--aschilddisabled&viewMode=story")
})
""",
        )
        reports = _run(spec)
        assert len(reports) == 1
        assert "controls-button--aschilddisabled" in reports[0].message

    def test_single_word_export_behavior_pinned(self, tmp_path):
        # A single-word export start-cases to itself, so its id is unchanged —
        # the fix must not regress the common case.
        _, spec = _write_pair(
            tmp_path,
            stories_body=self.MULTIWORD_STORIES,
            spec_body="""
import { test } from "@playwright/test"
test("default", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-button--default&viewMode=story")
})
""",
        )
        assert _run(spec) == []

    def test_number_boundary_matches_storybook_id(self, tmp_path):
        # toStartCaseStr also splits at letter↔digit boundaries (Title3 →
        # "Title 3" → title-3), so pin one digit case too.
        _, spec = _write_pair(
            tmp_path,
            stories_body="""
const meta = { title: "Presentational/Text" }
export default meta
export const Title3 = { render: renderPage }
""",
            spec_body="""
import { test } from "@playwright/test"
test("title3", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-text--title-3&viewMode=story")
})
""",
        )
        assert _run(spec) == []


# The real button false-positive, pinned directly against the repo tree: the
# spec navigates to `controls-button--as-child-disabled` (the id Storybook
# actually mints from the `AsChildDisabled` export), which the pre-fix checker
# mis-computed as `controls-button--aschilddisabled` and flagged.
class TestRealButtonRegressionFixed:
    def test_button_e2e_only_targets_exported_stories(self):
        repo_root = Path(__file__).resolve().parent.parent
        spec = repo_root / "packages/@liquidify/react/src/components/button/button.e2e.spec.ts"
        if not spec.exists():
            pytest.skip("button component not present")
        reports = StoryIdExists(changed_files=[], stage="pre-push").run([spec])
        assert reports == [], [r.message for r in reports]


class TestMetadata:
    def test_name_and_stage(self):
        assert StoryIdExists.name == "story_id_exists"
        assert StoryIdExists.stage == "pre-push"


# The real share-link regression, pinned directly against the repo tree so a
# future re-introduction of the bug (or a new component repeating it) fails
# here without needing a synthetic fixture.
class TestRealShareLinkRegressionFixed:
    def test_share_link_e2e_only_targets_exported_stories(self):
        repo_root = Path(__file__).resolve().parent.parent
        spec = (
            repo_root
            / "packages/@liquidify/react/src/components/share-link/share-link.e2e.spec.ts"
        )
        if not spec.exists():
            pytest.skip("share-link component not present")
        reports = StoryIdExists(changed_files=[], stage="pre-push").run([spec])
        assert reports == [], [r.message for r in reports]


# The label false-positive, pinned directly against the repo tree: the
# stories file has a TSDoc comment mentioning `` `title:` `` (a code span)
# BEFORE the real meta.title, and the component's own `title` prop is also
# set inside `args` — either one, matched naively, mis-derives the CSF title
# slug and flags every correct navigation in label.e2e.spec.ts.
class TestRealLabelRegressionFixed:
    def test_label_e2e_only_targets_exported_stories(self):
        repo_root = Path(__file__).resolve().parent.parent
        spec = repo_root / "packages/@liquidify/react/src/components/label/label.e2e.spec.ts"
        if not spec.exists():
            pytest.skip("label component not present")
        reports = StoryIdExists(changed_files=[], stage="pre-push").run([spec])
        assert reports == [], [r.message for r in reports]


class TestCommentAndIndirectionHandling:
    # Reproduces the exact label.stories.tsx shape: a TSDoc code-span
    # mentioning `title:` above the real meta, and a component-own `title`
    # prop set via args to a named constant (not the CSF meta title).
    STORIES_WITH_DECOY_COMMENT_AND_ARGS_TITLE = """
// A comment mentioning the `title:` key in
// `args` below carries an `identifier` value node, not a `string` one.
const DEFAULT_TITLE = "Settings"

const meta = {
  title: "Presentational/Label",
  component: Label,
  args: {
    title: DEFAULT_TITLE,
    variant: "titleAndIcon",
  },
}
export default meta

export const Default = { render: renderPage }
"""

    def test_comment_mentioning_title_key_is_not_mistaken_for_meta_title(self, tmp_path):
        _, spec = _write_pair(
            tmp_path,
            stories_body=self.STORIES_WITH_DECOY_COMMENT_AND_ARGS_TITLE,
            spec_body="""
import { test } from "@playwright/test"
test("renders", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-label--default")
})
""",
        )
        assert _run(spec) == []

    def test_nested_args_title_never_used_as_meta_title(self, tmp_path):
        # If the checker ever regresses to picking up args.title instead of
        # meta.title, the slug becomes `settings--default` (wrong) instead
        # of `presentational-label--default` (correct) — assert the wrong
        # slug is NOT what validates.
        _, spec = _write_pair(
            tmp_path,
            stories_body=self.STORIES_WITH_DECOY_COMMENT_AND_ARGS_TITLE,
            spec_body="""
import { test } from "@playwright/test"
test("wrong slug", async ({ page }) => {
  await page.goto("/iframe.html?id=settings--default")
})
""",
        )
        reports = _run(spec)
        assert len(reports) == 1
        assert "settings--default" in reports[0].message


def test_variant_spec_falls_back_to_component_stories_file(tmp_path):
    """`widget.checkbox.e2e.spec.ts` has no `widget.checkbox.stories.tsx` —
    variant stories are exported from the component's own stories file, so the
    checker must resolve ids against `widget.stories.tsx` instead of flagging
    the sibling as missing."""
    comp_dir = tmp_path / COMPONENT_DIR
    comp_dir.mkdir(parents=True)
    (comp_dir / "widget.stories.tsx").write_text(
        """
const meta = {
  title: "Controls/Widget",
}
export default meta

export const Default = { render: renderPage }
export const Checkbox = { render: renderCheckboxPage }
"""
    )
    spec = comp_dir / "widget.checkbox.e2e.spec.ts"
    spec.write_text(
        """
import { test } from "@playwright/test"
const STORY = "/iframe.html?id=controls-widget--checkbox&viewMode=story"
test("renders", async ({ page }) => { await page.goto(STORY) })
"""
    )
    assert _run(spec) == []


def test_variant_spec_bad_id_still_flagged_via_fallback(tmp_path):
    comp_dir = tmp_path / COMPONENT_DIR
    comp_dir.mkdir(parents=True)
    (comp_dir / "widget.stories.tsx").write_text(
        """
const meta = {
  title: "Controls/Widget",
}
export default meta

export const Default = { render: renderPage }
"""
    )
    spec = comp_dir / "widget.checkbox.e2e.spec.ts"
    spec.write_text(
        """
import { test } from "@playwright/test"
const STORY = "/iframe.html?id=controls-widget--checkbox&viewMode=story"
test("renders", async ({ page }) => { await page.goto(STORY) })
"""
    )
    reports = _run(spec)
    assert len(reports) == 1
    assert "controls-widget--checkbox" in reports[0].message


def test_component_regression_spec_can_target_shared_companion_story(tmp_path):
    _, spec = _write_pair(tmp_path, stories_body=VALID_STORIES, spec_body='page.goto("/iframe.html?id=internal-widget--regression")')
    shared = spec.parent.parent.parent / "shared"
    shared.mkdir()
    (shared / "widget-regressions.stories.tsx").write_text('const meta = { title: "Internal/Widget" }; export default meta;\nexport const Regression = {}')
    assert _run(spec) == []
    spec.write_text('page.goto("/iframe.html?id=internal-widget--missing")')
    assert len(_run(spec)) == 1


def test_shared_spec_checks_full_inventory_even_with_a_same_named_story(tmp_path):
    root = tmp_path / "packages/@liquidify/react/src"
    shared = root / "shared"
    shared.mkdir(parents=True)
    (shared / "contrast.stories.tsx").write_text('const meta = {title:"Internal/Contrast"};export default meta;\nexport const Default = {}')
    (root / "slider.stories.tsx").write_text('const meta = {title:"Controls/Slider"};export default meta;\nexport const Default = {}')
    spec = shared / "contrast.e2e.spec.ts"
    spec.write_text('page.goto("/iframe.html?id=controls-slider--default")')
    assert _run(spec) == []


def test_literal_loop_story_variants_are_all_verified(tmp_path):
    stories, spec = _write_pair(tmp_path,
        stories_body='const meta = {title:"Controls/Widget"};export default meta;\nexport const ConditionalBody = {};\nexport const ConditionalSection = {};',
        spec_body='for (const variant of ["body", "section"] as const) { page.goto(`/iframe.html?id=controls-widget--conditional-${variant}`) }')
    assert _run(spec) == []
    spec.write_text('for (const variant of ["body", "missing"] as const) { page.goto(`/iframe.html?id=controls-widget--conditional-${variant}`) }')
    reports = _run(spec)
    assert len(reports) == 1
    assert "controls-widget--conditional-missing" in reports[0].message
