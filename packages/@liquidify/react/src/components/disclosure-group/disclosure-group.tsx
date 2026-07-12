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
 * `checked`/`onChange` shape (ADR-0015).
 *
 * DisclosureGroup is **non-sizable** (ADR-0018/0020) and, like
 * `LabeledContent`, renders **no Liquid Glass material of its own by
 * default**: only the opt-in `translucent` variant carries glass. The content
 * region is UNMOUNTED (not merely hidden) while collapsed, so it contributes
 * no layout and no tab stops. Show/hide is a height **roll** (a `0fr↔1fr` grid
 * row) synced to the chevron rotation on the same `--lq-duration-standard`;
 * on collapse a children-bearing region stays mounted for the roll-out and
 * unmounts on its `animationend` (immediately under reduced motion / SSR).
 *
 * @remarks
 * Spec: LQ-721. Geometry, colour, and motion resolve entirely through
 * `var(--lq-*)` tokens via `data-variant` / `data-expanded` attribute
 * selectors in `styles.css`; no raw units live in source (ADR-0003). WAI-ARIA
 * **Disclosure (Show/Hide)** pattern — sibling and nested groups are
 * independent, with no single-open coordination and no roving tabindex
 * (ADR-0017).
 *
 * @example
 * ```tsx
 * <DisclosureGroup label="Advanced options" expanded={open} onExpandedChange={setOpen}>
 *   <Toggle aria-label="Low power mode" />
 * </DisclosureGroup>
 * ```
 */
