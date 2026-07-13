"""Unit tests for scripts/checks/restricted_colors.py (LQ-710).

A control's `tint` prop must resolve to the restricted thirteen-colour
`LiquidColor` palette (or an `Extract<LiquidColor, …>` subset). `string`, the
legacy `LiquidTint`, and inline string-literal unions are rejected. A component
that does not re-declare `tint` inherits `LiquidColor` and passes trivially.
"""

from pathlib import Path

from scripts.checks.restricted_colors import RestrictedColors

REPO_ROOT = Path(__file__).resolve().parent.parent

# The shared base hierarchy, written into a tmp package so heritage resolves the
# same relative import hop it does in the repo.
BASE_MODULE = """
import type { GlassMaterial, GlassPerf } from "@liquidify/glass"
import type { Ref } from "react"
import type { Size } from "./sizing"

export const LIQUID_COLORS = ["red", "green", "blue"] as const
export type LiquidColor = (typeof LIQUID_COLORS)[number]
export type LiquidTint = "accent" | LiquidColor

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
    return RestrictedColors(changed_files=[], stage="pre-commit").run(paths)


# --- passing ----------------------------------------------------------------


def test_liquid_color_tint_passes(tmp_path):
    body = """
import type { ControlProps, LiquidColor } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly tint?: LiquidColor
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_extract_subset_tint_passes(tmp_path):
    body = """
import type { ControlProps, LiquidColor } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly tint?: Extract<LiquidColor, "red" | "green">
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_no_own_tint_redeclaration_passes(tmp_path):
    # Inherits `tint?: LiquidColor` from the base — nothing to check.
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly checked?: boolean
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


# --- failing ----------------------------------------------------------------


def test_string_tint_is_rejected(tmp_path):
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly tint?: string
}

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"
    assert "string" in findings[0].message


def test_legacy_liquid_tint_is_rejected(tmp_path):
    body = """
import type { ControlProps, LiquidTint } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly tint?: LiquidTint
}

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"
    assert "LiquidTint" in findings[0].message


def test_inline_string_union_tint_is_rejected(tmp_path):
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps {
  readonly tint?: "red" | "blue"
}

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"


# --- real Toggle ------------------------------------------------------------


def test_real_toggle_tint_is_liquid_color():
    toggle = (
        REPO_ROOT / "packages" / "@liquidify" / "react" / "src"
        / "components" / "toggle" / "toggle.tsx"
    )
    if not toggle.exists():  # pragma: no cover - environment guard
        return
    findings = _run([toggle])
    assert findings == [], [f.message for f in findings]


# --- LQ-audit Phase 3: union `<Name>Props` aliases ---------------------------


def test_union_alias_arm_with_bad_tint_is_rejected(tmp_path):
    # A union arm re-declaring `tint` off-vocabulary is flagged — the alias
    # must resolve into its arms rather than silently skipping.
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetNavigationProps extends ControlProps {
  readonly href: string
}

export interface WidgetActionProps extends ControlProps {
  readonly onClick: () => void
  readonly tint?: string
}

export type WidgetProps = WidgetNavigationProps | WidgetActionProps

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"


def test_union_alias_arms_with_named_tint_pass(tmp_path):
    body = """
import type { ControlProps, LiquidColor } from "../../liquid-component-props"

export interface WidgetNavigationProps extends ControlProps {
  readonly href: string
  readonly tint?: LiquidColor
}

export interface WidgetActionProps extends ControlProps {
  readonly onClick: () => void
}

export type WidgetProps = WidgetNavigationProps | WidgetActionProps

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []
