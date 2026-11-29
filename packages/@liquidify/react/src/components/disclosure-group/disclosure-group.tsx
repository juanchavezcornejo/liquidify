"use client"

/**
 * DisclosureGroup — the show/hide header + content pair of the
 * `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `DisclosureGroup(titleKey:isExpanded:content:)`:
 * a single tappable header (a label + a trailing chevron) that toggles the
 * visibility of arbitrary content beneath it. Unlike
 * `Sheet`/`Alert`/`ContextMenu` (LQ-721's Overlay-backed presentation
 * surfaces), DisclosureGroup is a plain **inline, interactive control** — no
 * scrim, no portal, no focus trap; the header is a real `<button>` in normal
 * document flow and the revealed content simply grows/shrinks the surrounding
 * layout. Its boolean state follows the same **presentation triad** shape as
 * those surfaces (`expanded`/`defaultExpanded`/`onExpandedChange`, mirroring
 * `open`/`defaultOpen`/`onOpenChange`) rather than a value-bearing control's
 * `checked`/`onChange` shape (ADR-0015). The header button is an internal
 * interactive element — DisclosureGroup exposes NO public click-level prop
 * (charter `docs/api-conventions.md` §1 rule 5); `onExpandedChange` is the
 * sole semantic callback.
 *
 * DisclosureGroup is **non-sizable** (ADR-0018/0020) and, like
 * `LabeledContent`, renders **no Liquid Glass material of its own by
 * default**: only the opt-in `translucent` variant carries glass. The content
 * region unmounts after its exit animation completes; it is inert and hidden
 * from accessibility as soon as collapse is requested, so it contributes no
 * interactive tab stops during exit. Once unmounted it contributes no layout. Show/hide is a height **roll** (a `0fr↔1fr` grid
 * row) synced to the chevron rotation on the same `--lq-duration-standard`,
 * driven by the shared {@link Presence} primitive (audit §6.2): on collapse
 * the content stays mounted (the SAME node) through the roll-out and unmounts
 * on its own `animationend` — never a painted null frame, and safe under
 * StrictMode / interrupted close-reopen. `animated={false}` (or the OS
 * reduced-motion signal) bypasses `Presence` entirely for an instant
 * show/hide.
 *
 * @remarks
 * Import from `@liquidify/react/disclosure-group` for a standalone consumer and
 * load `@liquidify/react/styles.css` once at the application boundary. The root
 * export is also supported; other root imports can retain its broader JS cost.
 *
 * Spec: LQ-721. Geometry, colour, and motion resolve entirely through
 * `var(--lq-*)` tokens via `data-variant` / `data-expanded` attribute
 * selectors in `styles.css`; no raw units live in source (ADR-0003). WAI-ARIA
 * **Disclosure (Show/Hide)** pattern — sibling and nested groups are
 * independent, with no single-open coordination and no roving tabindex
 * (ADR-0017). `ref` targets the semantic root `.lq-disclosure-group` `<div>`,
 * typed `Ref<HTMLDivElement>` (charter §4).
 *
 * @example
 * ```tsx
 * <DisclosureGroup label="Advanced options" expanded={open} onExpandedChange={setOpen}>
 *   <Toggle aria-label="Low power mode" />
 * </DisclosureGroup>
 * ```
 */
import { useGlass } from "@liquidify/glass"
import type { ReactElement, ReactNode } from "react"
import { useCallback, useContext, useId, useLayoutEffect, useRef, useState } from "react"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { useForwardedRef } from "../../shared/merge-refs"
import { Presence } from "../../shared/presence"
import { PresentationActivityContext } from "../../shared/presentation-layer"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"

export type { ControlProps } from "../../liquid-component-props"

/**
 * The material posture of the root — a pure material switch (§ Variants):
 * anatomy and content resolution are identical in both states, only the
 * root's glass presence changes (identical axis shape to `LabeledContent`).
 */
export type DisclosureGroupVariant = "plain" | "translucent"

/**
 * Props for the {@link DisclosureGroup} component.
 *
 * Extends {@link ControlProps}, narrowed to `HTMLDivElement` (charter §4) —
 * no `tint`, no `size`, and no consumer-tunable `material`/`perf`: the
 * `translucent` variant's glass material is a fixed engine detail the
 * component owns, identical in spirit to `LabeledContent`'s hard-wired
 * container material.
 *
 * @remarks
 * The boolean is a *presentation* triad (`expanded`/`defaultExpanded`/
 * `onExpandedChange`), NOT the value-bearing `checked`/`onChange` shape
 * (ADR-0015) — the same posture `Sheet`/`Alert`/`ContextMenu` take. There is
 * no public click-level prop (charter §1 rule 5): the header `<button>` is an
 * internal interactive element.
 */
