// biome-ignore-all lint/a11y/useSemanticElements: a native <hr> is a block-level rule that cannot express the vertical orientation this component also renders (spec ## Anatomy) — one consistent role-bearing <div> root is used across both orientations, mirroring GroupBox's role="group" <div> rationale. File-scoped (not per-node) because this diagnostic and useAriaPropsForRole both anchor to the identical `role="separator"` token, and Biome only honours one node-local suppression comment per exact diagnostic range.
"use client"

/**
 * Divider — the static hairline separator of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `Divider()` — a thin rule that separates
 * adjacent content: the boundary between two rows in a settings list, two
 * labelled values, or two sections of a card. Like {@link EmptyState} and
 * `LabeledContent`'s `variant="plain"` posture, Divider renders **no Liquid
 * Glass material of its own** — it is the single plainest presentational
 * primitive in the catalog.
 *
 * SwiftUI's `Divider()` is parameter-less — its entire surface — and infers
 * orientation *implicitly* from the enclosing stack's minor axis (`VStack` ⇒
 * horizontal rule, `HStack` ⇒ vertical rule). The web has no implicit
 * container axis, so this component adds the **one** meaningful prop:
 * {@link DividerProps.orientation}. Every other SwiftUI default (thickness,
 * colour, length, glass) stays unset and resolves from the shared scheme-aware
 * system-gray-3 hairline, never a per-instance override.
 *
 * Divider is **purely presentational, non-interactive, and non-sizable**: it
 * has no value, no controlled state, and no `children` — it is a rule, not a
 * container. It is a pure function of `orientation`, re-evaluated on every
 * render, mirroring `EmptyState`/`GroupBox`'s posture.
 *
 * @remarks
 * Spec: LQ-tbd. Geometry and colour resolve entirely through `var(--lq-*)`
 * tokens via the `data-orientation` attribute selector in `styles.css`; no
 * raw units live in source (ADR-0003).
 *
 * @example
 * ```tsx
 * <Divider />
 * <Divider orientation="vertical" />
 * ```
 */
import { useGlass } from "@liquidify/glass"
import type { ReactElement } from "react"
import type { ControlProps } from "../../liquid-component-props"
import { useForwardedRef } from "../../shared/merge-refs"

export type { ControlProps } from "../../liquid-component-props"

/**
 * Props for the {@link Divider} component.
 *
 * Extends {@link ControlProps}`<HTMLDivElement>` (ADR-0023; charter §4) — a
 * plain control base narrowed to the concrete root element: no `material`/
 * `perf` (material-less, confirmed by the reference), no `tint` (nothing in
 * the demo or the HIG exercises a tinted divider), and no `size` (Divider is
 * not sizable — geometry is fixed). The `<HTMLDivElement>` argument types the
 * inherited `ref` as `Ref<HTMLDivElement>`, truthfully targeting the
 * `role="separator"` root `<div>`.
 *
 * @remarks
 * No controlled triad (ADR-0015/0017): Divider has no `value`/`checked` and
 * no `onChange` — it is a pure, stateless function of `orientation` plus the
 * `className` and `ref`. No `children`: Divider is a rule, not a
 * container, and accepts none.
 */
export interface DividerProps extends ControlProps<HTMLDivElement> {
  /**
   * The rule's axis — the web analogue of SwiftUI inferring orientation from
   * the enclosing stack (`VStack` ⇒ horizontal, `HStack` ⇒ vertical). Drives
   * both the visual geometry and `aria-orientation` in one.
   *
   * @defaultValue `"horizontal"`
   */
  readonly orientation?: "horizontal" | "vertical"
}

/**
 * Divider — the glass-free hairline separator of `\@liquidify/react`.
 *
 * Renders a single non-interactive `<div role="separator">` (`.lq-divider`)
 * carrying `data-orientation` and `aria-orientation`, both driven 1:1 by the
 * `orientation` prop. There is no moving element — Divider is fully static,
 * like `EmptyState`/`GroupBox`; nothing repositions, resizes, or transitions.
 *
 * @param props - See {@link DividerProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003).
 * - The {@link useGlass} call is the obligatory-glass engine seam (ADR-0012
 *   D3), called every render. Only its resolved contrast attribute is applied;
 *   glass always belongs to the container, never to the rule itself.
 * - No `tabIndex`: Divider is never part of the tab sequence — the static
 *   WAI-ARIA `separator` pattern, not the focusable window-splitter variant.
 *
 * @example
 * ```tsx
 * <Divider />
 * ```
 */
export const Divider = /* @__PURE__ */ (() => {
  const Divider = ({ orientation = "horizontal", className, ref: forwardedRef }: DividerProps): ReactElement => {
    // Engine seam (D3 / glass_required): Divider participates in the glass
    // engine lifecycle but renders no surface of its own — identical posture
    // to EmptyState/GroupBox. material "clear" / perf "low" keep the seam
    // cheap and inert.
    const { props: glassProps } = useGlass({ material: "clear", perf: "low" })
    const contrastProps = { "data-glass-contrast": glassProps["data-glass-contrast"] }

    const [, setRef] = useForwardedRef<HTMLDivElement>(forwardedRef)

    return (
      // biome-ignore lint/a11y/useFocusableInteractive: this is the static WAI-ARIA separator pattern (never focusable, no tabindex), not the focusable window-splitter variant — per spec ## Accessibility / ## Interaction, Divider is intentionally excluded from the tab order.
      <div
        ref={setRef}
        // biome-ignore lint/a11y/useAriaPropsForRole: aria-valuenow/-min/-max are required only by the focusable "window-splitter" separator variant per WAI-ARIA APG — this static, non-focusable separator carries no value range to report (spec ## Accessibility).
        role="separator"
        aria-orientation={orientation}
        data-orientation={orientation}
        {...contrastProps}
        className={["lq-divider", className].filter(Boolean).join(" ")}
      />
    )
  }
  Divider.displayName = "Divider"
  return Divider
})()
