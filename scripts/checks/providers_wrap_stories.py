"""providers_wrap_stories.py — directive 2 / ADR-0011 enforcement (LQ-534).

Every Storybook story must be wrapped by the engine providers (Theme · Material ·
Backdrop · IncreaseContrast) so each demo is theme-correct and renders the real
engine — never a bare, scheme-locked surface. That wrapping is done once,
globally, by the `glassRootDecorator` registered in the Storybook preview's
`decorators` array. This checker guards that the registration stays in place:
remove it and every story silently loses its <Theme> scope (the dark-mode
regression returns catalog-wide).

Scope: the Storybook preview config (``**/.storybook/preview.ts``).
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

FILE_GLOBS = ("*/.storybook/preview.ts", "*/.storybook/preview.tsx")

# `decorators: [ … glassRootDecorator … ]` — the provider wrapper must be
# registered. Tolerant of whitespace/newlines and other decorators in the array.
DECORATORS_RE = re.compile(r"decorators\s*:\s*\[(?P<body>[^\]]*)\]", re.DOTALL)
PROVIDER_DECORATOR = "glassRootDecorator"


class ProvidersWrapStories(Checker):
    name = "providers_wrap_stories"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for fpath in files:
            try:
                content = fpath.read_text(errors="replace")
            except OSError:
                continue

            match = DECORATORS_RE.search(content)
            if match is None or PROVIDER_DECORATOR not in match.group("body"):
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=f"Storybook preview must register `{PROVIDER_DECORATOR}` in its "
                        "`decorators` array so every story is wrapped by Theme/Material/Backdrop/"
                        "IncreaseContrast (directive 2, ADR-0011). Without it stories lose their "
                        "<Theme> scope and dark mode breaks catalog-wide.",
                        file=fpath,
                        line=1,
                        fix=f"Add {PROVIDER_DECORATOR} to `decorators: [...]` in the preview config",
                    )
                )
        return reports
