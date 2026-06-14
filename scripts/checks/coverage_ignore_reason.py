"""coverage_ignore_reason.py — ADR-0002 enforcement (LQ-534).

The 100% line floor (ADR-0002) is only honest if every coverage-ignore
directive carries a justification. A bare ``/* v8 ignore next */`` silently
drops a line from the floor with no record of *why* it is unreachable — which
is precisely the coverage-theater the mutation probe is meant to defeat. Every
``v8 ignore``, ``c8 ignore`` or ``istanbul ignore`` directive in shipped source
must therefore spell out a reason.

A reason is any explanatory text after the directive (and its optional line
count):

  * a non-empty parenthetical:  ``/* v8 ignore next (SSR guard) */``
  * a ``--`` / ``:`` / em-dash trailing note with words:
    ``/* v8 ignore next -- unreachable defensive branch */``

A bare directive — nothing after it but whitespace, the closing ``*/``, an
empty ``()``, or a dash with no words — is flagged.

Scope: ``.ts`` / ``.tsx`` files under ``packages/*/src``. Test files
(``*.test.*``, ``*.spec.*``, ``*.e2e.*``) are out of scope: an ignore there
does not move the production floor. Generated / vendored trees (``build/``,
``storybook-static/``, ``dist/``) never reach ``packages/*/src`` so are
excluded by construction.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

# fnmatch (used by Checker.matches) treats ``*`` as matching ``/`` too, so a
# single ``packages/*/src/*.ts`` already spans both the scoped-package depth
# (``@liquidify/glass``) and nested subdirs (``layers/…``). The precise scope
# is re-asserted in code (``_in_package_src`` + the ``.ts/.tsx`` suffix) so the
# loose glob never lets a wrong file through.
FILE_GLOBS = ("packages/*/src/*.ts", "packages/*/src/*.tsx")

# A coverage-ignore directive: tool + "ignore" + kind + optional count, then
# whatever trails before the comment terminator. The trailing capture group is
# inspected to decide whether a justification is present.
DIRECTIVE_RE = re.compile(
    r"(?P<directive>(?:v8|c8|istanbul)\s+ignore\s+"
    r"(?:next|start|stop|file|if|else)(?:\s+\d+)?)"
    r"(?P<rest>[^\n]*)",
    re.IGNORECASE,
)

# A justification: a parenthetical containing a word char, or a `--` / `:` /
# em-dash lead-in followed by a word char somewhere after.
REASON_RE = re.compile(r"\([^)]*\w[^)]*\)|(?:--|:|—)\s*\S*\w")

# Test / spec files are out of scope.
TEST_SUFFIX_RE = re.compile(r"\.(test|spec|e2e)\.[tj]sx?$", re.IGNORECASE)


def _strip_comment_tail(rest: str) -> str:
    """Drop a trailing ``*/`` (block) so it is not mistaken for a reason."""
    end = rest.find("*/")
    return rest[:end] if end != -1 else rest


class CoverageIgnoreReason(Checker):
    name = "coverage_ignore_reason"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    @staticmethod
    def _in_package_src(filepath: Path) -> bool:
        parts = filepath.parts
        try:
            src_idx = parts.index("src")
        except ValueError:
            return False
        return src_idx >= 2 and "packages" in parts[:src_idx]

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for fpath in files:
            if TEST_SUFFIX_RE.search(fpath.name):
                continue
            if not self._in_package_src(fpath):
                continue
            try:
                content = fpath.read_text(errors="replace")
            except OSError:
                continue
            reports.extend(self._scan(fpath, content))
        return reports

    def _scan(self, fpath: Path, source: str) -> list[Report]:
        reports: list[Report] = []
        for m in DIRECTIVE_RE.finditer(source):
            directive = re.sub(r"\s+", " ", m.group("directive")).strip()
            rest = _strip_comment_tail(m.group("rest"))
            if REASON_RE.search(rest):
                continue
            line = source.count("\n", 0, m.start()) + 1
            reports.append(
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f'Coverage-ignore directive "{directive}" has no reason '
                        f"— a bare ignore silently drops a line from the 100% "
                        f"floor (ADR-0002); every ignore must justify itself"
                    ),
                    file=fpath,
                    line=line,
                    fix=(
                        "Add a justification, e.g. "
                        f"`{directive} -- <why this line is unreachable>` "
                        f"or `{directive} (<why>)`"
                    ),
                )
            )
        return reports
