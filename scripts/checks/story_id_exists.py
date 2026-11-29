"""story_id_exists.py — P0.A2 / §16.7 / §12 gate table (LQ-audit).

The bug this gate exists to prevent: ``share-link.e2e.spec.ts`` navigated to
``/iframe.html?id=controls-sharelink--disabled`` and ``...--enabled``, but
``share-link.stories.tsx`` only exported ``Default`` — Storybook rendered
"story not found" and every assertion downstream ran against an empty/error
page, so the state-baseline gate for that component verified nothing while
staying green.

This checker pairs each ``<name>.e2e.spec.ts`` with its sibling
``<name>.stories.tsx``, computes the CSF story-id Storybook itself would
produce (``toId(title, storyNameFromExport(exportName))`` — the export name
start-cased into words before the id sanitizer, joined by ``--``) for
every exported story, and flags any ``id=<story-id>`` referenced in a
``page.goto(...)``/literal string in the spec that is NOT in that set — a
spec can never target a nonexistent story again.
Shared integration specs without a sibling validate against the package's
complete story inventory, since they intentionally combine components.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

FILE_GLOBS = (
    "packages/*/src/**/*.e2e.spec.ts",
)

# Matches a whole string OR template literal (used both to preserve string
# contents while stripping comments, and to skip over strings while
# depth-counting braces so a stray '{'/'}' inside a string never desyncs the
# scan).
_STRING_RE = re.compile(
    r'"(?:[^"\\]|\\.)*"' r"|'(?:[^'\\]|\\.)*'" r"|`(?:[^`\\]|\\.)*`",
    re.DOTALL,
)
_COMMENT_OR_STRING_RE = re.compile(
    r"(?P<string>" + _STRING_RE.pattern + r")"
    r"|(?P<line>//[^\n]*)"
    r"|(?P<block>/\*.*?\*/)",
    re.DOTALL,
)

META_OPEN_RE = re.compile(r"\b(?:const\s+meta\s*=|export\s+default)\s*(\{)")
EXPORT_CONST_RE = re.compile(r"""^\s*export\s+const\s+([A-Za-z_$][\w$]*)\s*[:=]""", re.MULTILINE)
STORY_ID_RE = re.compile(r"""id=([a-z0-9]+(?:-[a-z0-9]+)*--[a-z0-9]+(?:-[a-z0-9]+)*)""")
CONST_ASSIGN_TEMPLATE = r"""const\s+{name}\s*=\s*["'`]([^"'`]+)["'`]"""

_NON_ALNUM_RE = re.compile(r"[^a-z0-9]+")

# ``toStartCaseStr`` (@storybook/core ``src/csf/toStartCaseStr.ts``), replicated
# verbatim — the word-boundary splitter ``storyNameFromExport`` applies to an
# export key before ``toId`` sanitizes it. The sequence and each regex mirror
# the shipped implementation exactly.
_SC_CAMEL3_RE = re.compile(r"([^\n])([A-Z])([a-z])")
_SC_CAMEL2_RE = re.compile(r"([a-z])([A-Z])")
_SC_ALPHA_NUM_RE = re.compile(r"([a-z])([0-9])", re.IGNORECASE)
_SC_NUM_ALPHA_RE = re.compile(r"([0-9])([a-z])", re.IGNORECASE)
_SC_WORD_START_RE = re.compile(r"(\s|^)(\w)")
_SC_SPACES_RE = re.compile(r" +")


def _start_case(name: str) -> str:
    """``storyNameFromExport`` = ``toStartCaseStr``: split ``_``/``-``/``.`` and
    camelCase/PascalCase/letter↔digit boundaries into spaced words, then
    title-case each. ``AsChildDisabled`` → ``As Child Disabled``; ``Title3`` →
    ``Title 3``; a single word (``Default``) is unchanged."""
    s = name.replace("_", " ").replace("-", " ").replace(".", " ")
    s = _SC_CAMEL3_RE.sub(lambda m: f"{m.group(1)} {m.group(2)}{m.group(3)}", s)
    s = _SC_CAMEL2_RE.sub(lambda m: f"{m.group(1)} {m.group(2)}", s)
    s = _SC_ALPHA_NUM_RE.sub(lambda m: f"{m.group(1)} {m.group(2)}", s)
    s = _SC_NUM_ALPHA_RE.sub(lambda m: f"{m.group(1)} {m.group(2)}", s)
    s = _SC_WORD_START_RE.sub(lambda m: f"{m.group(1)}{m.group(2).upper()}", s)
    s = _SC_SPACES_RE.sub(" ", s)
    return s.strip()


def _kebab(name: str) -> str:
    """Storybook's ``toId`` sanitizer (``@storybook/csf``): lowercase, collapse
    runs of non-alphanumerics to a single hyphen, trim edges. NOT camelCase-
    aware on its own — it is the export NAME that is ``storyNameFromExport``-
    split into words first (see ``_start_case``); a raw title is sanitized as-is
    (``Controls/ShareLink`` → ``controls-sharelink``)."""
    s = name.lower()
    s = _NON_ALNUM_RE.sub("-", s)
    return s.strip("-")


def _stories_path_for(spec: Path) -> Path:
    name = spec.name
    assert name.endswith(".e2e.spec.ts")
    base = name[: -len(".e2e.spec.ts")]
    sibling = spec.with_name(f"{base}.stories.tsx")
    if not sibling.exists() and "." in base:
        # Variant spec (`toggle.checkbox.e2e.spec.ts`): the variant's stories
        # are exported from the component's own stories file, not a sibling —
        # resolve ids against `toggle.stories.tsx` instead.
        component = base.split(".", 1)[0]
        fallback = spec.with_name(f"{component}.stories.tsx")
        if fallback.exists():
            return fallback
    return sibling


def _strip_comments(src: str) -> str:
    """Drop // and /* */ comments while leaving string/template contents
    (and line numbers, for block comments) intact — a `title:` mentioned
    inside a TSDoc comment (e.g. a code span like `` `title:` ``) must never
    be mistaken for the CSF meta object's actual title key."""

    def _repl(m: re.Match) -> str:
        if m.group("string") is not None:
            return m.group("string")
        if m.group("line") is not None:
            return ""
        return "\n" * m.group("block").count("\n")

    return _COMMENT_OR_STRING_RE.sub(_repl, src)


def _matching_brace(src: str, open_idx: int) -> int:
    """Index of the ``}`` matching the ``{`` at ``open_idx``, skipping over
    string/template contents so braces embedded in strings don't desync the
    depth count."""
    depth = 0
    i = open_idx
    n = len(src)
    while i < n:
        c = src[i]
        if c in ("\"", "'", "`"):
            m = _STRING_RE.match(src, i)
            if m:
                i = m.end()
                continue
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return -1


def _top_level_value(body: str, key: str) -> str | None:
    """Find ``key: value`` as a DIRECT (depth-1) member of the object literal
    ``body`` (``body[0] == '{'``, ``body[-1]`` its matching ``}``) — never a
    key nested inside a sub-object (e.g. ``args: { title: ... }``). Returns
    the string value, or ``IDENT:<name>`` if the value is a bare identifier
    (constant indirection) rather than a literal."""
    depth = 0
    i = 0
    n = len(body)
    while i < n:
        c = body[i]
        if c in ("\"", "'", "`"):
            m = _STRING_RE.match(body, i)
            if m:
                i = m.end()
                continue
        if c in "{[(":
            depth += 1
            i += 1
            continue
        if c in "}])":
            depth -= 1
            i += 1
            continue
        if depth == 1 and body.startswith(key, i):
            prev = body[i - 1] if i > 0 else ""
            nxt = body[i + len(key)] if i + len(key) < n else ""
            if not (prev.isalnum() or prev in "_$") and not (nxt.isalnum() or nxt in "_$"):
                k = i + len(key)
                while k < n and body[k] in " \t\r\n":
                    k += 1
                if k < n and body[k] == ":":
                    k += 1
                    while k < n and body[k] in " \t\r\n":
                        k += 1
                    if k < n and body[k] in ("\"", "'", "`"):
                        sm = _STRING_RE.match(body, k)
                        if sm:
                            return sm.group(0)[1:-1]
                    ident_m = re.match(r"[A-Za-z_$][\w$]*", body[k:])
                    if ident_m:
                        return f"IDENT:{ident_m.group(0)}"
        i += 1
    return None


def _resolve_title(stories_src: str) -> str:
    """The CSF ``title`` Storybook itself would read: the meta object's own
    top-level ``title`` key (never a nested ``args.title`` — components whose
    own prop happens to be named ``title``, e.g. Label, must not collide),
    with a comment strip pass first and constant-indirection resolution
    (``title: DEFAULT_TITLE``) second."""
    clean = _strip_comments(stories_src)
    meta_m = META_OPEN_RE.search(clean)
    if not meta_m:
        return ""
    open_idx = meta_m.end(1) - 1
    close_idx = _matching_brace(clean, open_idx)
    if close_idx == -1:
        return ""
    body = clean[open_idx : close_idx + 1]
    value = _top_level_value(body, "title")
    if value is None:
        return ""
    if value.startswith("IDENT:"):
        ident = value[len("IDENT:") :]
        pattern = CONST_ASSIGN_TEMPLATE.format(name=re.escape(ident))
        m = re.search(pattern, clean)
        return m.group(1) if m else ""
    return value


def _valid_story_ids(stories_src: str) -> set[str]:
    title = _resolve_title(stories_src)
    title_slug = _kebab(title)

    clean = _strip_comments(stories_src)
    ids: set[str] = set()
    for m in EXPORT_CONST_RE.finditer(clean):
        export_name = m.group(1)
        if export_name == "default":
            continue
        # Storybook: toId(title, storyNameFromExport(exportName)) — the export
        # name is start-cased into words BEFORE the id sanitizer runs, so a
        # PascalCase export produces a hyphenated id (AsChildDisabled →
        # as-child-disabled), never a bare concatenation.
        ids.add(f"{title_slug}--{_kebab(_start_case(export_name))}")
    return ids


class StoryIdExists(Checker):
    name = "story_id_exists"
    file_globs = FILE_GLOBS
    stage = "pre-push"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for spec in files:
            reports.extend(self._check_spec(spec))
        return reports

    def _check_spec(self, spec: Path) -> list[Report]:
        try:
            spec_src = spec.read_text(errors="replace")
        except OSError:
            return []

        stories_path = _stories_path_for(spec)
        # Component specs can use owned regression companions in shared/;
        # integration specs in shared/ can exercise the whole package.
        source_root = next((parent for parent in spec.parents if parent.name == "src"), None)
        if source_root and spec.parent.name == "shared":
            stories_paths = sorted(source_root.rglob("*.stories.tsx"))
        else:
            component = spec.parent.name
            stories_paths = sorted(spec.parent.glob(f"{component}*.stories.tsx"))
            if source_root:
                stories_paths += sorted((source_root / "shared").glob(f"{component}*.stories.tsx"))
            if not stories_paths and stories_path.exists():
                stories_paths = [stories_path]
        if not stories_paths:
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"No sibling stories file found at {stories_path} for "
                        f"{spec} — cannot verify the story IDs it navigates to"
                    ),
                    file=spec,
                )
            ]

        valid_ids: set[str] = set()
        for source in stories_paths:
            try:
                valid_ids.update(_valid_story_ids(source.read_text(errors="replace")))
            except OSError:
                return [
                    Report(
                        checker=self.name,
                        severity="error",
                        message=f"Could not read stories file {source}",
                        file=spec,
                    )
                ]
        source_name = "the package story inventory"
        fix = None
        if valid_ids:
            fix = "Exported story IDs: " + ", ".join(sorted(valid_ids))

        reports: list[Report] = []
        seen: set[str] = set()
        for lineno, line in enumerate(spec_src.splitlines(), start=1):
            for m in STORY_ID_RE.finditer(line):
                story_id = m.group(1)
                # Resolve literal loop variants instead of treating the prefix
                # of `...--conditional-${variant}` as a complete story ID.
                dynamic = re.match(r"(-?)\$\{(\w+)\}", line[m.end():])
                if dynamic:
                    loop = re.search(
                        rf"for\s*\(\s*const\s+{re.escape(dynamic[2])}\s+of\s*\[([^]]+)\]",
                        _strip_comments(spec_src),
                    )
                    values = [value.group(0)[1:-1] for value in _STRING_RE.finditer(loop[1])] if loop else []
                    if values:
                        missing = [story_id + dynamic[1] + value for value in values
                                   if story_id + dynamic[1] + value not in valid_ids]
                        if not missing:
                            continue
                        story_id = ", ".join(missing)
                if story_id in valid_ids:
                    continue
                key = (story_id, lineno)
                if key in seen:
                    continue
                seen.add(key)
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"{spec.name} navigates to story id "
                            f"'{story_id}' which is not exported by "
                            f"{source_name}"
                        ),
                        file=spec,
                        line=lineno,
                        fix=fix,
                    )
                )
        return reports
