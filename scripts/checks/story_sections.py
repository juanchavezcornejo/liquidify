"""LQ-702 · checker: story_sections.py (ADR-0016 · story taxonomy)

Storybook pages are uniform: the meta ``title`` sits under ``Controls/`` or
``Presentational/`` or ``Composed/``, and every ``<StorySection title=…>`` uses a title drawn
from the sanctioned vocabulary (kept in sync with ``story-kit``'s
``STORY_SECTION_VOCAB``). A bad category or off-vocabulary title is an error; a
missing title or a page with no sections is a (non-blocking) nudge.

Scope: ``packages/@liquidify/react/src/components/<name>/<name>.stories.tsx``.
"""

from scripts.checks._base import Checker
from scripts.checks._component_ast import extract, is_stories
from scripts.lib.report import CheckReport

VOCAB = {
    "Styles",
    "Button style",
    "Checkbox style",
    "As Child",
    "Inline",
    "Sizes",
    "Roles",
    "States",
    "States & Content",
    "Disabled",
    "Interactive flip",
    "Controlled",
    "Labelled row",
    "Icons",
    "Tint palette",
    "Translucent",
    "Palette",
    "Segmented",
    "Wheel",
    "Layout",
    "Placement",
    "Density",
    "Content",
    "Rows",
    "Leading",
    "Tracking",
    "Caller action labels",
    "Segmented browser measurements",
    "Controlled requests",
    "Segmented pointer ownership",
    "Toggle request boundaries",
    "Pointer editing",
    "DatePicker bounds",
    "ColorPicker controlled requests",
}
CATEGORIES = ("Controls/", "Presentational/", "Composed/")


class StorySections(Checker):
    name = "story_sections"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            if not path.as_posix().endswith(".stories.tsx"):
                continue
            if not is_stories(path) or not path.exists():
                continue

            try:
                facts = extract(path)
            except Exception:  # pragma: no cover - parse guard
                continue

            posix = path.as_posix()

            if facts.story_title is None:
                report.add(
                    self.name,
                    "story meta must declare a `title` under `Controls/`, `Presentational/` or `Composed/`.",
                    file=posix,
                    severity="warning",
                )
            elif not facts.story_title.startswith(CATEGORIES):
                report.add(
                    self.name,
                    f'story title "{facts.story_title}" must start with `Controls/`, `Presentational/` or `Composed/`.',
                    file=posix,
                    severity="error",
                )

            for section in facts.story_sections:
                if section not in VOCAB:
                    report.add(
                        self.name,
                        f'StoryBlock title "{section}" is off-vocabulary — extend the VOCAB set in story_sections.py via PR.',
                        file=posix,
                        severity="error",
                    )

            if facts.story_title and facts.story_title.startswith(CATEGORIES) and not facts.story_sections:
                report.add(
                    self.name,
                    "no <StoryBlock> found — group the page into sanctioned sections (Styles, Sizes, …).",
                    file=posix,
                    severity="warning",
                )

        return report
