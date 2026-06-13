"""LQ-702 · checker: controlled_props.py (ADR-0017)

A value-bearing control exposes one fixed state API: a controlled value
(`value` or `checked`), its uncontrolled seed (`defaultValue` or
`defaultChecked`), and `onChange`. A component opts in by declaring
`controlled: yes` in its spec's ``## Interaction`` section; non-value controls
(e.g. Button) carry no marker and are skipped.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``.
"""

import re

from scripts.checks._base import Checker
from scripts.checks._component_ast import extract, is_impl, pascalize
from scripts.lib.report import CheckReport

CONTROLLED_RE = re.compile(r"controlled\s*:\s*yes", re.IGNORECASE)


class ControlledProps(Checker):
    name = "controlled_props"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            if path.suffix != ".tsx":
                continue
            comp = is_impl(path)
            if not comp or not path.exists():
                continue

            spec = path.parent / "spec.md"
            try:
                spec_text = spec.read_text(encoding="utf-8")
            except (OSError, UnicodeDecodeError):
                continue
            if not CONTROLLED_RE.search(spec_text):
                continue  # not declared value-bearing

            try:
                facts = extract(path)
            except Exception:  # pragma: no cover - parse guard
                continue

            props = set(facts.props.get(f"{pascalize(comp)}Props", {}).keys())
            posix = path.as_posix()

            if not ({"value", "checked"} & props):
                report.add(
                    self.name,
                    "value-bearing control must expose a controlled `value` or `checked` (ADR-0017).",
                    file=posix,
                    severity="error",
                )
            if not ({"defaultValue", "defaultChecked"} & props):
                report.add(
                    self.name,
                    "value-bearing control must expose `defaultValue` or `defaultChecked` "
                    "for uncontrolled use (ADR-0017).",
                    file=posix,
                    severity="error",
                )
            if "onChange" not in props:
                report.add(
                    self.name,
                    "value-bearing control must expose `onChange` (ADR-0017).",
                    file=posix,
                    severity="error",
                )

        return report
