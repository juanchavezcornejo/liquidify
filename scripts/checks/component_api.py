"""LQ-702 · checker: component_api.py (ADR-0016)

Each component presents one public surface: it exports the component `<Name>`
and its `<Name>Props` as named exports, forwards a ref (React 19 `ref` prop or
`forwardRef`), and keeps the `data-glass-*` attribute namespace reserved for the
engine — component state uses `data-<state>` instead.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``.
"""

from scripts.checks._base import Checker
from scripts.checks._component_ast import effective_props, extract, is_impl, pascalize
from scripts.lib.report import CheckReport


class ComponentApi(Checker):
    name = "component_api"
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

            try:
                facts = extract(path)
            except Exception as e:  # pragma: no cover - parse guard
                report.add(self.name, f"parse failed: {e}", file=path.as_posix(), severity="warning")
                continue

            name = pascalize(comp)
            props_name = f"{name}Props"
            posix = path.as_posix()

            if name not in facts.exports:
                report.add(
                    self.name,
                    f"must export the component `{name}` as a named export (ADR-0016).",
                    file=posix,
                    severity="error",
                )
            if props_name not in facts.exports:
                report.add(
                    self.name,
                    f"must export `{props_name}` as a named export (ADR-0016).",
                    file=posix,
                    severity="error",
                )

            # `ref` may be declared directly on `<Name>Props` or inherited from
            # a shared base (e.g. `LiquidComponentProps`) — resolve heritage
            # across same-file `extends` + one relative import hop so the shared
            # base satisfies ref forwarding the same way it does the surface
            # props in `shared_props_base`.
            props = effective_props(path, props_name, facts) if props_name in facts.props else set()
            if not facts.has_forward_ref and "ref" not in props:
                report.add(
                    self.name,
                    f"must forward a ref — add a `ref` prop to `{props_name}` or use forwardRef (ADR-0016).",
                    file=posix,
                    severity="error",
                )

            for attr in sorted(set(facts.jsx_attrs)):
                if attr.startswith("data-glass-"):
                    report.add(
                        self.name,
                        f"`{attr}` is engine-reserved — component state uses `data-<state>`, "
                        "not `data-glass-*` (ADR-0016).",
                        file=posix,
                        severity="error",
                    )

        return report
