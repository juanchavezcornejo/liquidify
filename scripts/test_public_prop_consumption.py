"""Unit tests for scripts/checks/public_prop_consumption.py · P0.B6 (audit 2026-07 §5, §12).

The gate: every public prop axis a component *inherits* from a shared base in
`liquid-component-props.ts` must be READ by the component — destructured (and
used / intentionally transformed) or forwarded via a rest-spread — never
accepted by the type and silently dropped at runtime. This replaces the
type-only assertion the older checkers (`shared_props_base`, `component_api`)
made about `ref`: existing in the interface is no longer enough.
"""
from pathlib import Path

from scripts.checks.public_prop_consumption import PublicPropConsumption

# A minimal mirror of packages/@liquidify/react/src/liquid-component-props.ts —
# the checker derives each base's inherited axes from this file (it must not
# hardcode the axis list, so narrowing a base in source narrows the gate too).
PROPS_TS = """\
import type { GlassMaterial, GlassPerf } from "@liquidify/glass"
import type { Ref } from "react"
import type { Size } from "./sizing"

export interface LiquidBaseProps {
  readonly className?: string
  readonly ref?: Ref<HTMLElement>
}

export interface ControlProps extends LiquidBaseProps {}

export interface TintableControlProps extends ControlProps {
  readonly tint?: LiquidTintValue
}

export interface SizedControlProps extends ControlProps {
  readonly size?: Size
}

export interface PresentationalProps extends LiquidBaseProps {
  readonly material?: GlassMaterial
  readonly perf?: GlassPerf
  readonly tint?: LiquidTintValue
}
"""

PROPS_PATH = "packages/@liquidify/react/src/liquid-component-props.ts"
WIDGET_PATH = "packages/@liquidify/react/src/components/widget/widget.tsx"


def _widget(destructure: str, body: str = "<div>{label}</div>", base: str = "PresentationalProps") -> str:
    return f"""\
import type {{ ReactElement }} from "react"
import type {{ {base} }} from "../../liquid-component-props"

export interface WidgetProps extends {base} {{
  readonly label: string
}}

export const Widget = ({{ {destructure} }}: WidgetProps): ReactElement => (
  {body}
)
"""


def _run(files: dict[str, str], tmp_path: Path) -> object:
    paths: list[Path] = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    checker = PublicPropConsumption(changed_files=paths, stage="pre-commit")
    return checker.run()


def _messages(report: object) -> str:
    return " ".join(f.message for f in report.findings)


class TestMetadata:
    def test_checker_metadata(self) -> None:
        assert PublicPropConsumption.name == "public_prop_consumption"
        assert PublicPropConsumption.stage == "pre-commit"


class TestConsumedAxesPass:
    def test_every_inherited_axis_destructured_and_used_passes(self, tmp_path: Path) -> None:
        r = _run(
            {
                PROPS_PATH: PROPS_TS,
                WIDGET_PATH: _widget(
                    "label, material, perf, tint, className, ref",
                    body=(
                        '<div ref={ref} className={className} data-glass-material={material}'
                        " data-glass-perf={perf} data-tint={tint}>{label}</div>"
                    ),
                ),
            },
            tmp_path,
        )
        assert r.passed, _messages(r)

    def test_rest_spread_forwarding_counts_as_consumption(self, tmp_path: Path) -> None:
        r = _run(
            {
                PROPS_PATH: PROPS_TS,
                WIDGET_PATH: _widget("label, ...rest", body="<Card {...rest}>{label}</Card>"),
            },
            tmp_path,
        )
        assert r.passed, _messages(r)

    def test_intentional_transform_counts_as_consumption(self, tmp_path: Path) -> None:
        # `material` is read and transformed (defaulted) rather than forwarded
        # verbatim — that is consumption, not a silent drop.
        r = _run(
            {
                PROPS_PATH: PROPS_TS,
                WIDGET_PATH: _widget(
                    "label, material, perf, tint, className, ref",
                    body=(
                        '<Card ref={ref} material={material ?? "frosted"} perf={perf} data-tint={tint}'
                        ' className={["lq-widget", className].filter(Boolean).join(" ")}>{label}</Card>'
                    ),
                ),
            },
            tmp_path,
        )
        assert r.passed, _messages(r)

    def test_control_base_with_both_axes_consumed_passes(self, tmp_path: Path) -> None:
        r = _run(
            {
                PROPS_PATH: PROPS_TS,
                WIDGET_PATH: _widget(
                    "label, className, ref",
                    body="<button ref={ref} className={className}>{label}</button>",
                    base="ControlProps",
                ),
            },
            tmp_path,
        )
        assert r.passed, _messages(r)


