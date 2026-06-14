"""css_namespaced.py — global CSS namespace enforcement.

The library ships ONE global stylesheet (the glass engine's ``glass.css`` and
the react package's ``styles.css``) straight into a consumer's document — there
is no CSS-modules / scoping layer. So every author-defined **class selector**
and **``@keyframes`` name** must carry the ``lq-`` namespace prefix. Without it
the published CSS would collide with — or be silently clobbered by — the host
app's own global ``.button`` / ``@keyframes spin`` and the surface would render
wrong on someone else's page.

What is checked (in source ``*.css`` under a package/app ``src/``):
  * every class selector token (``.name``) must start with ``lq-``;
  * every ``@keyframes <name>`` must start with ``lq-``.

What is deliberately NOT a violation:
  * ``:root``, bare tag selectors, ``*``, pseudo-elements/classes — they carry
    no class name to namespace;
  * ``[data-*]`` attribute selectors — already a project-owned ``data-glass-*``
    / ``data-lq-*`` / ``data-*`` vocabulary, governed elsewhere;
  * ``--lq-*`` custom properties and ``var(--…)`` — not selectors;
  * ``url(#…)`` filter references — property values, not id selectors;
  * anything inside a comment or a quoted string.

Generated CSS (``*.generated.css``) is exempt: its names come from the codegen
pipeline, which is policed at the source side.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

# fnmatch (not pathlib glob) backs Checker.matches, and there `*` crosses `/`.
# `packages/*/src/*.css` therefore already covers the scoped layout
# (`packages/@liquidify/glass/src/glass.css` — the `*` swallows `@scope/pkg`),
# while the `**/*.css` variants reach files nested under `src/` subfolders.
FILE_GLOBS = (
    "packages/*/src/*.css",
    "packages/*/src/**/*.css",
    "apps/*/src/*.css",
    "apps/*/src/**/*.css",
)

PREFIX = "lq-"

# A class selector token: a `.` followed by an identifier, but NOT a decimal
# number (e.g. `.5s` is not a selector) and NOT preceded by an identifier char
# (so `1.5rem` / `styles.css`-in-text never matches once strings/comments are
# already stripped). CSS identifiers may start with a letter, `_`, or `-`.
CLASS_TOKEN_RE = re.compile(r"\.(-?[A-Za-z_][\w-]*)")

# `@keyframes <name>` (and the -webkit- prefixed form).
KEYFRAMES_RE = re.compile(
    r"@(?:-webkit-)?keyframes\s+(-?[A-Za-z_][\w-]*)", re.IGNORECASE
)

# At-rule preludes whose body is itself a list of rules (we skip the prelude
# text for class scanning but still descend into the nested rules).
NESTED_AT_RULE_RE = re.compile(
    r"@(media|supports|container|layer|scope)\b", re.IGNORECASE
)


def _strip_comments_and_strings(css: str) -> str:
    """Blank out `/* … */` comments and quoted strings, preserving newlines and
    overall length so byte offsets still map to original line numbers."""

    out = list(css)
    i = 0
    n = len(css)
    while i < n:
        c = css[i]
        if c == "/" and i + 1 < n and css[i + 1] == "*":
            j = css.find("*/", i + 2)
            end = (j + 2) if j != -1 else n
            for k in range(i, end):
                if css[k] != "\n":
                    out[k] = " "
            i = end
            continue
        if c in ("'", '"'):
            quote = c
            j = i + 1
            while j < n:
                if css[j] == "\\":
                    j += 2
                    continue
                if css[j] == quote:
                    j += 1
                    break
                if css[j] == "\n":
                    break
                j += 1
            for k in range(i, min(j, n)):
                if css[k] != "\n":
                    out[k] = " "
            i = j
            continue
        i += 1
    return "".join(out)


def _line_of(text: str, idx: int) -> int:
    return text.count("\n", 0, idx) + 1


class CssNamespaced(Checker):
    name = "css_namespaced"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for fpath in files:
            if fpath.name.endswith(".generated.css"):
                continue
            try:
                content = fpath.read_text(errors="replace")
            except OSError:
                continue
            reports.extend(self._scan(fpath, content))
        return reports

    def _scan(self, fpath: Path, raw: str) -> list[Report]:
        reports: list[Report] = []
        css = _strip_comments_and_strings(raw)

        # 1) @keyframes names.
        for m in KEYFRAMES_RE.finditer(css):
            name = m.group(1)
            if not name.startswith(PREFIX):
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f'@keyframes "{name}" is not namespaced — '
                            f"library animation names must start with "
                            f'"{PREFIX}" so the global stylesheet cannot '
                            f"collide with a consumer's @keyframes"
                        ),
                        file=fpath,
                        line=_line_of(css, m.start()),
                        fix=f"Rename to @keyframes {PREFIX}{name}",
                    )
                )

        # 2) Class selectors. Walk every selector prelude — the text that
        #    immediately precedes a `{` that opens a *rule* (not a declaration
        #    block and not a nested at-rule prelude).
        for m in re.finditer(r"\{", css):
            brace = m.start()
            prev = max(css.rfind("}", 0, brace), css.rfind("{", 0, brace))
            prelude = css[prev + 1 : brace]

            # Skip declaration blocks: we only descend into selectors when the
            # opening brace follows a selector prelude. A `{` whose prelude is
            # empty or is an at-rule prelude carries no class selector tokens.
            if "@" in prelude:
                # @keyframes already handled; @media/@supports/etc. preludes are
                # conditions, never class selectors — skip prelude scanning but
                # the nested rules' own braces are walked by this same loop.
                continue

            for cm in CLASS_TOKEN_RE.finditer(prelude):
                cls = cm.group(1)
                if cls.startswith(PREFIX):
                    continue
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f'Class selector ".{cls}" is not namespaced — '
                            f'library class selectors must start with ".{PREFIX}" '
                            f"so the global stylesheet cannot collide with a "
                            f"consumer's classes"
                        ),
                        file=fpath,
                        line=_line_of(css, prev + 1 + cm.start()),
                        fix=f"Rename to .{PREFIX}{cls}",
                    )
                )

        return reports
