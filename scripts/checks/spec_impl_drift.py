"""LQ-70B · B2 · checker: spec_impl_drift.py

Validate spec SUBSTANCE against the impl, not just spec FORM (the L116 / L148
class).

``spec_validate``/``spec_lock`` guarantee the 11 sections exist, are ordered,
and the prose byte-hash is stable — but nothing checks that what the spec
*declares* matches the ``.tsx``, so load-bearing drift in every spec is
CI-invisible. The assessment found base-class drift, phantom Sizes axes, AC
violations, and focus-ring mismatches all shipping green.

**v1 facet — base class (L148).** A spec that declares its public props
interface's heritage (``<Name>Props extends <Base>``) must name a base that is
actually in the impl's ancestor chain. Heritage is resolved transitively across
one import hop, so a spec naming a *transitive* base is correct — e.g. Slider's
spec says ``extends ControlProps`` while the impl extends ``TintableControlProps``
(which is-a ``ControlProps``): that is true by transitivity (L147), not drift,
and passes. A spec naming a base the impl does **not** inherit (e.g. claiming
``SizedControlProps`` when the impl extends ``TintableControlProps``) is flagged.

Follow-up facets (declared Variants values, Sizes axis presence, Tokens, ARIA,
acceptance criteria) are deliberately out of v1 — each needs more spec-prose
parsing and carries higher false-positive risk; the Sizes facet in particular
must wait until Toggle's phantom-Sizes spec drift (L108) is fixed, or it would
red the tree. Severity is ``warning`` (CI ``--strict`` still enforces) given the
prose-parsing nature of the gate.

Stage: pre-push — drift can be introduced from either the spec or the impl side,
so the gate scans every component dir on push rather than the staged set.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._component_ast import (
    _import_sources,
    _interfaces_in,
    _resolve_relative,
    extract,
    pascalize,
    resolve_props_surface,
)
from scripts.lib.report import Report

COMPONENT_ROOT = "packages/@liquidify/react/src/components"


def _spec_declared_base(spec_text: str, pascal: str) -> str | None:
    """The base named in the spec's ``<Name>Props extends <Base>`` declaration.

    Handles a backticked base and an ``Omit<Base, …>`` / ``Pick<Base, …>``
    wrapper (the wrapped base is the inherited one). Returns None when the spec
    states no base for the component's own props interface.
    """
    m = re.search(
        rf"{pascal}Props[^\n]*?\bextends\b\s+`?(?:Omit|Pick)?\s*<?\s*`?(\w+)",
        spec_text,
    )
    return m.group(1) if m else None


def _ancestor_interface_names(impl: Path, root_iface: str) -> set[str]:
    """Transitive ancestor interface NAMES of *root_iface*, across one import hop."""
    file_props, file_graph = _interfaces_in(impl)
    imports = _import_sources(impl)
    names: set[str] = set()
    seen: set[str] = set()
    stack = [root_iface]
    while stack:
        iface = stack.pop()
        if iface in seen:
            continue
        seen.add(iface)
        if iface in file_graph:
            for base in file_graph[iface]:
                names.add(base)
                stack.append(base)
            continue
        target = _resolve_relative(impl, imports.get(iface, "")) if iface in imports else None
        if target is None:
            continue
        try:
            _bp, bg = _interfaces_in(target)
        except Exception:  # pragma: no cover - parse guard
            continue
        for base in bg.get(iface, []):
            names.add(base)
            stack.append(base)
    return names


class SpecImplDrift(Checker):
    name = "spec_impl_drift"
    stage = "pre-push"
    default_severity = "warning"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()
        root = cwd / COMPONENT_ROOT
        if not root.is_dir():
            return reports

        for entry in sorted(root.iterdir()):
            if entry.is_dir():
                self._check_base_class(entry, reports, cwd)
        return reports

    def _check_base_class(self, comp_dir: Path, reports: list[Report], cwd: Path) -> None:
        name = comp_dir.name
        pascal = pascalize(name)
        spec = comp_dir / "spec.md"
        impl = comp_dir / f"{name}.tsx"
        if not spec.is_file() or not impl.is_file():
            return

        declared = _spec_declared_base(spec.read_text(errors="replace"), pascal)
        if declared is None:
            return  # spec states no base for this props interface — nothing to check

        try:
            # A `<Name>Props` type alias (discriminated union) resolves into
            # its arms; the chain is the union of every arm's heritage (plus
            # the arm names themselves), so a spec naming a base ANY arm
            # inherits is truth, not drift.
            facts = extract(impl)
            surface = resolve_props_surface(impl, f"{pascal}Props", facts)
            roots = (
                surface.arms
                if surface is not None and not surface.error
                else [f"{pascal}Props"]
            )
            file_props, file_graph = _interfaces_in(impl)
            full: set[str] = set()
            for root in roots:
                if root != f"{pascal}Props":
                    full.add(root)
                full |= _ancestor_interface_names(impl, root)
                full |= set(file_graph.get(root, []))
        except Exception as e:  # pragma: no cover - parse guard
            reports.append(Report(checker=self.name, severity="warning",
                                  message=f"{name}: could not parse impl heritage: {e}", file=impl.relative_to(cwd)))
            return

        if declared not in full:
            reports.append(Report(
                checker=self.name, severity="warning",
                message=(
                    f"{name}: spec declares `{pascal}Props extends {declared}`, but the impl's actual "
                    f"ancestor chain is {{{', '.join(sorted(full)) or '∅'}}} — the spec names a base the "
                    f"component does not inherit (spec↔impl base-class drift, L148)."
                ),
                file=spec.relative_to(cwd),
                fix=f"Reconcile the spec base or the impl `extends` clause so they agree (a transitive base is OK)",
            ))
