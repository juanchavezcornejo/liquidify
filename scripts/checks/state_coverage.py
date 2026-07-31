"""LQ-702 · checker: state_coverage.py

Every row of a component spec's ``## States`` table must be exercised by a
test: the state name must appear in ``<name>.test.tsx`` or
``<name>.e2e.spec.ts`` — as a test title or a ``data-<state>`` assertion. Ties
the spec's state matrix to real coverage beyond the raw coverage %.

Severity is ``warning`` (so a first full-tree push of legacy components is not
blocked); ``--strict`` — which ``/fix`` runs — escalates it to a failure.

Scope (pre-push): component ``spec.md`` files in the change set.
"""

import re

from scripts.checks._base import Checker
from scripts.checks._component_ast import component_of
from scripts.lib.report import CheckReport

ROW_RE = re.compile(r"^\|\s*`?([A-Za-z][\w-]*)`?\s*\|")
# `## States` carries two tables: the state list, then the transition matrix.
# The row regex reads the first cell of BOTH, so the matrix contributes its
# `From` header and its `any` wildcard (the row standing for "every state").
# Neither names a state a test could assert. `from` slipped through unnoticed
# because it substring-matches the `import … from …` in every test file; `any`
# does not, and rejected a push on a spec whose states were all covered.
_SKIP_TOKENS = {"state", "behaviour", "behavior", "from", "any"}


def _states_from_spec(spec_text: str) -> list[str]:
    states: list[str] = []
    in_states = False
    for line in spec_text.splitlines():
        if line.startswith("## "):
            in_states = line.strip() == "## States"
            continue
        if in_states:
            m = ROW_RE.match(line.strip())
            if m:
                tok = m.group(1).lower()
                if tok not in _SKIP_TOKENS:
                    states.append(tok)
    return states


class StateCoverage(Checker):
    name = "state_coverage"
    stages = ["pre-push"]
    severity = "warning"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            c = component_of(path)
            if not c or c[1] != "spec.md" or not path.exists():
                continue
            name, comp_dir = c[0], path.parent

            # A spec-only folder (parked component: spec.md alone, no
            # implementation and no test files) has no tests that could cover
            # its states — docs-only changes there don't warn.
            if not any(
                (comp_dir / fn).exists()
                for fn in (f"{name}.tsx", f"{name}.test.tsx", f"{name}.e2e.spec.ts")
            ):
                continue

            try:
                states = _states_from_spec(path.read_text(encoding="utf-8"))
            except (OSError, UnicodeDecodeError):
                continue
            if not states:
                continue

            haystack = ""
            for fn in (f"{name}.test.tsx", f"{name}.e2e.spec.ts"):
                fp = comp_dir / fn
                if fp.exists():
                    try:
                        haystack += fp.read_text(encoding="utf-8").lower()
                    except (OSError, UnicodeDecodeError):
                        pass

            for st in states:
                if st not in haystack and f"data-{st}" not in haystack:
                    report.add(
                        self.name,
                        f'state "{st}" from spec ## States has no matching test assertion.',
                        file=path.as_posix(),
                        severity="warning",
                    )

        return report
