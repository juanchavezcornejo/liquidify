"use client"

/**
 * Panel — the glass-surfaced titled container of the `\@liquidify/react` package.
 *
 * The web analogue of the demo-app's private `GlassPanel` helper — a titled
 * card that groups related content ("Account", "Terms", "Storage") behind a
 * single **Liquid Glass surface**, so a screen reads as distinct sections that
 * let the backdrop lens through.
 *
 * Panel is the **glass sibling of {@link GroupBox}**, and the material
 * distinction is the whole reason both ship: GroupBox paints an opaque
 * grouped-background fill the backdrop never passes through (no `lq-glass`
 * ever mounts), while Panel mounts a *real* glass surface whose `material`
 * (`frosted` · `regular` · `clear`) the consumer chooses. Panel is the one
 * presentational container that surfaces that knob publicly.
 *
 * Panel is **purely presentational, non-interactive, and non-sizable**: it has
 * no value, no controlled state, and no gesture — a pure function of `label` +
 * `material` + `children`, re-evaluated on every render. Any statefulness
 * inside it (a nested `Toggle`'s `checked`, a `ProgressIndicator`'s `value`)
 * belongs entirely to its children.
 *
 * @remarks
 * Spec: LQ-754. Geometry and colour resolve entirely through `var(--lq-*)`
 * tokens via plain element/class selectors in `styles.css`; no raw units live
 * in source (ADR-0003). `label` routes through the shared `TextLabel` guard
 * (ADR-0028): a bare `string` is wrapped in the internal `Text`
 * (`variant="headline"`, `weight="semibold"`, `color="secondary"`), while any
 * other `ReactNode` (e.g. an icon+text composite) passes through unwrapped so
 * the caller keeps ownership of its own typography/icon.
 *
 * Panel is an **inline flow surface, not an overlay** — it mounts no portal
 * and never floats, so it composes over none of the shared Popup/Overlay
 * primitives. Nested Panels each mount their own independent glass surface
 * (glass-on-glass); there is no fill-elevation ladder, which is GroupBox's
 * opaque-only behaviour.
 *
 * @example
 * ```tsx
 * <Panel label="Account">
 *   <LabeledContent label="Name" value="Ada Lovelace" />
 *   <LabeledContent label="Plan" value="Pro" />
 * </Panel>
 *
 * <Panel label="Terms" material="clear">
 *   <Toggle aria-label="I agree to the terms" />
 * </Panel>
 * ```
 */
import { useGlass } from "@liquidify/glass"
import { GlassMorphBoundary, useGlassMorphSurface } from "@liquidify/motion/react"
import { type ReactElement, type ReactNode, useId } from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { type LabelProps, TextLabel } from "../../shared/text-label"

export type { PresentationalProps } from "../../liquid-component-props"

/**
 * Props for the {@link Panel} component.
 *
 * Extends {@link PresentationalProps}`<HTMLDivElement>` (ADR-0023; charter §4)
 * — the presentational base, the only one permitted to carry `material` /
 * `perf`, narrowed to the concrete root element. Panel therefore exposes the
 * glass-material knob but **no** `tint` (it has no accent surface) and no
 * `size` (its geometry is fixed). The `<HTMLDivElement>` argument types the
 * inherited `ref` as `Ref<HTMLDivElement>`, truthfully targeting the
 * `role="group"` glass root `<div>`.
 *
 * @remarks
 * No controlled triad (ADR-0015/0017): Panel holds no value/state of its own,
 * so `label`, `material` and `children` are one-directional display content,
 * not a controlled/uncontrolled pair — there is nothing for a consumer to
 * "change back."
 */
export interface PanelProps extends PresentationalProps<HTMLDivElement> {
  /**
   * The card's title (`GlassPanel(label:)` / SwiftUI `GroupBox(_:content:)`).
   * A `string` routes through the `TextLabel` guard into an internal `Text`
   * (`variant="headline"`, `weight="semibold"`, `color="secondary"` by
   * default, overridable per-instance via `labelProps`) carrying the id the
   * root's `aria-labelledby` targets. A `ReactNode` (e.g. an icon+text
   * composite) passes through unwrapped so the caller keeps ownership of its
   * own typography and icon (`labelProps` has no effect on this shape).
   * Omitted, or supplied as a non-renderable value (`false` / `null` /
   * `true` / `""`), renders no label region and no `aria-labelledby` — an
   * intentionally unnamed group.
   */
  readonly label?: ReactNode

