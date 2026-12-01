"""LQ-702 · checker: component_api.py (ADR-0016)

Each component presents one public surface: it exports the component `<Name>`
and its callable props type as named exports, forwards a ref (React 19 `ref` prop or
`forwardRef`), and keeps the `data-glass-*` attribute namespace reserved for the
engine — component state uses `data-<state>` instead.

Scope: component implementation files
``packages/@liquidify/react/src/components/<name>/<name>.tsx``.
"""

from scripts.checks._base import Checker
from scripts.checks._component_ast import (
    extract,
    is_impl,
    pascalize,
    resolve_props_surface,
    surface_effective_props,
)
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
            props_name = facts.callable_props.get(name, f"{name}Props")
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
            # a shared base — resolve heritage across same-file `extends` + one
            # relative import hop so the shared base satisfies ref forwarding
            # the same way it does the surface props in `shared_props_base`.
            # A `<Name>Props` that is a discriminated-union type alias resolves
            # into its arms: `ref` must be reachable in EVERY arm (all-arms
            # conformance) — an alias the AST cannot analyse is an error.
            surface = resolve_props_surface(path, props_name, facts)
            if surface is not None and surface.error:
                report.add(
                    self.name,
                    f"{surface.error} (ADR-0016)",
                    file=posix,
                    severity="error",
                )
            elif not facts.has_forward_ref:
                arm_props = surface_effective_props(path, surface) if surface else []
                if surface is None or (
                    surface.kind != "union"
                    and "ref" not in set().union(*(p for _, p in arm_props))
                ):
                    report.add(
                        self.name,
                        f"must forward a ref — add a `ref` prop to `{props_name}` or use forwardRef (ADR-0016).",
                        file=posix,
                        severity="error",
                    )
                elif surface.kind == "union":
                    for arm, props in arm_props:
                        if "ref" not in props:
                            report.add(
                                self.name,
                                f"must forward a ref in every `{props_name}` union arm — "
                                f"arm `{arm}` does not reach a `ref` prop; add one or "
                                f"extend a shared base that carries it (ADR-0016).",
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
