"""LQ-70B · B8 · checker: regression_corpus.py (bible §12.7)

Give the regression corpus teeth (the L15 class).

§12.7 mandates ``tests/regression/`` — one falsifiable test per fixed bug,
forever, each headed with the originating ``LQ-`` backlink. The directory, the
protocol, and any gate were undelivered ("discipline with zero teeth"). This is
that gate plus the seeded corpus.

Invariants (pre-push, whole-repo):

  * ``tests/regression/`` exists and holds **≥1** regression test.
  * every regression test is named ``RG-<id>-<slug>.test.{ts,tsx}`` (the §12.7 /
    glossary convention).
  * every regression test header carries an ``LQ-<ticket>`` backlink to the
    ticket that documented/fixed the bug.

Error severity — an advisory corpus re-creates exactly the L15 gap. The corpus
ships seeded (non-empty), so the gate is satisfiable from day one.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

REGRESSION_DIR = "tests/regression"

# Accept the bucket-style backlink (LQ-70A) as well as the classic three-digit
# form (LQ-123) — same vocabulary the conventional_commit gate accepts.
LQ_BACKLINK_RE = re.compile(r"\bLQ-(?:\d{3,}|\d{2}[A-Z])\b")
RG_NAME_RE = re.compile(r"^RG-.+\.test\.(?:ts|tsx)$")
HEADER_LINES = 40


class RegressionCorpus(Checker):
    name = "regression_corpus"
    stage = "pre-push"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        cwd = Path.cwd()
        root = cwd / REGRESSION_DIR
        if not root.is_dir():
            return [Report(
                checker=self.name, severity="error",
                message=f"the regression corpus {REGRESSION_DIR}/ does not exist — §12.7 mandates it (L15).",
                file=Path(REGRESSION_DIR),
                fix="Create tests/regression/ with one RG-<id>-<slug>.test.tsx per fixed bug",
            )]

        test_files = sorted(
            p for p in root.iterdir()
            if p.is_file() and (p.name.endswith(".test.ts") or p.name.endswith(".test.tsx"))
        )
        if not test_files:
            return [Report(
                checker=self.name, severity="error",
                message=f"{REGRESSION_DIR}/ is empty — §12.7 mandates ≥1 regression test (one per fixed bug).",
                file=Path(REGRESSION_DIR),
                fix="Seed it with the first RG-<id>-<slug>.test.tsx",
            )]

        reports: list[Report] = []
        for path in test_files:
            rel = path.relative_to(cwd)
            if not RG_NAME_RE.match(path.name):
                reports.append(Report(
                    checker=self.name, severity="error",
                    message=f"{rel}: regression test must be named RG-<id>-<slug>.test.{{ts,tsx}} (§12.7).",
                    file=rel,
                    fix="Rename to RG-<id>-<slug>.test.tsx",
                ))
            header = "\n".join(path.read_text(errors="replace").splitlines()[:HEADER_LINES])
            if not LQ_BACKLINK_RE.search(header):
                reports.append(Report(
                    checker=self.name, severity="error",
                    message=f"{rel}: header has no LQ-<ticket> backlink to the originating bug (§12.7).",
                    file=rel,
                    fix="Add the originating `LQ-NNN` identifier to the file header",
                ))
        return reports
