"""Unit tests for scripts/checks/size_sized_controls_only.py (LQ-710).

A component may declare a `size` prop only if its `<Name>Props` extends
`SizedControlProps`. A plain control (extends `ControlProps`, not Sized) with a
`size` prop is an error. A control with no size axis passes trivially.
"""

from pathlib import Path

from scripts.checks.size_sized_controls_only import SizeSizedControlsOnly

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

export interface SizedControlProps extends ControlProps {
  readonly size?: Size
}

export interface PresentationalProps extends LiquidBaseProps {
  readonly material?: GlassMaterial
  readonly perf?: GlassPerf
}
"""

SIZING_MODULE = """
export type Size = "mini" | "small" | "regular" | "large" | "xlarge"
"""


def _pkg(tmp_path: Path) -> Path:
    src = tmp_path / "packages" / "@liquidify" / "react" / "src"
    src.mkdir(parents=True, exist_ok=True)
    (src / "liquid-component-props.ts").write_text(BASE_MODULE)
    (src / "sizing.ts").write_text(SIZING_MODULE)
    return src


def _impl(tmp_path: Path, name: str, body: str) -> Path:
    src = _pkg(tmp_path) / "components" / name / f"{name}.tsx"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(body)
    return src


def _run(paths: list[Path]) -> list:
    return SizeSizedControlsOnly(changed_files=[], stage="pre-commit").run(paths)


# --- passing ----------------------------------------------------------------


def test_control_without_size_passes(tmp_path):
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly checked?: boolean
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_sized_control_with_inherited_size_passes(tmp_path):
    body = """
import type { SizedControlProps } from "../../liquid-component-props"

export interface WidgetProps extends SizedControlProps {
  readonly children?: unknown
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_sized_control_with_narrowed_size_passes(tmp_path):
    # A sized control may narrow `size` via its own `<Name>Size` alias — still
    # permitted because it reaches `SizedControlProps`.
    body = """
import type { SizedControlProps } from "../../liquid-component-props"

export type WidgetSize = "small" | "regular"

export interface WidgetProps extends SizedControlProps {
  readonly size?: WidgetSize
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_omit_of_sized_control_props_keeps_size_passes(tmp_path):
    # Segmented's heritage: `extends Omit<SizedControlProps, "tint">` drops tint
    # but KEEPS `size`. The resolver must see through the `Omit<…>` head so both
    # the effective `size` prop and the `SizedControlProps` ancestor resolve —
    # otherwise the inherited `size` would look like a bare-base size axis.
    body = """
import type { SizedControlProps } from "../../liquid-component-props"

export type WidgetSize = "mini" | "small" | "regular" | "large" | "xlarge"

export interface WidgetProps extends Omit<SizedControlProps, "tint"> {
  readonly size?: WidgetSize
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


# --- failing ----------------------------------------------------------------


def test_plain_control_with_size_is_rejected(tmp_path):
    body = """
import type { Size } from "../../sizing"
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly size?: Size
}

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"
    assert "SizedControlProps" in findings[0].message


def test_plain_control_with_named_size_alias_is_rejected(tmp_path):
    body = """
import type { ControlProps } from "../../liquid-component-props"

export type WidgetSize = "small" | "regular"

export interface WidgetProps extends ControlProps {
  readonly size?: WidgetSize
}

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"


# --- real Toggle ------------------------------------------------------------


def test_real_toggle_has_no_size():
    toggle = (
        REPO_ROOT / "packages" / "@liquidify" / "react" / "src"
        / "components" / "toggle" / "toggle.tsx"
    )
    if not toggle.exists():  # pragma: no cover - environment guard
        return
    findings = _run([toggle])
    assert findings == [], [f.message for f in findings]


# --- LQ-audit Phase 3: union `<Name>Props` aliases + generic shared bases ----

GENERIC_BASE_MODULE = """
import type { Ref } from "react"
import type { Size } from "./sizing"

export interface LiquidBaseProps<E extends HTMLElement = HTMLElement> {
  readonly className?: string
  readonly ref?: Ref<E>
}

export interface ControlProps<E extends HTMLElement = HTMLElement>
  extends LiquidBaseProps<E> {}

export interface SizedControlProps<E extends HTMLElement = HTMLElement>
  extends ControlProps<E> {
  readonly size?: Size
}
"""


def _impl_generic(tmp_path: Path, name: str, body: str) -> Path:
    src = tmp_path / "packages" / "@liquidify" / "react" / "src"
    src.mkdir(parents=True, exist_ok=True)
    (src / "liquid-component-props.ts").write_text(GENERIC_BASE_MODULE)
    (src / "sizing.ts").write_text(SIZING_MODULE)
    impl = src / "components" / name / f"{name}.tsx"
    impl.parent.mkdir(parents=True, exist_ok=True)
    impl.write_text(body)
    return impl


def test_union_alias_all_arms_sized_passes(tmp_path):
    body = """
import type { SizedControlProps } from "../../liquid-component-props"

export interface WidgetNavigationProps extends SizedControlProps {
  readonly href: string
}

export interface WidgetActionProps extends SizedControlProps {
  readonly onClick: () => void
}

export type WidgetProps = WidgetNavigationProps | WidgetActionProps

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_union_alias_arm_with_size_off_sized_base_is_rejected(tmp_path):
    # One arm bolts a `size` prop onto a plain `ControlProps` base — that arm
    # violates the rule even though the other arm is clean. Never a silent
    # skip because the alias is not an interface_declaration.
    body = """
import type { Size } from "../../sizing"
import type { ControlProps, SizedControlProps } from "../../liquid-component-props"

export interface WidgetNavigationProps extends SizedControlProps {
  readonly href: string
}

export interface WidgetActionProps extends ControlProps {
  readonly onClick: () => void
  readonly size?: Size
}

export type WidgetProps = WidgetNavigationProps | WidgetActionProps

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"
    assert "WidgetActionProps" in findings[0].message


def test_alias_with_unsupported_rhs_is_rejected_here_too(tmp_path):
    body = """
export type WidgetProps = { size?: string } | SomethingUndeclared

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"


def test_generic_sized_base_instantiation_passes(tmp_path):
    # `WidgetProps extends SizedControlProps<HTMLButtonElement>` — both the
    # inherited `size` prop and the `SizedControlProps` ancestor must resolve
    # through the generic instantiation.
    body = """
import type { SizedControlProps } from "../../liquid-component-props"

export interface WidgetProps extends SizedControlProps<HTMLButtonElement> {
  readonly children?: unknown
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl_generic(tmp_path, "widget", body)]) == []


def test_generic_plain_control_with_size_is_rejected(tmp_path):
    body = """
import type { Size } from "../../sizing"
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps<HTMLButtonElement> {
  readonly size?: Size
}

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl_generic(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"
