"""Unit tests for scripts/checks/component_api.py · LQ-702 (ADR-0018)."""
from pathlib import Path

from scripts.checks.component_api import ComponentApi

COMP = "packages/@liquidify/react/src/components"


def _run(files: dict[str, str], tmp_path: Path):
    paths = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    return ComponentApi(changed_files=paths, stage="pre-commit").run()


GOOD = (
    'import { useGlass } from "@liquidify/glass"\n'
    "export interface ToggleProps { readonly ref?: unknown }\n"
    "export const Toggle = (_: ToggleProps) => { useGlass({}); return <button data-checked /> }\n"
)


class TestMetadata:
    def test_metadata(self) -> None:
        assert ComponentApi.name == "component_api"
        assert ComponentApi.stages == ["pre-commit"]


class TestAllowed:
    def test_well_formed_component_passes(self, tmp_path: Path) -> None:
        assert _run({f"{COMP}/toggle/toggle.tsx": GOOD}, tmp_path).passed

    def test_non_impl_files_ignored(self, tmp_path: Path) -> None:
        assert _run({f"{COMP}/toggle/toggle.stories.tsx": "export const x = 1\n"}, tmp_path).passed

    def test_local_export_alias_is_the_public_name(self, tmp_path: Path) -> None:
        src = (
            "export interface AppBarProps { readonly ref?: unknown }\n"
            "function AppBarRoot(_: AppBarProps) { return <div /> }\n"
            "export { AppBarRoot as AppBar }\n"
        )
        assert _run({f"{COMP}/app-bar/app-bar.tsx": src}, tmp_path).passed

    def test_family_member_uses_its_actual_props_signature(self, tmp_path: Path) -> None:
        src = (
            "export interface AppBarExpandableRegionProps { readonly ref?: unknown }\n"
            "export function ExpandableBarRegion(_: AppBarExpandableRegionProps) { return <div /> }\n"
        )
        assert _run({f"{COMP}/expandable-bar-region/expandable-bar-region.tsx": src}, tmp_path).passed


class TestBanned:
    def test_exporting_a_different_alias_does_not_export_the_local_name(self, tmp_path: Path) -> None:
        src = (
            "export interface ToggleProps { readonly ref?: unknown }\n"
            "function Toggle(_: ToggleProps) { return <button /> }\n"
            "export { Toggle as SomethingElse }\n"
        )
        assert not _run({f"{COMP}/toggle/toggle.tsx": src}, tmp_path).passed

    def test_family_member_still_requires_an_exported_props_type_and_ref(self, tmp_path: Path) -> None:
        for declaration in [
            "interface AppBarExpandableRegionProps { readonly ref?: unknown }",
            "export interface AppBarExpandableRegionProps { readonly open?: boolean }",
        ]:
            src = declaration + "\nexport function ExpandableBarRegion(_: AppBarExpandableRegionProps) { return <div /> }\n"
            assert not _run({f"{COMP}/expandable-bar-region/expandable-bar-region.tsx": src}, tmp_path).passed

    def test_missing_props_export_blocked(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            "interface ToggleProps { readonly ref?: unknown }\n"
            "export const Toggle = (_: ToggleProps) => { useGlass({}); return <button /> }\n"
        )
        assert not _run({f"{COMP}/toggle/toggle.tsx": src}, tmp_path).passed

    def test_missing_ref_blocked(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            "export interface ToggleProps { readonly checked?: boolean }\n"
            "export const Toggle = (_: ToggleProps) => { useGlass({}); return <button /> }\n"
        )
        assert not _run({f"{COMP}/toggle/toggle.tsx": src}, tmp_path).passed

    def test_data_glass_attribute_blocked(self, tmp_path: Path) -> None:
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            "export interface ToggleProps { readonly ref?: unknown }\n"
            'export const Toggle = (_: ToggleProps) => { useGlass({}); return <button data-glass-material="x" /> }\n'
        )
        assert not _run({f"{COMP}/toggle/toggle.tsx": src}, tmp_path).passed


# --- LQ-audit Phase 3: union `<Name>Props` aliases + generic shared bases ----

PROPS_PATH = "packages/@liquidify/react/src/liquid-component-props.ts"

# Plain (non-generic) hierarchy — isolates the union-alias mechanism.
PLAIN_BASE_TS = (
    'import type { Ref } from "react"\n'
    "export interface LiquidBaseProps {\n"
    "  readonly className?: string\n"
    "  readonly ref?: Ref<HTMLElement>\n"
    "}\n"
    "export interface ControlProps extends LiquidBaseProps {}\n"
)

# Generic hierarchy per the Phase 3 charter (docs/api-conventions.md) — the
# element type parameter flows down so `ref` is typed to the rendered element.
GENERIC_BASE_TS = (
    'import type { Ref } from "react"\n'
    "export interface LiquidBaseProps<E extends HTMLElement = HTMLElement> {\n"
    "  readonly className?: string\n"
    "  readonly ref?: Ref<E>\n"
    "}\n"
    "export interface ControlProps<E extends HTMLElement = HTMLElement>\n"
    "  extends LiquidBaseProps<E> {}\n"
)

UNION_LINK = (
    'import { useGlass } from "@liquidify/glass"\n'
    'import type { ControlProps } from "../../liquid-component-props"\n'
    "export interface LinkNavigationProps extends ControlProps {\n"
    "  readonly href: string\n"
    "}\n"
    "export interface LinkActionProps extends ControlProps {\n"
    "  readonly onClick: () => void\n"
    "}\n"
    "export type LinkProps = LinkNavigationProps | LinkActionProps\n"
    "export const Link = (_: LinkProps) => { useGlass({}); return <a /> }\n"
)


