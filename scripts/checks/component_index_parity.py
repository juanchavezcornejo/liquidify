"""LQ-70B · B3 · checker: component_index_parity.py

Component↔barrel export-parity (the Stepper / L1 class of bug).

A component that is fully built — ``packages/@liquidify/react/src/components/
<name>/<name>.tsx`` exists — but is **not re-exported from the package barrel**
``src/index.ts`` is invisible to consumers: the built component set and the
public surface disagree. The assessment's L1 finding was exactly this — Stepper
shipped as a folder for weeks while ``index.ts`` never exported it, so the
"consumable catalog" was 7, not 8, and no gate noticed.

This checker closes that class structurally. For every component directory
carrying a ``<name>.tsx`` implementation, the barrel must re-export both:

  * the value  — ``export { <Pascal> }`` (e.g. ``Stepper``), and
  * the props  — ``export type { <Pascal>Props }`` (e.g. ``StepperProps``).

``<Pascal>`` is the kebab dir name pascalised (``segmented-control`` →
``SegmentedControl``). Both are errors: a missing value export is a broken
catalog; a missing ``Props`` type is a DX regression, and all eight components
ship it today, so zero drift is the bar.

Stage: pre-push — barrel parity is a whole-package invariant, independent of
which files a given commit happened to touch, so it scans the tree on every
push rather than keying off the staged set.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._component_ast import pascalize
from scripts.lib.report import Report

COMPONENT_ROOT = "packages/@liquidify/react/src/components"
INDEX = "packages/@liquidify/react/src/index.ts"

# Capture the identifier list inside any `export { … }` / `export type { … }`
# clause (including re-export `export { X } from "./y"`). Per-item `type`
# qualifiers and `as` aliases are normalised away in `_index_exports`.
_EXPORT_CLAUSE_RE = re.compile(r"\bexport\s+(?:type\s+)?\{([^}]*)\}")


def _index_exports(text: str) -> set[str]:
    """Set of names exported by the barrel via `export { … }` clauses.

    Handles re-exports (`export { Button } from "./x"`), inline-`type`
    qualifiers (`export { type ButtonProps, Button }`), and `as` aliases
    (the *exported* name — after `as` — is what the public surface carries).
    """
    names: set[str] = set()
    for clause in _EXPORT_CLAUSE_RE.findall(text):
        for raw in clause.split(","):
            item = raw.strip()
            if not item:
                continue
            # `type Foo` (inline type qualifier) → `Foo`
            item = re.sub(r"^type\s+", "", item)
            # `Foo as Bar` → exported name is `Bar`
            if " as " in item:
                item = item.split(" as ", 1)[1].strip()
            # Strip any stray trailing tokens / whitespace.
            ident = item.split()[0] if item.split() else ""
            if ident:
                names.add(ident)
    return names


class ComponentIndexParity(Checker):
    name = "component_index_parity"
    stage = "pre-push"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()

        root = cwd / COMPONENT_ROOT
        index_path = cwd / INDEX
        if not root.is_dir() or not index_path.is_file():
            # No package layout to check (e.g. a partial test tree) — no-op.
            return reports

        try:
            exports = _index_exports(index_path.read_text(encoding="utf-8"))
        except OSError as e:  # pragma: no cover - unreadable barrel
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message=f"could not read the package barrel {INDEX}: {e}",
                    file=Path(INDEX),
                )
            ]

        for entry in sorted(root.iterdir()):
            if not entry.is_dir():
                continue
            name = entry.name
            if not (entry / f"{name}.tsx").is_file():
                continue  # not a component dir (no impl file)

            component = pascalize(name)
            props = f"{component}Props"
            rel = entry.relative_to(cwd)

            value_exported = component in exports
            # AppBar owns these implementations as static members. The barrel
            # publishes the parent and the qualified props, not standalone values.
            if name in {"expandable-bar-region", "minimizable-bar-region"}:
                member = component.replace("BarRegion", "Region")
                props = f"AppBar{member}Props"
                facade = root.parent / "families/app-bar.ts"
                value_exported = (
                    "AppBar" in exports and facade.is_file()
                    and re.search(rf"\b{member}\s*:\s*{component}\b", facade.read_text()) is not None
                )
                if not value_exported:
                    reports.append(Report(checker=self.name, severity="error", file=rel,
                                          message=f"component '{name}' must be exposed as AppBar.{member}"))
            elif not value_exported:
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"component '{name}' is built ({name}.tsx) but '{component}' "
                            f"is not exported from the package barrel (src/index.ts) — "
                            f"it is invisible to consumers (the L1 / Stepper class)."
                        ),
                        file=rel,
                        fix=f'Add `export {{ {component} }} from "./components/{name}/{name}"` to src/index.ts',
                    )
                )

            if props not in exports:
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"component '{name}' does not export its public props type "
                            f"'{props}' from the package barrel (src/index.ts)."
                        ),
                        file=rel,
                        fix=f'Add `export type {{ {props} }} from "./components/{name}/{name}"` to src/index.ts',
                    )
                )

        return reports