export interface DisclosureGroupProps extends ControlProps<HTMLDivElement> {
  /**
   * The header's label (SwiftUI `titleKey:` / custom label view). A
   * `string | number` routes through the shared `TextLabel` guard into an
   * internal `Text` styled `variant="headline"`, `weight="bold"`,
   * `color="primary"` — the fixed header typography (ADR-0028). To style it
   * differently, pass your OWN `<Text>` (any `ReactNode`), which passes
   * through unwrapped and owns its typography, OR use
   * {@link DisclosureGroupProps.labelProps} to override individual axes while
   * keeping the fixed structure. This is the button's accessible name.
   */
  readonly label: ReactNode

  /**
   * Per-instance typography override for a `string | number` {@link
   * DisclosureGroupProps.label} (ADR-0028 rule 2, charter §2) — spread last
   * into the header's primary `TextLabel`, so an explicit value here wins
   * over the fixed `variant="headline"`/`weight="bold"`/`color="primary"`
   * defaults. Ignored when `label` is already a `ReactNode` element (e.g. a
   * caller-supplied `<Text>`), which passes through unwrapped and owns its
   * own axes.
   */
  readonly labelProps?: LabelProps

  /**
   * The header's trailing glyph (SwiftUI disclosure indicator). Defaults to a
   * chevron `<Icon name="chevron-right" tint="accent" />`: it points right
   * when collapsed in LTR, left in RTL, and down when expanded in either
   * direction. To use a different glyph or colour, pass your OWN
   * `<Icon>` (any `ReactNode`); it renders inside the rotating
   * `.lq-disclosure-group-chevron` wrapper, so it still animates on toggle.
   * Custom icons keep their own direction and the existing 0°→90° rotation;
   * only the default glyph mirrors in RTL. Both null and undefined use it.
   *
   * @defaultValue `<Icon name="chevron-right" tint="accent" />`
   */
  readonly icon?: ReactNode

  /**
   * The revealed content (SwiftUI `\@ViewBuilder content:`). Mounted while
   * expanded and retained on the same DOM node through an animated exit;
   * unmounted when that exit completes. Collapse immediately makes the region
   * inert and hidden from accessibility. With animation disabled or reduced
   * motion, collapse unmounts immediately. Supports a nested `<DisclosureGroup>`, which renders its own
   * independent root with no auto-indent. Optional: a childless
   * DisclosureGroup is a pure header toggle whose only effect is its event
   * callbacks (e.g. lazy-loading content in {@link DisclosureGroupProps.onExpandedChange}).
   * A childless header omits `aria-controls` because no content region exists;
   * use Button for an operation that does not represent expanded state.
   */
  readonly children?: ReactNode

  /**
   * Controlled expanded state (SwiftUI `isExpanded: Binding<Bool>`). Passing
   * this switches DisclosureGroup to controlled mode: the rendered state
   * always reflects this value and the consumer owns it via
   * {@link DisclosureGroupProps.onExpandedChange}.
   */
  readonly expanded?: boolean

  /**
   * Uncontrolled seed for the internal expanded state (ignored once
   * {@link DisclosureGroupProps.expanded} is supplied). SwiftUI's own
   * default is collapsed.
   *
   * @defaultValue `false`
   */
  readonly defaultExpanded?: boolean

  /**
   * Fires with the next boolean on every toggle path — pointer click
   * anywhere in the header row, or `Space` / `Enter` on the focused header
   * button. Always called, in both controlled and uncontrolled modes. The
   * sole semantic callback (charter §1 rule 5) — there is no public
   * click-level prop.
   */
  readonly onExpandedChange?: (expanded: boolean) => void

  /**
   * When `true`, sets the native `disabled` attribute on the header
   * `<button>`: removed from the tab order, not activatable via pointer or
   * keyboard, dimmed via `--lq-opacity-muted`. The group's current
   * collapsed/expanded content freezes at whatever it was.
   */
  readonly disabled?: boolean

  /**
   * Material posture of the root.
   *
   * @defaultValue `"plain"`
   */
  readonly variant?: DisclosureGroupVariant