class TestUnionPropsAlias:
    def test_union_alias_with_ref_in_every_arm_passes(self, tmp_path: Path) -> None:
        # `type LinkProps = A | B` where every arm reaches `ref` via the shared
        # base — the checker must resolve the alias into its arms instead of
        # treating the alias as "no props interface" and demanding forwardRef.
        r = _run({PROPS_PATH: PLAIN_BASE_TS, f"{COMP}/link/link.tsx": UNION_LINK}, tmp_path)
        assert r.passed, [f.message for f in r.findings]

    def test_union_alias_arm_without_ref_blocked(self, tmp_path: Path) -> None:
        # Strict all-arms conformance: one arm not reaching `ref` is an error.
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            'import type { ControlProps } from "../../liquid-component-props"\n'
            "export interface LinkNavigationProps extends ControlProps {\n"
            "  readonly href: string\n"
            "}\n"
            "export interface LinkActionProps {\n"
            "  readonly onClick: () => void\n"
            "}\n"
            "export type LinkProps = LinkNavigationProps | LinkActionProps\n"
            "export const Link = (_: LinkProps) => { useGlass({}); return <a /> }\n"
        )
        r = _run({PROPS_PATH: PLAIN_BASE_TS, f"{COMP}/link/link.tsx": src}, tmp_path)
        assert not r.passed
        assert any("LinkActionProps" in f.message for f in r.findings)

    def test_union_alias_omit_arm_passes(self, tmp_path: Path) -> None:
        # A union arm that is itself `Omit<X, …>` reuses the generic handling.
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            'import type { ControlProps } from "../../liquid-component-props"\n'
            "export interface LinkNavigationProps extends ControlProps {\n"
            "  readonly href: string\n"
            '  readonly download?: string\n'
            "}\n"
            "export interface LinkActionProps extends ControlProps {\n"
            "  readonly onClick: () => void\n"
            "}\n"
            'export type LinkProps = Omit<LinkNavigationProps, "download"> | LinkActionProps\n'
            "export const Link = (_: LinkProps) => { useGlass({}); return <a /> }\n"
        )
        r = _run({PROPS_PATH: PLAIN_BASE_TS, f"{COMP}/link/link.tsx": src}, tmp_path)
        assert r.passed, [f.message for f in r.findings]

    def test_union_alias_with_inline_object_arm_blocked(self, tmp_path: Path) -> None:
        # An arm that is not a resolvable interface (inline object type) is an
        # explicit error, never a silent skip.
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            'import type { ControlProps } from "../../liquid-component-props"\n'
            "export interface LinkActionProps extends ControlProps {\n"
            "  readonly onClick: () => void\n"
            "}\n"
            "export type LinkProps = { href: string } | LinkActionProps\n"
            "export const Link = (_: LinkProps) => { useGlass({}); return <a /> }\n"
        )
        r = _run({PROPS_PATH: PLAIN_BASE_TS, f"{COMP}/link/link.tsx": src}, tmp_path)
        assert not r.passed

    def test_alias_to_unresolvable_name_blocked(self, tmp_path: Path) -> None:
        # `type LinkProps = SomethingUndeclared` — not analyzable → explicit error.
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            "export type LinkProps = SomethingUndeclared\n"
            "export const Link = (_: LinkProps) => { useGlass({}); return <a /> }\n"
        )
        r = _run({PROPS_PATH: PLAIN_BASE_TS, f"{COMP}/link/link.tsx": src}, tmp_path)
        assert not r.passed


class TestGenericBaseHeritage:
    def test_generic_base_instantiation_resolves_ref(self, tmp_path: Path) -> None:
        # `WidgetProps extends ControlProps<HTMLButtonElement>` must pass
        # through the generic instantiation to the base, where `ref` lives.
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            'import type { ControlProps } from "../../liquid-component-props"\n'
            "export interface WidgetProps extends ControlProps<HTMLButtonElement> {\n"
            "  readonly checked?: boolean\n"
            "}\n"
            "export const Widget = (_: WidgetProps) => { useGlass({}); return <button /> }\n"
        )
        r = _run({PROPS_PATH: GENERIC_BASE_TS, f"{COMP}/widget/widget.tsx": src}, tmp_path)
        assert r.passed, [f.message for f in r.findings]

    def test_generic_union_combined_passes(self, tmp_path: Path) -> None:
        # Both mechanisms together: a discriminated union whose arms extend
        # generic base instantiations (the charter's Link shape).
        src = (
            'import { useGlass } from "@liquidify/glass"\n'
            'import type { ControlProps } from "../../liquid-component-props"\n'
            "export interface LinkNavigationProps extends ControlProps<HTMLAnchorElement> {\n"
            "  readonly href: string\n"
            "}\n"
            "export interface LinkActionProps extends ControlProps<HTMLButtonElement> {\n"
            "  readonly onClick: () => void\n"
            "}\n"
            "export type LinkProps = LinkNavigationProps | LinkActionProps\n"
            "export const Link = (_: LinkProps) => { useGlass({}); return <a /> }\n"
        )
        r = _run({PROPS_PATH: GENERIC_BASE_TS, f"{COMP}/link/link.tsx": src}, tmp_path)
        assert r.passed, [f.message for f in r.findings]
