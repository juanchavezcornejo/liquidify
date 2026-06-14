"""Unit tests for scripts/checks/shared_props_base.py.

Every glass component presents the same shared props *base*: the surface
props Button established by example — `className` (per-instance overrides,
ADR-0004), `material` + `perf` (the engine resolution chain forwarded to
`useGlass`, ADR-0006/0007), and `ref` (forwarded element, ADR-0016). A
component may declare them directly on `<Name>Props` or inherit them by
`extends`-ing a same-file base interface. Missing any one is an error;
re-declaring an off-contract surface prop type is out of scope here
(component_api owns the export/ref/namespace rules).
"""

from pathlib import Path

from scripts.checks.shared_props_base import SharedPropsBase

REPO_ROOT = Path(__file__).resolve().parent.parent


def _impl(tmp_path: Path, name: str, body: str) -> Path:
    src = (
        tmp_path
        / "packages"
        / "@liquidify"
        / "react"
        / "src"
        / "components"
        / name
        / f"{name}.tsx"
    )
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(body)
    return src


def _run(paths: list[Path]) -> list:
    c = SharedPropsBase(changed_files=paths, stage="pre-commit")
    report = c.run()
    return list(report.findings)


# A component that declares every shared base prop inline.
FULL_INLINE = """
import type { ReactNode, Ref } from "react"
import type { GlassMaterial, GlassPerf } from "@liquidify/glass"

export interface WidgetProps {
  readonly children: ReactNode
  readonly className?: string
  readonly material?: GlassMaterial
  readonly perf?: GlassPerf
  readonly ref?: Ref<HTMLElement>
}

export const Widget = (props: WidgetProps) => null
"""

# Same surface, but inherited from a same-file base via `extends`.
VIA_EXTENDS = """
import type { ReactNode, Ref } from "react"
import type { GlassMaterial, GlassPerf } from "@liquidify/glass"

export interface GlassSurfaceProps {
  readonly className?: string
  readonly material?: GlassMaterial
  readonly perf?: GlassPerf
  readonly ref?: Ref<HTMLElement>
}

export interface WidgetProps extends GlassSurfaceProps {
  readonly children: ReactNode
}

export const Widget = (props: WidgetProps) => null
"""

# Missing `material` and `perf` — the engine chain props.
MISSING_ENGINE = """
import type { ReactNode, Ref } from "react"

export interface WidgetProps {
  readonly children: ReactNode
  readonly className?: string
  readonly ref?: Ref<HTMLElement>
}

export const Widget = (props: WidgetProps) => null
"""


def test_full_inline_base_passes(tmp_path):
    p = _impl(tmp_path, "widget", FULL_INLINE)
    assert _run([p]) == []


def test_base_via_extends_passes(tmp_path):
    p = _impl(tmp_path, "widget", VIA_EXTENDS)
    assert _run([p]) == []


# The canonical path: extend the shared `LiquidComponentProps` base imported
# from a sibling module in the same package. The checker resolves one relative
# import hop and merges the imported base's props.
def test_base_via_imported_relative_base_passes(tmp_path):
    base = (
        tmp_path
        / "packages"
        / "@liquidify"
        / "react"
        / "src"
        / "liquid-component-props.ts"
    )
    base.parent.mkdir(parents=True, exist_ok=True)
    base.write_text(
        """
import type { GlassMaterial, GlassPerf } from "@liquidify/glass"
import type { Ref } from "react"

export interface LiquidComponentProps {
  readonly className?: string
  readonly material?: GlassMaterial
  readonly perf?: GlassPerf
  readonly ref?: Ref<HTMLElement>
}
"""
    )
    body = """
import type { ReactNode } from "react"
import type { LiquidComponentProps } from "../../liquid-component-props"

export interface WidgetProps extends LiquidComponentProps {
  readonly children: ReactNode
}

export const Widget = (props: WidgetProps) => null
"""
    p = _impl(tmp_path, "widget", body)
    assert _run([p]) == []


# A base imported from another *package* (bare specifier) is terminal — its
# props cannot be resolved to a file, so the surface props must be re-declared.
def test_base_imported_from_other_package_is_terminal(tmp_path):
    body = """
import type { ReactNode } from "react"
import type { GlassSurfaceProps } from "@liquidify/glass"

export interface WidgetProps extends GlassSurfaceProps {
  readonly children: ReactNode
}

export const Widget = (props: WidgetProps) => null
"""
    p = _impl(tmp_path, "widget", body)
    findings = _run([p])
    assert _missing_props(findings) == {"className", "material", "perf", "ref"}


def _missing_props(findings) -> set[str]:
    """The base props each finding names as missing (one per finding)."""
    marker = "missing the shared base prop `"
    out: set[str] = set()
    for f in findings:
        i = f.message.find(marker)
        assert i != -1, f"finding does not name a missing prop: {f.message}"
        rest = f.message[i + len(marker) :]
        out.add(rest[: rest.index("`")])
    return out


def test_missing_material_and_perf_are_flagged(tmp_path):
    p = _impl(tmp_path, "widget", MISSING_ENGINE)
    findings = _run([p])
    # className and ref are present; exactly material + perf are reported.
    assert _missing_props(findings) == {"material", "perf"}
    assert len(findings) == 2


def test_missing_classname_is_flagged(tmp_path):
    body = """
import type { ReactNode, Ref } from "react"
import type { GlassMaterial, GlassPerf } from "@liquidify/glass"

export interface WidgetProps {
  readonly children: ReactNode
  readonly material?: GlassMaterial
  readonly perf?: GlassPerf
  readonly ref?: Ref<HTMLElement>
}

export const Widget = (props: WidgetProps) => null
"""
    p = _impl(tmp_path, "widget", body)
    findings = _run([p])
    assert len(findings) == 1
    assert "className" in findings[0].message
    assert findings[0].severity == "error"


def test_non_impl_files_are_skipped(tmp_path):
    # A test file in the component dir is not the implementation file.
    src = (
        tmp_path
        / "packages"
        / "@liquidify"
        / "react"
        / "src"
        / "components"
        / "widget"
        / "widget.test.tsx"
    )
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text("export const x = 1\n")
    assert _run([src]) == []


def test_real_button_carries_the_shared_base(tmp_path):
    button = (
        REPO_ROOT
        / "packages"
        / "@liquidify"
        / "react"
        / "src"
        / "components"
        / "button"
        / "button.tsx"
    )
    if not button.exists():  # pragma: no cover - environment guard
        return
    findings = _run([button])
    assert findings == [], [f.message for f in findings]
