"""Unit tests for scripts/checks/shared_props_base.py.

Every glass component's `<Name>Props` sits on the shared props *hierarchy* in
`liquid-component-props.ts`: a control extends `ControlProps` /
`SizedControlProps` (which never expose `material`), and a presentational
surface extends `PresentationalProps` (the only base permitted to set
`material` / `perf`). A component that extends none of those bases — including
the now-legacy single `LiquidComponentProps` base — is an error. Heritage is
resolved across same-file `extends` and a single relative import hop;
re-declaring an off-contract surface prop type is out of scope here
(component_api owns the export/ref/namespace rules).
"""

from pathlib import Path

from scripts.checks.shared_props_base import SharedPropsBase

REPO_ROOT = Path(__file__).resolve().parent.parent

# The real liquid-component-props.ts hierarchy, written into a tmp package so the
# checker resolves the relative import hop the same way it does in the repo.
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
}

export interface ControlProps extends LiquidBaseProps {}
export interface ComposedProps extends LiquidBaseProps {}

export interface TintableControlProps extends ControlProps {
  readonly tint?: LiquidColor
}

export interface SizedControlProps extends ControlProps {
  readonly size?: Size
}

export interface PresentationalProps extends LiquidBaseProps {
  readonly material?: GlassMaterial
  readonly perf?: GlassPerf
  readonly tint?: LiquidColor
}

// The legacy single base — present in the repo so button/slider/segmented keep
// compiling, but no longer a valid heritage for this checker.
export interface LiquidComponentProps {
  readonly className?: string
  readonly material?: GlassMaterial
  readonly perf?: GlassPerf
  readonly ref?: Ref<HTMLElement>
}
"""


def _pkg(tmp_path: Path) -> Path:
    """Write the shared base module + return the package src dir."""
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
    c = SharedPropsBase(changed_files=paths, stage="pre-commit")
    report = c.run()
    return list(report.findings)


# --- passing: each new base in the hierarchy satisfies the checker ----------


def test_control_props_passes(tmp_path):
    body = """