  /**
   * When `false`, the expand/collapse roll (and its deferred unmount via
   * {@link Presence}) is suppressed: toggling shows/hides `children`
   * instantly, exactly as under `prefers-reduced-motion`. The chevron still
   * rotates via CSS; kill that per-instance if an instant swap is wanted
   * there too. Used by DatePicker, whose month/year wheel disclosure must not
   * animate.
   *
   * @defaultValue `true`
   */
  readonly animated?: boolean
}

/**
 * DisclosureGroup — the glass-conditional show/hide header + content pair of
 * `\@liquidify/react`.
 *
 * Renders a `.lq-disclosure-group` root containing a header button (label +
 * rotating chevron, carrying `aria-expanded` / `aria-controls`) and, only
 * while expanded, a content region carrying the caller's `children`.
 *
 * @param props - See {@link DisclosureGroupProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003); the chevron rotation keys off the root's
 *   `data-expanded` attribute.
 * - The {@link useGlass} call is the obligatory-glass engine seam (ADR-0012
 *   D3), called on every render regardless of `variant`; its returned props
 *   are applied to the root ONLY when `variant="translucent"`.
 * - No accordion coordination: a nested `<DisclosureGroup>` supplied inside
 *   `children` toggles fully independently of its parent (WAI-ARIA
 *   Disclosure pattern, not Tree/Accordion).
 * - The content region's exit lifecycle runs on the shared {@link Presence}
 *   primitive (audit §6.2) rather than a hand-rolled effect + animationend
 *   listener; `animated={false}` bypasses `Presence` for an instant
 *   show/hide.
 *
 * @example
 * ```tsx
 * <DisclosureGroup label="Advanced options" defaultExpanded>
 *   <Toggle aria-label="Low power mode" />
 * </DisclosureGroup>
 * ```
 */