import { useGlass } from "@liquidify/glass"
import type { AnimationEvent, MouseEvent, ReactElement, ReactNode } from "react"
import { useCallback, useEffect, useId, useRef, useState } from "react"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { useForwardedRef } from "../../shared/merge-refs"
import { TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"
import "../../styles.css"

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
 * Extends {@link ControlProps} (ADR-0023) — no `tint`, no `size`, and no
 * consumer-tunable `material`/`perf`: the `translucent` variant's glass
 * material is a fixed engine detail the component owns, identical in spirit
 * to `LabeledContent`'s hard-wired container material.
 *
 * @remarks
 * The boolean is a *presentation* triad (`expanded`/`defaultExpanded`/
 * `onExpandedChange`), NOT the value-bearing `checked`/`onChange` shape
 * (ADR-0015) — the same posture `Sheet`/`Alert`/`ContextMenu` take.
 */
export interface DisclosureGroupProps extends ControlProps {
  /**
   * The header's label (SwiftUI `titleKey:` / custom label view). A
   * `string | number` routes through the shared `TextLabel` guard into an
   * internal `Text` styled `variant="headline"`, `weight="bold"`,
   * `color="primary"` — the fixed header typography (ADR-0028). To style it
   * differently, pass your OWN `<Text>` (any `ReactNode`), which passes
   * through unwrapped and owns its typography. This is the button's
   * accessible name.
   */
  readonly label: ReactNode

  /**
   * The header's trailing glyph (SwiftUI disclosure indicator). Defaults to a
   * right-pointing chevron `<Icon name="chevron-right" tint="accent" />` that
   * rotates 90° on expand. To use a different glyph or colour, pass your OWN
   * `<Icon>` (any `ReactNode`); it renders inside the rotating
   * `.lq-disclosure-group-chevron` wrapper, so it still animates on toggle.
   *
   * @defaultValue `<Icon name="chevron-right" tint="accent" />`
   */
  readonly icon?: ReactNode

  /**
   * The revealed content (SwiftUI `\@ViewBuilder content:`). Mounted in the
   * DOM only while expanded (unmounted, not merely `hidden`, while
   * collapsed) — supports a nested `<DisclosureGroup>`, which renders its own
   * independent root with no auto-indent. Optional: a childless
   * DisclosureGroup is a pure header toggle whose only effect is its event
   * callbacks (e.g. lazy-loading content in {@link DisclosureGroupProps.onExpand}).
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
   * button. Always called, in both controlled and uncontrolled modes.
   */
  readonly onExpandedChange?: (expanded: boolean) => void

  /**
   * Fires on every header activation (pointer click, or `Space` / `Enter` on
   * the focused header button), BEFORE the expanded state resolves —
   * receives the raw DOM event. Use for side effects that should run on any
   * tap regardless of direction (analytics, haptics). Never fires while
   * {@link DisclosureGroupProps.disabled}.
   */
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void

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
   * When `false`, the expand/collapse roll (and its deferred unmount) is
   * suppressed: toggling shows/hides `children` instantly, exactly as under
   * `prefers-reduced-motion`. The chevron still rotates via CSS; kill that
   * per-instance if an instant swap is wanted there too. Used by DatePicker,
   * whose month/year wheel disclosure must not animate.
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
 *
 * @example
 * ```tsx
 * <DisclosureGroup label="Advanced options" defaultExpanded>
 *   <Toggle aria-label="Low power mode" />
 * </DisclosureGroup>
 * ```
 */
export const DisclosureGroup = ({
  label,
  icon,
  children,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  onClick,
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

  const [, setRef] = useForwardedRef<HTMLElement>(forwardedRef)

  const contentId = useId()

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

  // Only a children-bearing group has a content region to roll; a childless
  // header is a pure toggle with nothing to reveal.
  const hasContent = children != null

  // The roll must NOT play on the initial render (a `defaultExpanded` group
  // would otherwise animate open on load) — only on a real user toggle. This
  // latch flips true the first time `setExpanded` runs (header click, in both
  // controlled and uncontrolled modes) and stamps `data-animate` on the root;
  // the roll keyframes are scoped to `[data-animate="true"]`, so a freshly
  // mounted (initial or SSR) group renders at its resting height with no
  // animation.
  const [hasToggled, setHasToggled] = useState(false)

  // Keep the content mounted through the roll-OUT so the collapse actually
  // animates (the region is otherwise UNMOUNTED while collapsed). When
  // `resolvedExpanded` flips false we flag `exiting`; the root's
  // [data-expanded="false"] plays the roll-out keyframe while the chevron
  // rotates back on the same duration, and the content's animationend drops the
  // flag → unmount. Gated on `hasToggled` so the deferred unmount only happens
  // when the keyframe will actually play (same latch as the CSS) — otherwise a
  // non-animating collapse would strand the content awaiting an animationend
  // that never fires. Under reduced motion or without `matchMedia` (SSR/jsdom)
  // there is no exit animation to await (`canAnimate` false), so the flag is
  // never set and the content unmounts at once. Mirrors Overlay/Popup.
  const contentRef = useRef<HTMLDivElement>(null)
  const [exiting, setExiting] = useState(false)
  const wasExpanded = useRef(resolvedExpanded)
  useEffect(() => {
    const canAnimate =
      animated &&
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (wasExpanded.current && !resolvedExpanded && canAnimate && hasContent && hasToggled) setExiting(true)
    if (resolvedExpanded) setExiting(false)
    wasExpanded.current = resolvedExpanded
  }, [resolvedExpanded, hasContent, hasToggled, animated])

  // The roll finished — unmount. Only the roll-OUT (collapsed) unmounts; guard
  // on the content element itself so a nested group's roll bubbling here is
  // ignored, and on the collapsed state so the roll-IN's animationend is a
  // no-op.
  const onContentAnimationEnd = (event: AnimationEvent<HTMLDivElement>): void => {
    if (event.target === contentRef.current && !resolvedExpanded) setExiting(false)
  }

  const setExpanded = useCallback(
    (next: boolean): void => {
      // A real toggle happened — arm the roll for this and every later change.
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

  return (
    <div
      ref={setRef}
      data-variant={variant}
      data-expanded={resolvedExpanded}
      // Animation latch (§ roll): absent on the initial render so a
      // `defaultExpanded` group does not roll on load; the roll keyframes only
      // match once a real toggle has stamped it.
      data-animate={(animated && hasToggled) || undefined}
      {...(isTranslucent ? glassAttrs : {})}
      className={rootClassName}
    >
      <button
        type="button"
        className="lq-disclosure-group-header"
        aria-expanded={resolvedExpanded}
        aria-controls={contentId}
        disabled={disabled}
        data-disabled={disabled || undefined}
        // A native <button> already activates on both Space and Enter (WAI-ARIA
        // Disclosure pattern keyboard map) and a disabled button dispatches no
        // click at all, so a single onClick covers pointer + keyboard + the
        // disabled guard with no extra handler.
        onClick={(event) => {
          onClick?.(event)
          setExpanded(!resolvedExpanded)
        }}
      >
        <span className="lq-disclosure-group-label">
          <TextLabel variant="headline" weight="bold" color="primary">
            {label}
          </TextLabel>
        </span>
        {/* The rotating chevron wrapper carries the transform/transition (rides
            the root's [data-expanded]); the caller's `icon` (or the default
            accent chevron) sits inside, so a custom glyph still animates. */}
        <span className="lq-disclosure-group-chevron" aria-hidden="true">
          {icon ?? <Icon name="chevron-right" tint="accent" />}
        </span>
      </button>
      {/* Rolling reveal (spec ## Motion): the outer `.content` is the animated
          grid (0fr↔1fr row), the inner clips its overflow so `children` don't
          spill while the row collapses. Mounted while expanded OR mid roll-out
          (`exiting`); a childless group renders nothing to roll. */}
      {hasContent && (resolvedExpanded || exiting) ? (
        <div
          ref={contentRef}
          id={contentId}
          className="lq-disclosure-group-content"
          onAnimationEnd={onContentAnimationEnd}
        >
          <div className="lq-disclosure-group-content-inner">{children}</div>
        </div>
      ) : null}
    </div>
  )
}

DisclosureGroup.displayName = "DisclosureGroup"