import type { AriaAttributes } from "react"
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps, Pick<AriaAttributes, "aria-label"> {
  readonly checked?: boolean
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_tintable_control_props_passes(tmp_path):
    # Toggle/Slider's heritage: a tintable control reaches the hierarchy via
    # TintableControlProps -> ControlProps -> LiquidBaseProps.
    body = """
import type { TintableControlProps } from "../../liquid-component-props"

export interface WidgetProps extends TintableControlProps {
  readonly checked?: boolean
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_sized_control_props_passes(tmp_path):
    body = """
import type { SizedControlProps } from "../../liquid-component-props"

export interface WidgetProps extends SizedControlProps {
  readonly children?: unknown
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_presentational_props_passes(tmp_path):
    body = """
import type { PresentationalProps } from "../../liquid-component-props"

export interface WidgetProps extends PresentationalProps {
  readonly children?: unknown
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_omit_of_sized_control_props_passes(tmp_path):
    # Segmented's heritage: `extends Omit<SizedControlProps, "tint">` drops the
    # tint axis but still reaches the sized base. The resolver descends into the
    # `Omit<…>` head and treats its first type argument as the base, so
    # `SizedControlProps` (and thus the hierarchy) is reached.
    body = """
import type { SizedControlProps } from "../../liquid-component-props"

export interface WidgetProps extends Omit<SizedControlProps, "tint"> {
  readonly items: readonly string[]
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_pick_of_control_props_passes(tmp_path):
    # `Pick<Base, …>` is recognised the same way as `Omit<Base, …>`.
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends Pick<ControlProps, "className" | "ref"> {
  readonly checked?: boolean
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_transitive_extends_passes(tmp_path):
    # A component extends a same-file base which in turn extends ControlProps:
    # the relative hop + same-file heritage both resolve.
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface SwitchLike extends ControlProps {
  readonly checked?: boolean
}

export interface WidgetProps extends SwitchLike {
  readonly loading?: boolean
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


# --- failing: legacy base / no base / foreign base --------------------------


def test_legacy_liquid_component_props_is_rejected(tmp_path):
    # The old single base no longer satisfies the hierarchy — this is the error
    # the owner's follow-up tickets resolve for button/slider/segmented.
    body = """
import type { LiquidComponentProps } from "../../liquid-component-props"

export interface WidgetProps extends LiquidComponentProps {
  readonly checked?: boolean
}

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"
    assert "must extend one of the shared base" in findings[0].message


def test_no_base_at_all_is_rejected(tmp_path):
    body = """
import type { ReactNode } from "react"

export interface WidgetProps {
  readonly className?: string
  readonly children?: ReactNode
}

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"


def test_base_from_other_package_is_rejected(tmp_path):
    # A `*Props` extending a bare-specifier base we cannot resolve to a file is
    # terminal: it does not reach the hierarchy, so it fails.
    body = """
import type { GlassSurfaceProps } from "@liquidify/glass"

export interface WidgetProps extends GlassSurfaceProps {
  readonly checked?: boolean
}

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"


def test_non_impl_files_are_skipped(tmp_path):
    # A test file in the component dir is not the implementation file.
    src = _pkg(tmp_path) / "components" / "widget" / "widget.test.tsx"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text("export const x = 1\n")
    assert _run([src]) == []


def test_real_toggle_extends_control_props(tmp_path):
    toggle = (
        REPO_ROOT
        / "packages"
        / "@liquidify"
        / "react"
        / "src"
        / "components"
        / "toggle"
        / "toggle.tsx"
    )
    if not toggle.exists():  # pragma: no cover - environment guard
        return
    findings = _run([toggle])
    assert findings == [], [f.message for f in findings]


# --- LQ-audit Phase 3: union `<Name>Props` aliases + generic shared bases ----

# The generic hierarchy per the Phase 3 charter (docs/api-conventions.md):
# `LiquidBaseProps<E extends HTMLElement = HTMLElement>` and every base below
# it instantiate the element type parameter.
GENERIC_BASE_MODULE = """
import type { GlassMaterial, GlassPerf } from "@liquidify/glass"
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

export interface PresentationalProps<E extends HTMLElement = HTMLElement>
  extends LiquidBaseProps<E> {
  readonly material?: GlassMaterial
  readonly perf?: GlassPerf
}
"""


def _pkg_generic(tmp_path: Path) -> Path:
    src = tmp_path / "packages" / "@liquidify" / "react" / "src"
    src.mkdir(parents=True, exist_ok=True)
    (src / "liquid-component-props.ts").write_text(GENERIC_BASE_MODULE)
    return src


def _impl_generic(tmp_path: Path, name: str, body: str) -> Path:
    src = _pkg_generic(tmp_path) / "components" / name / f"{name}.tsx"
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(body)
    return src


def test_union_alias_all_arms_on_hierarchy_passes(tmp_path):
    # `type WidgetProps = A | B` where every arm extends a shared base — the
    # checker resolves the alias into its arms; all conform → green.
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


def test_union_alias_arm_off_hierarchy_is_rejected(tmp_path):
    # Strict all-arms conformance: one arm not extending a shared base is an
    # error — never a silent vacuous green because the alias is not an
    # interface_declaration.
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetNavigationProps extends ControlProps {
  readonly href: string
}

export interface WidgetActionProps {
  readonly onClick: () => void
}

export type WidgetProps = WidgetNavigationProps | WidgetActionProps

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"
    assert "WidgetActionProps" in findings[0].message


def test_union_alias_omit_arm_passes(tmp_path):
    # A union arm that is itself `Omit<X, …>` reuses the generic handling.
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetNavigationProps extends ControlProps {
  readonly href: string
  readonly download?: string
}

export interface WidgetActionProps extends ControlProps {
  readonly onClick: () => void
}

export type WidgetProps = Omit<WidgetNavigationProps, "download"> | WidgetActionProps

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_alias_with_unsupported_rhs_is_rejected(tmp_path):
    # An alias whose RHS is not a union/intersection of resolvable interfaces
    # (inline object arm) is an explicit error, not a skip.
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetActionProps extends ControlProps {
  readonly onClick: () => void
}

export type WidgetProps = { href: string } | WidgetActionProps

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"


def test_alias_to_unresolvable_name_is_rejected(tmp_path):
    body = """
export type WidgetProps = SomethingUndeclared

export const Widget = (props: WidgetProps) => null
"""
    findings = _run([_impl(tmp_path, "widget", body)])
    assert len(findings) == 1
    assert findings[0].severity == "error"


def test_intersection_alias_reaching_hierarchy_passes(tmp_path):
    # `type WidgetProps = A & B` conforms when the combined heritage reaches a
    # shared base (the intersection carries every arm's ancestry).
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetOwnProps {
  readonly label: string
}

export interface WidgetBaseProps extends ControlProps {
  readonly checked?: boolean
}

export type WidgetProps = WidgetOwnProps & WidgetBaseProps

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_generic_base_instantiation_passes(tmp_path):
    # `WidgetProps extends ControlProps<HTMLButtonElement>` — heritage must
    # pass through the generic instantiation to the shared base.
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps<HTMLButtonElement> {
  readonly checked?: boolean
}

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl_generic(tmp_path, "widget", body)]) == []


def test_generic_union_combined_passes(tmp_path):
    # Both mechanisms together — the charter's Link shape.
    body = """
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetNavigationProps extends ControlProps<HTMLAnchorElement> {
  readonly href: string
}

export interface WidgetActionProps extends ControlProps<HTMLButtonElement> {
  readonly onClick: () => void
}

export type WidgetProps = WidgetNavigationProps | WidgetActionProps

export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl_generic(tmp_path, "widget", body)]) == []


def test_composed_props_passes(tmp_path):
    body = """
import type { ComposedProps } from "../../liquid-component-props"
export interface WidgetProps extends ComposedProps { readonly children?: unknown }
export const Widget = (props: WidgetProps) => null
"""
    assert _run([_impl(tmp_path, "widget", body)]) == []


def test_exclusive_state_nested_aliases_preserve_base_requirements(tmp_path):
    body = '''
import type { ControlProps } from "../../liquid-component-props"
import type { ExclusiveState } from "../../shared/exclusive-state"
interface ValueProps extends ControlProps { value?: string; defaultValue?: string }
interface DisplayProps extends ControlProps { children?: string }
type ValueMode = ExclusiveState<ValueProps, "value", "defaultValue">
type Modes = ValueMode | DisplayProps
export type WidgetProps = ExclusiveState<Modes, "value", "defaultValue">
export const Widget = (props: WidgetProps) => null
'''
    assert _run([_impl(tmp_path, "widget", body)]) == []
    assert _run([_impl(tmp_path, "widget", body.replace("interface DisplayProps extends ControlProps", "interface DisplayProps"))])


def test_nested_props_aliases_fail_closed_for_cycles_and_unknown_shapes(tmp_path):
    for aliases in ["type A = B; type B = A;", "type A = { value: string };", "type A = Missing;"]:
        body = aliases + "export type WidgetProps = A; export const Widget = (props: WidgetProps) => null"
        assert _run([_impl(tmp_path, "widget", body)])