  /**
   * Per-instance typography override for a `string` `label` (ADR-0028,
   * charter §2) — spread last onto the internal `Text` so an explicit value
   * wins over the `headline`/`semibold`/`secondary` default. No effect when
   * `label` is a `ReactNode` (passes through `TextLabel` unwrapped) or
   * omitted/non-renderable.
   */
  readonly labelProps?: LabelProps

  /**
   * Optional id forwarded verbatim to the `role="group"` glass root, so a
   * consumer can target the surface from its own `aria-*` wiring. Panel's
   * internal label id is generated separately and never collides with it.
   */
  readonly id?: string

  /**
   * The grouped content (`{ … }` content closure, children role: `content`) —
   * content-agnostic: hosts `LabeledContent` rows, a `Toggle`, a
   * `ProgressIndicator`, or a nested `Panel`/`GroupBox`.
   */
  readonly children: ReactNode
}

/**
 * Panel — the glass-surfaced titled container of `\@liquidify/react`.
 *
 * Renders a single non-interactive `<div role="group">` (`.lq-panel`) that
 * **is itself the glass surface**, carrying a conditional `aria-labelledby` —
 * present only when `label` is a renderable node, absent entirely otherwise
 * (including `false`/`null`/`true`/`""`). There is no moving element — Panel
 * is static, like `GroupBox`/`LabeledContent`/`Gauge`; nothing repositions,
 * resizes, or transitions on its own, and a `material` swap is an
 * instantaneous next-paint change rather than a tween.
 *
 * @param props - See {@link PanelProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003).
 * - The {@link useGlass} call is the engine seam (ADR-0012 D3) — and unlike
 *   `GroupBox`, whose seam is notional, Panel **applies** the returned props:
 *   the `lq-glass` class, the `data-glass-*` attributes and the composed
 *   `--lq-glass-*` custom properties all land on the root. The spread `style`
 *   is the single sanctioned inline-style carve-out (ADR-0003); no literal
 *   `style={…}` is written here.
 * - No `tabIndex`: Panel is never part of the tab sequence; any focusable
 *   descendant inside `children` is reached in natural DOM order.
 *
 * @example
 * ```tsx
 * <Panel label="Account" material="frosted">
 *   <LabeledContent label="Name" value="Ada Lovelace" />
 * </Panel>
 * ```
 */
export const Panel = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const Panel = ({ label, labelProps, children, className, material, perf, id, ref }: PanelProps): ReactElement => {
    const morphRef = useGlassMorphSurface(ref)
    // Engine seam (D3 / glass_required), called every render. Unlike GroupBox,
    // the returned props ARE applied below — Panel's root is the Liquid Glass
    // surface itself, with the consumer's material/perf flowing straight into
    // the engine's resolution chain (prop ?? <Material default> ?? "regular").
    const {
      props: { className: glassClassName, ...glassAttrs },
    } = useGlass({ material, perf })

    const labelId = useId()
    // Renderable-node presence guard (audit §7): `false`, `null`, `true`, and
    // `""` are all non-rendering per React's own child-elision rules (mirrored
    // by TextLabel), so none of them may produce a label region or a dangling
    // `aria-labelledby` — only an actually-rendering `label` does.
    const hasLabel = label != null && label !== false && label !== true && label !== ""

    return (
      // `lq-panel` leads the class list — Button's idiom — so the surface stays
      // targetable and the SSR marker (`class="lq-panel…`) is truthful.
      // biome-ignore lint/a11y/useSemanticElements: role="group" is the correct WAI-ARIA primitive for a static titled container with no form-association semantics — never a native <fieldset> (the same reasoning shared/card.tsx records for GroupBox). The root must stay a <div> because it IS the glass surface: the engine's class/data-glass-*/--lq-glass-* land here, and <fieldset>'s UA-rendered border and legend layout would fight the material.
      <div
        ref={morphRef}
        {...glassAttrs}
        id={id}
        role="group"
        aria-labelledby={hasLabel ? labelId : undefined}
        className={["lq-panel", glassClassName, className].filter(Boolean).join(" ")}
      >
        <GlassMorphBoundary>
          {hasLabel ? (
            <div id={labelId} className="lq-panel-label">
              <TextLabel variant="headline" weight="semibold" color="secondary" {...labelProps}>
                {label}
              </TextLabel>
            </div>
          ) : null}
          <div className="lq-panel-content">{children}</div>
        </GlassMorphBoundary>
      </div>
    )
  }
  Panel.displayName = "Panel"
  return Panel
})()
