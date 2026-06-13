"""LQ-702 · checker: component_sizes.py (ADR-0020)

The size scale is the fixed vocabulary ``mini · small · regular · large ·
xlarge``. Any size-typed union — a ``*Size`` type alias or an inline ``size``
prop union — must be a subset of it. No ad-hoc ``sm``/``md``/``lg``. Components
implement only the subset they need; ``regular`` is the default. Components that
offer no sizes declare no such union and pass trivially.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``.
"""

from scripts.checks._base import Checker
from scripts.checks._component_ast import extract, is_impl
from scripts.lib.report import CheckReport

SIZE_SCALE = {"mini", "small", "regular", "large", "xlarge"}
_SCALE_STR = "mini · small · regular · large · xlarge"


class ComponentSizes(Checker):
    name = "component_sizes"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        for path in self._changed_files:
            if path.suffix != ".tsx":
                continue
            if not is_impl(path) or not path.exists():
                continue

            try:
                facts = extract(path)
            except Exception:  # pragma: no cover - parse guard
                continue

            posix = path.as_posix()
            sources: dict[str, list[str]] = {
                alias: members
                for alias, members in facts.type_unions.items()
                if alias.endswith("Size")
            }
            if "size" in facts.prop_unions:
                sources["size (inline union)"] = facts.prop_unions["size"]

            for src_name, members in sources.items():
                for m in members:
                    if m not in SIZE_SCALE:
                        report.add(
                            self.name,
                            f'`{src_name}` uses "{m}" — not in the size scale {_SCALE_STR} (ADR-0020).',
                            file=posix,
                            severity="error",
                        )

        return report