class TestSilentlyDroppedAxesFail:
    def test_ref_declared_but_never_destructured_fails(self, tmp_path: Path) -> None:
        # The P0.B6 shape: ActionSheet/Sheet/Alert/ContextMenu accept `ref` via
        # the base type and never read it — a consumer's ref is null forever.
        r = _run(
            {
                PROPS_PATH: PROPS_TS,
                WIDGET_PATH: _widget(
                    "label, material, perf, tint, className",
                    body=(
                        '<div className={className} data-glass-material={material}'
                        " data-glass-perf={perf} data-tint={tint}>{label}</div>"
                    ),
                ),
            },
            tmp_path,
        )
        assert not r.passed
        assert "ref" in _messages(r)

    def test_tint_declared_but_never_destructured_fails(self, tmp_path: Path) -> None:
        r = _run(
            {
                PROPS_PATH: PROPS_TS,
                WIDGET_PATH: _widget(
                    "label, material, perf, className, ref",
                    body=(
                        '<div ref={ref} className={className} data-glass-material={material}'
                        " data-glass-perf={perf}>{label}</div>"
                    ),
                ),
            },
            tmp_path,
        )
        assert not r.passed
        assert "tint" in _messages(r)

    def test_destructured_but_unused_axis_fails(self, tmp_path: Path) -> None:
        # Pulling `tint` out of props and never referencing it again is the
        # same silent drop wearing a destructuring pattern.
        r = _run(
            {
                PROPS_PATH: PROPS_TS,
                WIDGET_PATH: _widget(
                    "label, material, perf, tint, className, ref",
                    body=(
                        '<div ref={ref} className={className} data-glass-material={material}'
                        " data-glass-perf={perf}>{label}</div>"
                    ),
                ),
            },
            tmp_path,
        )
        assert not r.passed
        assert "tint" in _messages(r)

    def test_finding_names_the_component_file(self, tmp_path: Path) -> None:
        r = _run(
            {
                PROPS_PATH: PROPS_TS,
                WIDGET_PATH: _widget("label, material, perf, tint, className"),
            },
            tmp_path,
        )
        assert not r.passed
        assert any("widget.tsx" in f.file for f in r.findings)


class TestScope:
    def test_local_props_interface_out_of_scope(self, tmp_path: Path) -> None:
        # A component whose props do not extend a shared base has no inherited
        # axes to police.
        r = _run(
            {
                PROPS_PATH: PROPS_TS,
                WIDGET_PATH: (
                    'import type { ReactElement } from "react"\n'
                    "interface WidgetProps { readonly label: string }\n"
                    "export const Widget = ({ label }: WidgetProps): ReactElement => <div>{label}</div>\n"
                ),
            },
            tmp_path,
        )
        assert r.passed, _messages(r)

    def test_test_and_story_files_exempt(self, tmp_path: Path) -> None:
        dropped = _widget("label, material, perf, tint, className")
        r = _run(
            {
                PROPS_PATH: PROPS_TS,
                "packages/@liquidify/react/src/components/widget/widget.test.tsx": dropped,
                "packages/@liquidify/react/src/components/widget/widget.stories.tsx": dropped,
            },
            tmp_path,
        )
        assert r.passed, _messages(r)


# --- LQ-audit Phase 3: union `<Name>Props` aliases + generic shared bases ----

UNION_WIDGET_DROPPED = """\
import type { ReactElement } from "react"
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetNavigationProps extends ControlProps {
  readonly href: string
}

export interface WidgetActionProps extends ControlProps {
  readonly onClick?: () => void
}

export type WidgetProps = WidgetNavigationProps | WidgetActionProps

export const Widget = ({ href }: WidgetProps): ReactElement => <a href={href} />
"""

UNION_WIDGET_CONSUMED = """\
import type { ReactElement } from "react"
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetNavigationProps extends ControlProps {
  readonly href: string
}

export interface WidgetActionProps extends ControlProps {
  readonly onClick?: () => void
}

export type WidgetProps = WidgetNavigationProps | WidgetActionProps

export const Widget = ({ href, ...rest }: WidgetProps): ReactElement => (
  <a href={href} {...rest} />
)
"""

GENERIC_PROPS_TS = """\
import type { Ref } from "react"

export interface LiquidBaseProps<E extends HTMLElement = HTMLElement> {
  readonly className?: string
  readonly ref?: Ref<E>
}

export interface ControlProps<E extends HTMLElement = HTMLElement>
  extends LiquidBaseProps<E> {}
"""


class TestUnionAndGenericHeritage:
    def test_union_alias_dropped_axes_fail(self, tmp_path: Path) -> None:
        # The arms inherit `className` / `ref` from the shared base; the impl
        # never reads them. The union alias must not silently bypass the gate.
        r = _run({PROPS_PATH: PROPS_TS, WIDGET_PATH: UNION_WIDGET_DROPPED}, tmp_path)
        assert not r.passed
        assert "ref" in _messages(r)
        assert "className" in _messages(r)

    def test_union_alias_rest_spread_passes(self, tmp_path: Path) -> None:
        r = _run({PROPS_PATH: PROPS_TS, WIDGET_PATH: UNION_WIDGET_CONSUMED}, tmp_path)
        assert r.passed, _messages(r)

    def test_generic_base_dropped_axes_fail(self, tmp_path: Path) -> None:
        # `WidgetProps extends ControlProps<HTMLButtonElement>` — the generic
        # instantiation must resolve to the base so its axes are policed.
        widget = """\
import type { ReactElement } from "react"
import type { ControlProps } from "../../liquid-component-props"

export interface WidgetProps extends ControlProps<HTMLButtonElement> {
  readonly label: string
}

export const Widget = ({ label }: WidgetProps): ReactElement => <button>{label}</button>
"""
        r = _run({PROPS_PATH: GENERIC_PROPS_TS, WIDGET_PATH: widget}, tmp_path)
        assert not r.passed
        assert "ref" in _messages(r)
        assert "className" in _messages(r)