export const DisclosureGroup = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const DisclosureGroup = ({
    label,
    labelProps,
    icon,
    children,
    expanded,
    defaultExpanded = false,
    onExpandedChange,
    disabled = false,
    variant = "plain",
    animated = true,
    className,
    ref: forwardedRef,
  }: DisclosureGroupProps): ReactElement => {
    // Engine seam (D3 / glass_required): called every render, but its props
    // are spread onto the root only when translucent — mirroring LabeledContent.
    // material "frosted" / perf "low" match the component's lack of continuous
    // motion (no edge-lensing needed for a panel that only resizes discretely).
    const { props: glassProps } = useGlass({ material: "frosted", perf: "low" })

    const [, setRef] = useForwardedRef<HTMLDivElement>(forwardedRef)

    const ownerOpen = useContext(PresentationActivityContext)
    const contentId = useId()
    const headerRef = useRef<HTMLButtonElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    const contentFocused = useRef(false)

    // The shared controlled/uncontrolled state machine (audit §6.1): mode is
    // resolved per render from `expanded !== undefined`, `defaultExpanded` seeds
    // once, and `onExpandedChange` fires in both modes. A header click always
    // requests the OPPOSITE of the resolved state, so the default same-value
    // no-op policy never suppresses a real toggle.
    const [resolvedExpanded, setResolvedExpanded] = useControllableState<boolean>({
      value: expanded,
      defaultValue: defaultExpanded,
      onChange: onExpandedChange,
      componentName: "DisclosureGroup",
      propName: "expanded",
    })

    // Parent-driven collapse can deactivate the focused descendant before a
    // browser allows focus into the inert subtree. Remember focus ownership and
    // return it to the still-available disclosure header on the closing commit.
    useLayoutEffect(() => {
      if (resolvedExpanded) return
      if (contentFocused.current || contentRef.current?.contains(document.activeElement)) headerRef.current?.focus()
      contentFocused.current = false
    }, [resolvedExpanded])

    // Only a children-bearing group has a content region to roll; a childless
    // header is a pure toggle with nothing to reveal.
    const hasContent = children != null

    // The roll must NOT play on the initial render (a `defaultExpanded` group
    // would otherwise animate open on load) — only on a real user toggle. This
    // latch flips true the first time `setExpanded` runs (header click, in both
    // controlled and uncontrolled modes) and stamps `data-animate` on the root;
    // the roll-IN keyframe is scoped to `[data-animate="true"]`, so a freshly
    // mounted (initial or SSR) group renders at its resting height with no
    // animation. The roll-OUT keyframe is intentionally NOT gated on this latch
    // (see the content region below) — Presence itself decides whether an exit
    // animates, and gating the CSS the same way the enter is gated would strand
    // a controlled group's PARENT-driven collapse (never routed through
    // `setExpanded`, so this latch never flips) at `data-state="exiting"`
    // forever, awaiting an `animationend` the suppressed CSS would never fire.
    const [hasToggled, setHasToggled] = useState(false)

    const setExpanded = useCallback(
      (next: boolean): void => {
        // A real toggle happened — arm the roll-in latch for this and every
        // later change.
        setHasToggled(true)
        setResolvedExpanded(next)
      },
      [setResolvedExpanded],
    )

    const isTranslucent = variant === "translucent"

    // Never write a literal inline style prop in JSX (ADR-0003 checker scans
    // source for that token) — spread the engine's own attrs object instead.
    const { className: glassClassName, ...glassAttrs } = glassProps

    const rootClassName = ["lq-disclosure-group", isTranslucent ? glassClassName : undefined, className]
      .filter(Boolean)
      .join(" ")

    // The revealed content (spec ## Motion): the outer `.content` is the
    // animated grid (0fr↔1fr row), the inner clips its overflow so `children`
    // don't spill while the row collapses. A childless group has nothing to
    // roll.
    const contentRegion = hasContent ? (
      <div
        ref={contentRef}
        id={contentId}
        className="lq-disclosure-group-content"
        inert={!resolvedExpanded}
        aria-hidden={!resolvedExpanded || undefined}
        onFocusCapture={() => {
          contentFocused.current = true
        }}
        onBlurCapture={(event) => {
          if (resolvedExpanded) contentFocused.current = event.currentTarget.contains(event.relatedTarget)
        }}
        onClickCapture={(event) => {
          if (!resolvedExpanded) {
            event.preventDefault()
            event.stopPropagation()
          }
        }}
        onKeyDownCapture={(event) => {
          if (!resolvedExpanded) {
            event.preventDefault()
            event.stopPropagation()
          }
        }}
      >
        <div className="lq-disclosure-group-content-inner">
          <PresentationActivityContext.Provider value={resolvedExpanded && ownerOpen}>
            {children}
          </PresentationActivityContext.Provider>
        </div>
      </div>
    ) : null

    return (
      <div
        ref={setRef}
        data-variant={variant}
        data-expanded={resolvedExpanded}
        data-animate={(animated && hasToggled) || undefined}
        {...(isTranslucent ? glassAttrs : {})}
        className={rootClassName}
      >
        <button
          ref={headerRef}
          type="button"
          className="lq-disclosure-group-header"
          aria-expanded={resolvedExpanded}
          aria-controls={hasContent ? contentId : undefined}
          disabled={disabled}
          data-disabled={disabled || undefined}
          // A native <button> already activates on both Space and Enter (WAI-ARIA
          // Disclosure pattern keyboard map) and a disabled button dispatches no
          // click at all, so a single onClick covers pointer + keyboard + the
          // disabled guard with no extra handler. Internal wiring only — no
          // public click-level prop exists (charter §1 rule 5).
          onClick={() => setExpanded(!resolvedExpanded)}
        >
          <span className="lq-disclosure-group-label">
            <TextLabel variant="headline" weight="bold" color="primary" {...labelProps}>
              {label}
            </TextLabel>
          </span>
          {/* The rotating chevron wrapper carries the transform/transition (rides
            the root's [data-expanded]); the caller's `icon` (or the default
            accent chevron) sits inside, so a custom glyph still animates. */}
          <span
            className="lq-disclosure-group-chevron"
            data-default-icon={icon === undefined || icon === null || undefined}
            aria-hidden="true"
          >
            {icon ?? <Icon name="chevron-right" tint="accent" />}
          </span>
        </button>
        {contentRegion === null ? null : animated ? (
          // The shared presence primitive (audit §6.2) owns the exit lifecycle:
          // the SAME content node stays mounted through the roll-out and
          // unmounts on its own animationend — no painted null frame, safe
          // under StrictMode / interrupted close-reopen.
          <Presence present={resolvedExpanded}>{contentRegion}</Presence>
        ) : resolvedExpanded ? (
          // animated=false: bypass Presence entirely for an instant show/hide.
          contentRegion
        ) : null}
      </div>
    )
  }
  DisclosureGroup.displayName = "DisclosureGroup"
  return DisclosureGroup
})()
