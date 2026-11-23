"""Unit tests for scripts/checks/material_presentational_only.py (LQ-710).

A control (extends `ControlProps` / `SizedControlProps`, not
`PresentationalProps`) must declare no `material` / `perf` prop and render no
`<Material>` provider. Only presentational surfaces may. The engine call
`useGlass({ material: "clear" })` is NOT a consumer prop and is not flagged.
"""

from pathlib import Path

from scripts.checks.material_presentational_only import MaterialPresentationalOnly

REPO_ROOT = Path(__file__).resolve().parent.parent

BASE_MODULE = """
import type { GlassMaterial, GlassPerf } from "@liquidify/glass"
import type { Ref } from "react"
import type { Size } from "./sizing"

export const LIQUID_COLORS = ["red", "green", "blue"] as const
export type LiquidColor = (typeof LIQUID_COLORS)[number]

export interface LiquidBaseProps {
  readonly className?: string
  readonly ref?: Ref<HTMLElement>
  readonly asChild?: boolean
  readonly tint?: LiquidColor
}

export interface ControlProps extends LiquidBaseProps {}
export interface ComposedProps extends LiquidBaseProps {}

export interface SizedControlProps extends ControlProps {
  readonly size?: Size
}

export interface PresentationalProps extends LiquidBaseProps {
  readonly material?: GlassMaterial
  readonly perf?: GlassPerf
}
"""


def _pkg(tmp_path: Path) -> Path:
    src = tmp_path / "packages" / "@liquidify" / "react" / "src"
    src.mkdir(parents=True, exist_ok=True)
    (src / "liquid-component-props.ts").write_text(BASE_MODULE)
    return src


def _impl(tmp_path: Path, name: str, body: str) -> Path:
    src = _pkg(tmp_path) / "components" / name / f"{name}.tsx"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(body)
    return src


def _run(paths: list[Path]) -> list:
    return MaterialPresentationalOnly(changed_files=[], stage="pre-commit").run(paths)


# --- passing ----------------------------------------------------------------


def test_control_without_material_passes(tmp_path):
    body = """
import { useGlass } from "@liquidify/glass"
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly checked?: boolean
}

export const Widget = (props: WidgetProps) => {
  // The fixed engine call is NOT a consumer prop — must not be flagged.
  const { props: g } = useGlass({ material: "clear", perf: "high" })
  return <button {...g} />
}
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_presentational_surface_may_have_material(tmp_path):
    body = """
import type { PresentationalProps } from "../../liquid-component-props"

export interface CardProps extends PresentationalProps {
  readonly children?: unknown
}

export const Card = (props: CardProps) => <div />
"""
    assert _run([_impl(tmp_path, "card", body)]) == []


def test_presentational_surface_may_render_material_provider(tmp_path):
    body = """
import type { PresentationalProps } from "../../liquid-component-props"

export interface PanelProps extends PresentationalProps {
  readonly children?: unknown
}

export const Panel = (props: PanelProps) => (
  <Material default="frosted"><div /></Material>
)
"""
    assert _run([_impl(tmp_path, "panel", body)]) == []


# --- failing ----------------------------------------------------------------


def test_control_with_material_prop_is_rejected(tmp_path):
    body = """
import type { GlassMaterial } from "@liquidify/glass"
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly material?: GlassMaterial
}

export const Widget = (props: WidgetProps) => <button />
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"
    assert "material" in findings[0].message


def test_control_with_perf_prop_is_rejected(tmp_path):
    body = """
import type { GlassPerf } from "@liquidify/glass"
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly perf?: GlassPerf
}

export const Widget = (props: WidgetProps) => <button />
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"
    assert "perf" in findings[0].message


def test_control_rendering_material_provider_is_rejected(tmp_path):
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly checked?: boolean
}

export const Widget = (props: WidgetProps) => (
  <Material default="clear"><button /></Material>
)
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"
    assert "Material" in findings[0].message


def test_sized_control_with_material_is_rejected(tmp_path):
    body = """
import type { GlassMaterial } from "@liquidify/glass"
import type { SizedControlProps } from "../../liquid-component-props"

export interface WidgetProps extends SizedControlProps {
  readonly material?: GlassMaterial
}

export const Widget = (props: WidgetProps) => <button />
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"


# --- real Toggle ------------------------------------------------------------


def test_real_toggle_is_green():
    toggle = (
        REPO_ROOT / "packages" / "@liquidify" / "react" / "src"
        / "components" / "toggle" / "toggle.tsx"
    )
    if not toggle.exists():  # pragma: no cover - environment guard
        return
    findings = _run([toggle])
    assert findings == [], [f.message for f in findings]


# --- LQ-audit Phase 3: union `<Name>Props` aliases ---------------------------


def test_union_alias_clean_control_arms_pass(tmp_path):
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetNavigationProps extends ControlProps {
  readonly href: string
}

export interface WidgetActionProps extends ControlProps {
  readonly onClick: () => void
}

export type WidgetProps = WidgetNavigationProps | WidgetActionProps

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_union_alias_control_arm_with_material_is_rejected(tmp_path):
    # One arm of the union is a control that declares `material` — the ban
    # applies per arm; the alias must not be silently skipped.
    body = """
import type { GlassMaterial } from "@liquidify/glass"
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetNavigationProps extends ControlProps {
  readonly href: string
}

export interface WidgetActionProps extends ControlProps {
  readonly onClick: () => void
  readonly material?: GlassMaterial
}

export type WidgetProps = WidgetNavigationProps | WidgetActionProps

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"
    assert "material" in findings[0].message


def test_composed_cannot_gain_material_axis(tmp_path):
    body = """
import type { ComposedProps } from "../../liquid-component-props"
export interface WidgetProps extends ComposedProps { readonly material?: string }
export const Widget = (props: WidgetProps) => <div />
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert "material" in findings[0].message
