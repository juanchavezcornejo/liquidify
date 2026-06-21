"""no_raw_refs.py — block raw HIG / Figma reference bundles from the tree.

CLAUDE.md mandates: the orchestrator session never reads raw HIG markdown
or raw Figma JSON — those go through the doc-fetcher / figma-extractor
subagents, whose outputs land at `tmp/refs/<component>(.md|-figma.json)`
and are gitignored. The rule is unobservable at read-time (git cannot see
what an agent reads), so this checker enforces the *materialisation*
contract instead: a raw bundle (file or paste) must never enter the
working tree. Removing the source removes the temptation.

Two enforcement vectors:

1. **Path-level**: forbid staged paths that match the agent-private bundle
   conventions. These directories are gitignored already; this gate
   catches a `git add -f` slip or an out-of-convention location.

2. **Content-level**: forbid staged text files whose contents contain the
   verbatim doc-fetcher / figma-extractor bundle signatures — i.e. someone
   pasted the raw bundle into spec.md or a source comment instead of
   digesting it. The phrases used as signatures are template-specific
   enough to make false positives implausible.

Failure surfaces during pre-commit with a remediation hint pointing at
the digested spec / ADR-0005 (Apple HIG authoritative).
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

FORBIDDEN_PATH_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"^tmp/refs(/|$)"),
    re.compile(r"(^|/)refs-cache/"),
    re.compile(r"(^|/)hig-raw/"),
    re.compile(r"(^|/)figma-raw/"),
    re.compile(r"(^|/)[^/]+-figma\.json$"),
    re.compile(r"(^|/)[^/]+-hig-raw\.md$"),
    # Raw simulator captures from the demo-app are agent-private (ADR-0027).
    # They are gitignored; this catches a `git add -f` slip.
    re.compile(r"(^|/)refs/sim(/|$)"),
    re.compile(r"(^|/)[^/]+\.sim\.png$"),
)

SCANNABLE_SUFFIXES: tuple[str, ...] = (
    ".md", ".mdx", ".ts", ".tsx", ".js", ".jsx", ".json",
)

BUNDLE_HEADER_RE = re.compile(r"^#\s+.+\s+reference bundle\s*$", re.MULTILINE)
FETCHED_LINE_RE = re.compile(r"^Fetched:\s*\d{4}-\d{2}-\d{2}", re.MULTILINE)

DOC_BUNDLE_SECTION_PAIRS: tuple[tuple[str, str], ...] = (
    ("## Apple HIG", "## React / web"),
    ("## Apple HIG", "## WAI-ARIA"),
)

FIGMA_SCHEMA_KEYS: tuple[str, ...] = ('"radii"', '"effects"', '"platform"')

CONTENT_SCAN_MAX_BYTES = 64 * 1024


def _path_forbidden(rel_posix: str) -> re.Pattern[str] | None:
    for pat in FORBIDDEN_PATH_PATTERNS:
        if pat.search(rel_posix):
            return pat
    return None


def _content_signature(path: Path, text: str) -> str | None:
    suffix = path.suffix.lower()

    if suffix in {".md", ".mdx"}:
        if BUNDLE_HEADER_RE.search(text) and FETCHED_LINE_RE.search(text):
            return "doc-fetcher bundle header + Fetched: line"
        for left, right in DOC_BUNDLE_SECTION_PAIRS:
            if left in text and right in text:
                return f"doc-fetcher section pair ({left!r} + {right!r})"

    if suffix == ".json":
        if all(key in text for key in FIGMA_SCHEMA_KEYS):
            return "figma-extractor schema keys (radii + effects + platform)"

    return None


class NoRawRefs(Checker):
    name = "no_raw_refs"
    stage = "pre-commit"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()

        for f in files:
            rel = f.as_posix()
            forbidden = _path_forbidden(rel)
            if forbidden is not None:
                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"raw reference bundle path staged ({rel}) — matches "
                        f"forbidden pattern /{forbidden.pattern}/"
                    ),
                    file=f,
                    fix=(
                        "raw HIG/Figma bundles belong in tmp/refs/ (gitignored) "
                        "and are produced by doc-fetcher / figma-extractor "
                        "subagents. The orchestrator consumes the digested "
                        "spec.md instead. See CLAUDE.md and ADR-0005."
                    ),
                ))
                continue

            if f.suffix.lower() not in SCANNABLE_SUFFIXES:
                continue

            abs_path = cwd / f
            try:
                with abs_path.open("rb") as fh:
                    raw = fh.read(CONTENT_SCAN_MAX_BYTES)
            except (FileNotFoundError, OSError):
                continue
            try:
                text = raw.decode("utf-8", errors="replace")
            except UnicodeDecodeError:
                continue

            sig = _content_signature(f, text)
            if sig is None:
                continue

            reports.append(Report(
                checker=self.name,
                severity="error",
                message=(
                    f"raw reference-bundle signature found in {rel}: {sig}"
                ),
                file=f,
                fix=(
                    "the orchestrator session must not paste raw HIG/Figma "
                    "bundles into committed files. Digest the bundle into "
                    "spec.md prose or token JSON. CLAUDE.md / ADR-0005."
                ),
            ))

        return reports
