"use client"

/**
 * Picker — the multi-style value-selection control of the `\@liquidify/react`
 * package.
 *
 * The web analogue of SwiftUI `Picker(…)` with its four `pickerStyle`
 * variants: `menu`, `wheel`, `segmented`, and `radioGroup`.
 * Renders Apple's Liquid Glass material via the CSS/SVG glass engine
 * (ADR-0009). The glass material appears on the floating popover panel
 * (`menu` style) and on the sliding selection pill
 * (`segmented` style) and the center selection band (`wheel` style).
 * Container bodies and rows are not glass. The `radioGroup` style is the one
 * variant with **no glass surface and no moving element** — a flat vertical
 * stack of native-radio rows with a trailing token-filled checkmark indicator
 * (the iOS checkmark-row idiom; resolved iOS-faithful-first per ADR-0014/0027).
 *
 * @remarks
 * Spec: LQ-716. Geometry, colour, and motion are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003). The `menu` trigger is a
 * borderless Button (accent label + trailing up/down arrows icon); clicking it
 * opens a glass listbox panel through the shared {@link Popup} primitive
 * (spec acceptance criterion 7: no per-component overlay). Popup owns the
 * portal to `<body>` (so no ancestor `overflow` clips the panel), the
 * production positioning (collision flip / shift / viewport padding through
 * the shared geometry layer, §6.3), Escape + outside-pointerdown dismissal
 * with focus restore, and the `<Theme>` scheme re-stamp across the portal;
 * the enclosing `<Material>` / `<Backdrop>` still apply (React context
 * crosses the portal).
 *
 * @example
 * ```tsx
 * <Picker
 *   aria-label="Color"
 *   items={[
 *     { value: "red", label: "Red" },
 *     { value: "green", label: "Green" },
 *     { value: "blue", label: "Blue" },
 *   ]}
 *   defaultValue="red"
 *   onChange={setColor}
 * />
 * ```
 */
import { LENS_PRESETS, useGlass, useLiquidLens } from "@liquidify/glass"
import {
  type AriaAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { requireAccessibleName } from "../../shared/consumer-text"
import { isRtl } from "../../shared/direction"
import { edgeIndex, indexOf, resolveFocusIndex, stepIndex } from "../../shared/list-navigation"
import { MenuRow } from "../../shared/menu-row"
import { useForwardedRef } from "../../shared/merge-refs"
import { Popup } from "../../shared/popup"
import { PressableSurface } from "../../shared/pressable-surface"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { Thumb } from "../../shared/thumb"
import { Track } from "../../shared/track"
import { useControllableState } from "../../shared/use-controllable-state"
import { Wheel } from "../../shared/wheel"

export type { ControlProps } from "../../liquid-component-props"

/** The visual variants of the Picker — maps to SwiftUI `pickerStyle`. */
export type PickerVariant = "menu" | "wheel" | "segmented" | "radioGroup"

/**
 * The trigger corner the `menu` panel anchors to.
 *
 * The corner picks the side the panel opens on and the trigger edge it aligns
 * with: `top-*` opens BELOW the trigger and grows downward, `bottom-*` opens
 * ABOVE and grows upward; `*-left` aligns the panel's left edge with the
 * trigger's left edge, `*-right` the right edges (mirrored under `dir="rtl"`).
 * So `"top-left"` grows down-right, `"top-right"` down-left, `"bottom-left"`
 * up-right, `"bottom-right"` up-left, each one anchor gap off the trigger.
 * Near a viewport edge the shared geometry layer may flip/shift the panel to
 * keep it on screen (§6.3). Ignored by the `segmented` and `wheel` styles
 * (no popover).
 */
export type PickerPlacement = "top-left" | "top-right" | "bottom-left" | "bottom-right"

/**
 * One option in the {@link Picker} value-select model.
 *
 * `value` is the stable controlled key; `label` is the visible content (text
 * or an icon node); `disabled` greys the option, ignores taps, and skips it
 * during keyboard navigation. `icon` is an optional leading icon for the
 * `segmented` style.
 */
export interface PickerItem {
  /** Stable key — the controlled value committed when this item is selected. */
  readonly value: string
  /** Visible item content: text or an icon node. */
  readonly label: ReactNode
  /** When `true`, the item is greyed, ignores taps, and is keyboard-skipped. */
  readonly disabled?: boolean
  /** Optional leading icon for the `segmented` style. */
  readonly icon?: ReactNode
}

/**
 * Props for the {@link Picker} component.
 *
 * Extends {@link ControlProps} — the interactive-control base (ADR-0023) — so
 * it is tint-free by construction: there is no `tint` axis in v1 (accent is
 * always `--lq-color-accent`). As a control it also exposes no `material` /
 * `perf` (the glass materials are fixed engine details per ADR-0016/0023).
 * Picker adds the value-bearing string controlled triad (ADR-0015), the `items`
 * model, whole-control `disabled`, and the `variant` axis.
 *
 * @remarks
 * The control renders no group text of its own, so an accessible name **must**
 * be supplied via `aria-label` / `aria-labelledby`. The public `ref` is narrowed
 * to the outer root `<div>` (`ControlProps<HTMLDivElement>`, charter §4). No
 * `asChild` seam is exposed (the base is `ControlProps`, not `SlottableProps`) —
 * the control is fixed internal elements (ADR-0016), and its options are supplied
 * via `items`, never as JSX children (charter §8 children role: none).
 */
interface PickerBaseProps extends ControlProps<HTMLDivElement>, Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /** The selectable options, rendered in order. At least one item is required. */
  readonly items: readonly PickerItem[]

  /**
   * Per-instance typography override for the trigger value and the option labels,
   * forwarded to the internal {@link Text} (ADR-0028). Token-backed axes only; the
   * HIG default is `variant="body"` with `color="inherit"`, so each label adopts
   * its host's colour (accent trigger, primary/secondary option, the wheel's
   * selected colour transition). Applies only to string/number labels — an
   * `<Icon>` / element label passes through unwrapped.
   */
  readonly labelProps?: LabelProps

  /**
   * Controlled selected value. Passing this switches Picker to controlled mode:
   * the rendered selection always reflects this value and the consumer owns it
   * via {@link PickerProps.onChange}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal selection (ignored once
   * {@link PickerProps.value} is supplied).
   *
   * @defaultValue `items[0].value`
   */
  readonly defaultValue?: string

  /**
   * Fires with the next selected item's `value` whenever the selection changes.
   * Always called, in both controlled and uncontrolled modes.
   */
  readonly onChange?: (next: string) => void

  /**
   * When `true`, the whole control is dimmed, removed from the tab order, and
   * all interaction is suppressed. Disabling the wheel also cancels any pending
   * scroll-settle request; re-enabling does not replay it. Since the roots vary by style (some are
   * `<div>`, some `<button>`), `data-disabled` provides the CSS hook and
   * `aria-disabled` is set on the appropriate ARIA root.
   */
  readonly disabled?: boolean

  /**
   * The visual variant of the picker — maps to SwiftUI `pickerStyle`.
   *
   * @defaultValue `"menu"`
   */
  readonly variant?: PickerVariant

  /**
   * Controlled open state of the menu popover panel (ADR-0015 presentation
   * triad, with {@link PickerProps.defaultOpen} / {@link PickerProps.onOpenChange}).
   * Passing it switches the open state to controlled mode: the panel follows
   * this prop and every open/close request only notifies. Ignored for
   * `segmented` and `wheel` styles.
   */
  readonly open?: boolean

  /**
   * Uncontrolled seed for the open state of the menu popover panel. Ignored
   * for `segmented` and `wheel` styles.
   *
   * Pass `defaultOpen={true}` in a Storybook story or test to pre-open the
   * listbox panel for visual grading without a user interaction.
   *
   * @defaultValue `false`
   */
  readonly defaultOpen?: boolean

  /**
   * Fires with the next open state on every open/close path of the menu
   * popover panel — trigger click, item selection, Escape, and outside
   * pointer-down. Ignored for `segmented` and `wheel` styles.
   */
  readonly onOpenChange?: (open: boolean) => void

  /**
   * Which trigger corner the `menu` panel anchors to — the corner picks the
   * open side (`top-*` below the trigger, `bottom-*` above) and the trigger
   * edge the panel aligns with (`*-left` / `*-right`), so the menu grows away
   * from that corner (see {@link PickerPlacement}). Ignored for `segmented`
   * and `wheel` styles.
   *
   * @defaultValue `"top-left"`
   */
  readonly placement?: PickerPlacement
}

interface PickerLabelProps extends PickerBaseProps {
  readonly "aria-label": string
}
interface PickerReferenceProps extends PickerBaseProps {
  readonly "aria-labelledby": string
}
export type PickerProps = PickerLabelProps | PickerReferenceProps

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

// The index navigation helpers (indexOf / stepIndex / edgeIndex) live in the
// leaf `shared/list-navigation` module so both the `menu` / `segmented` styles
// here and the shared `Wheel` drum can use them without an import cycle. A
// `PickerItem` is a structural superset of their `NavItem` shape.

/**
 * Palette gesture tuning — lifted verbatim from SegmentedControl so the
 * `segmented` style is the same control: it renders the SegmentedControl glass
 * surface, magnifier {@link Thumb}, and lens machinery (the `pickerStyle` SwiftUI
 * maps to a segmented presentation). {@link DRAG_DEADZONE} is the px below which a
 * pointer move counts as a tap, not a drag; {@link GLIDE_DEFLATE_MS} is the beat
 * after the last discrete move before the magnifier releases (re-armed per step
 * so a held arrow / rapid taps stay one continuous bloom).
 */
const DRAG_DEADZONE = 4
const GLIDE_DEFLATE_MS = 300

// ---------------------------------------------------------------------------
// Picker — the public component
// ---------------------------------------------------------------------------

/**
 * Picker — the multi-style value-selection control of `\@liquidify/react`.
 *
 * Renders one of four picker styles based on the `variant` prop, each mapping
 * to a SwiftUI `pickerStyle`. The glass material renders on the floating
 * popover panel (`menu`) or on the sliding indicator pill
 * (`segmented`) or the center selection band (`wheel`). Controlled or
 * uncontrolled per ADR-0015.
 *
 * @param props - See {@link PickerProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). Glass surface via `GlassPrimitive`.
 * - The `menu` dropdown is a liquid-lens Bloom popup (see the
 *   component-level remarks); `segmented`/`wheel` are always-inline.
 *
 * @example
 * ```tsx
 * <Picker aria-label="Period" items={periods} value={period} onChange={setPeriod} />
 * ```
 */
export const Picker = ({
  items,
  labelProps,
  value,
  defaultValue,
  onChange,
  disabled = false,
  variant = "menu",
  className,
  ref: forwardedRef,
  open,
  defaultOpen = false,
  onOpenChange,
  placement = "top-left",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: PickerProps): ReactElement => {
  requireAccessibleName(ariaLabel, ariaLabelledby, "Picker")
  // The value triad, owned by the shared controlled/uncontrolled machine (§6.1,
  // P1.1). Replaces Picker's former local isControlled/setInternalValue copy —
  // so a same-value select emits nothing (Object.is-equal request dropped) and a
  // controlled↔uncontrolled mode switch dev-warns, both for free. The uncontrolled
  // seed mirrors the old behaviour: defaultValue, else the first item, else "".
  const [resolved, handleSelect] = useControllableState<string>({
    value,
    defaultValue: defaultValue ?? items[0]?.value ?? "",
    onChange,
    componentName: "Picker",
    propName: "value",
  })

  // Item `value`s are the collection identity (§16.6): dev-warn on a duplicate so
  // the silent "first match wins" resolution below is a diagnosed choice, not a
  // hidden data-loss bug. Duplicate labels are permitted. Dev-only; production
  // resolves the first match with no warning.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return
    const seen = new Set<string>()
    for (const item of items) {
      if (seen.has(item.value)) {
        // Read `error` off `console` at call time (keeps test spies observable;
        // `no_debug_statements` guards direct console.* call sites, not this
        // intentional dev diagnostic — mirrors useControllableState).
        const { error: reportDuplicate } = console
        reportDuplicate(
          `Picker: duplicate item value ${JSON.stringify(item.value)} — item \`value\`s must be unique; ` +
            `the first match wins and later duplicates are unreachable.`,
        )
        break
      }
      seen.add(item.value)
    }
  }, [items])

  const [rootRef, setRef] = useForwardedRef<HTMLDivElement>(forwardedRef)

  if (variant === "segmented") {
    return (
      <PickerSegmentedImpl
        items={items}
        labelProps={labelProps}
        selectedValue={resolved}
        disabled={disabled}
        ariaLabel={ariaLabel}
        ariaLabelledby={ariaLabelledby}
        onSelect={handleSelect}
        setRef={setRef}
        rootRef={rootRef}
        className={className}
      />
    )
  }

  if (variant === "wheel") {
    // A single-column Wheel — the drum's own listbox carries the Picker's label,
    // so there is no group wrapper and the ARIA surface is unchanged (LQ-721).
    return (
      <Wheel
        columns={[{ items, selectedValue: resolved, onSelect: handleSelect, ariaLabel, ariaLabelledby }]}
        labelProps={labelProps}
        disabled={disabled}
        setRef={setRef}
        className={className}
      />
    )
  }

  if (variant === "radioGroup") {
    return (
      <PickerRadioGroupImpl
        items={items}
        labelProps={labelProps}
        selectedValue={resolved}
        disabled={disabled}
        ariaLabel={ariaLabel}
        ariaLabelledby={ariaLabelledby}
        onSelect={handleSelect}
        setRef={setRef}
        className={className}
      />
    )
  }

  return (
    <PickerMenuImpl
      items={items}
      labelProps={labelProps}
      selectedValue={resolved}
      disabled={disabled}
      ariaLabel={ariaLabel}
      ariaLabelledby={ariaLabelledby}
      onSelect={handleSelect}
      setRef={setRef}
      className={className}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      placement={placement}
    />
  )
}

// ---------------------------------------------------------------------------
// PickerMenuImpl — menu / navigationLink styles
// ---------------------------------------------------------------------------

/**
 * Map the Picker's corner placement onto Popup geometry — BOTH axes of the
 * corner survive (P0.B6: no half-discarded public prop). The vertical half
 * picks the side the panel opens towards: a `top-*` corner grows downward
 * (panel below the trigger → `"bottom"`), a `bottom-*` corner grows upward
 * (panel above → `"top"`). The horizontal half picks the cross-axis
 * alignment: `*-left` seats the panel's left edge on the trigger's left edge
 * (`"start"`), `*-right` the right edges (`"end"`). Collision handling
 * (flip / shift / viewport padding) then belongs to the shared geometry
 * layer inside Popup (§6.3).
 */
const popupGeometryFor = (placement: PickerPlacement): { side: "top" | "bottom"; align: "start" | "end" } => ({
  side: placement === "bottom-left" || placement === "bottom-right" ? "top" : "bottom",
  align: placement === "top-left" || placement === "bottom-left" ? "start" : "end",
})

interface MenuImplProps {
  readonly items: readonly PickerItem[]
  readonly labelProps?: LabelProps
  readonly selectedValue: string
  readonly disabled: boolean
  readonly ariaLabel?: string
  readonly ariaLabelledby?: string
  readonly onSelect: (value: string) => void
  readonly setRef: React.RefCallback<HTMLDivElement>
  readonly className?: string
  readonly open?: boolean
  readonly defaultOpen?: boolean
  readonly onOpenChange?: (open: boolean) => void
  readonly placement: PickerPlacement
}

function PickerMenuImpl({
  items,
  labelProps,
  selectedValue,
  disabled,
  ariaLabel,
  ariaLabelledby,
  onSelect,
  setRef,
  className,
  open,
  defaultOpen = false,
  onOpenChange,
  placement,
}: MenuImplProps): ReactElement {
  // The open-state presentation triad (ADR-0015), owned by the shared
  // controlled/uncontrolled machine (§6.1) and forwarded to Popup as
  // controlled so Picker's root data-state and Popup always agree.
  const [rawOpen, setRawOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "Picker",
    propName: "open",
  })

  // `disabled` HARD-SUPPRESSES open (charter §3): a `defaultOpen`/`open={true}`
  // cannot open the panel while disabled, and every open request is dropped so
  // `onOpenChange` never fires. The raw machine still tracks the controlled prop
  // (so the mode-switch warning stays accurate); the effective state is gated.
  const isOpen = disabled ? false : rawOpen
  const setOpen = useCallback(
    (next: boolean): void => {
      if (disabled) return
      setRawOpen(next)
    },
    [disabled, setRawOpen],
  )

  // The keyboard cursor among the options (APG listbox). -1 while closed; seeded
  // to the selection (or first enabled) on open, and DOM focus follows it (A8).
  const [activeIndex, setActiveIndex] = useState(-1)

  // The trigger button (focus restore after a selection) and the Popup panel
  // (roving-focus queries) — the panel node arrives through Popup.Content's
  // forwarded ref (P0.B6).
  const triggerRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Seed/reset the active option as the menu opens/closes (A8). On open, start at
  // the current selection, else the first enabled option; on close, clear it. A
  // live `items` change (an option removed / disabled while open) RE-RESOLVES a
  // now-invalid cursor — keeping a prior index that is out of range or points at
  // a freshly-disabled row would strand focus past the end.
  useEffect(() => {
    if (!isOpen) {
      setActiveIndex(-1)
      return
    }
    const seedIndex = resolveFocusIndex(items, selectedValue)
    setActiveIndex((prev) => (prev >= 0 && prev < items.length && items[prev]?.disabled !== true ? prev : seedIndex))
  }, [isOpen, items, selectedValue])

  // Move DOM focus onto the active option so ArrowUp/Down/Home/End and Enter/Space
  // work the moment the menu opens — no Tab required (APG listbox, A8).
  useEffect(() => {
    if (!isOpen || activeIndex < 0) return
    panelRef.current?.querySelector<HTMLElement>(`[data-menu-row-index="${activeIndex}"]`)?.focus()
  }, [isOpen, activeIndex])

  const handleSelect = (item: PickerItem): void => {
    if (item.disabled) return
    onSelect(item.value)
    setOpen(false)
    triggerRef.current?.focus()
  }

  // Arrow / Home / End move the active option (APG listbox); Enter/Space
  // activation lives inside MenuRow. Attached per-row (the focused option is
  // the event target), mirroring ContextMenu's roving-focus model.
  const onOptionKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex((i) => stepIndex(items, i, 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex((i) => stepIndex(items, i, -1))
    } else if (e.key === "Home") {
      e.preventDefault()
      setActiveIndex(edgeIndex(items, 1))
    } else if (e.key === "End") {
      e.preventDefault()
      setActiveIndex(edgeIndex(items, -1))
    }
  }

  // Missing-selection fallback (a controlled `value` absent from `items`): render
  // the empty/placeholder label — NEVER the raw `value` key (§16.6). Mirrors
  // segmented's "no checked radio" and wheel's "no selected option". Enabled
  // keyboard focus is resolved separately without changing that selection.
  const selectedLabel = items.find((it) => it.value === selectedValue)?.label ?? ""

  // Both halves of the public corner placement, mapped onto Popup geometry.
  const { side: popupSide, align: popupAlign } = popupGeometryFor(placement)

  return (
    <div
      ref={setRef}
      data-variant="menu"
      data-state={isOpen ? "open" : "idle"}
      data-disabled={disabled || undefined}
      aria-disabled={disabled || undefined}
      className={["lq-picker", className].filter(Boolean).join(" ")}
    >
      {/* The panel presentation is the shared Popup (spec acceptance criterion
          7: no per-component overlay): portal, geometry (collision flip /
          shift / viewport padding, §6.3), dismissal, focus restore, ARIA
          linkage, and the Theme re-stamp all live there. */}
      <Popup open={isOpen} onOpenChange={setOpen} placement={popupSide} align={popupAlign} hasPopup="listbox">
        {/* Trigger — a borderless Button: accent label + trailing up/down
            arrows. Popup.Trigger merges the popover wiring (aria-expanded /
            aria-controls, the open/close toggle, its trigger ref) onto it. */}
        <Popup.Trigger asChild disabled={disabled}>
          <PressableSurface
            as="button"
            ref={triggerRef}
            type="button"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            disabled={disabled}
            data-value={selectedValue}
            className="lq-picker-trigger"
            contentClassName="lq-picker-trigger-content"
            tabIndex={disabled ? -1 : 0}
            onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
              // APG listbox-button: ArrowDown on the collapsed trigger opens the
              // panel; the open effect then seeds the active option (selection,
              // else first-enabled). Enter/Space open via the native <button>
              // click. Hard-suppressed while disabled.
              if (disabled) return
              if (e.key === "ArrowDown") {
                e.preventDefault()
                setOpen(true)
              }
            }}
            trailingIcon={<Icon name="chevron-up-down" className="lq-picker-chevron" />}
          >
            <span className="lq-picker-trigger-label">
              <TextLabel variant="body" color="inherit" {...labelProps}>
                {selectedLabel}
              </TextLabel>
            </span>
          </PressableSurface>
        </Popup.Trigger>
        <Popup.Content
          ref={panelRef}
          role="listbox"
          perf="high"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
        >
          {items.map((item, i) => (
            // The listbox option IS a MenuRow (the shared row every menu renders):
            // ariaRole="option" + aria-selected, the checkmark reserved in the
            // leading slot (shown only on the selected row so all labels align),
            // and the label's per-instance typography (labelProps, ADR-0028).
            <MenuRow
              key={item.value}
              ariaRole="option"
              index={i}
              active={isOpen && i === activeIndex && !item.disabled}
              selected={item.value === selectedValue}
              disabled={item.disabled}
              leading={item.value === selectedValue ? <Icon name="checkmark" /> : undefined}
              labelProps={labelProps}
              label={item.label}
              onClick={() => handleSelect(item)}
              onKeyDown={onOptionKeyDown}
            />
          ))}
        </Popup.Content>
      </Popup>
    </div>
  )
}

// ---------------------------------------------------------------------------
// PickerSegmentedImpl — segmented style
// ---------------------------------------------------------------------------

interface SegmentedImplProps {
  readonly items: readonly PickerItem[]
  readonly labelProps?: LabelProps
  readonly selectedValue: string
  readonly disabled: boolean
  readonly ariaLabel?: string
  readonly ariaLabelledby?: string
  readonly onSelect: (value: string) => void
  readonly setRef: React.RefCallback<HTMLDivElement>
  readonly rootRef: React.RefObject<HTMLDivElement | null>
  readonly className?: string
}

function PickerSegmentedImpl({
  items,
  labelProps,
  selectedValue,
  disabled,
  ariaLabel,
  ariaLabelledby,
  onSelect,
  setRef,
  rootRef,
  className,
}: SegmentedImplProps): ReactElement {
  // The `segmented` style IS a SegmentedControl: it renders the SegmentedControl
  // glass surface, magnifier Thumb, native radios, and lens machinery verbatim
  // (`.lq-segmented-control*` classes + tokens), so its look and feel are
  // byte-identical — the only difference is the public surface (`<Picker
  // variant="segmented">`). Body lifted from SegmentedControl, with selection owned
  // by the Picker parent (`selectedValue` / `onSelect`) instead of local state.
  const selectedIndex = indexOf(items, selectedValue)
  const tabTarget = resolveFocusIndex(items, selectedValue)
  // A per-instance name scopes the native radio group so two segmented pickers never share
  // a selection.
  const groupName = useId()

  const pillRef = useRef<HTMLDivElement>(null)
  const seeded = useRef(false)
  const [dragging, setDragging] = useState(false)
  // A drag spans multiple events; refs (not state) so updates do not re-render
  // mid-gesture. `moved` distinguishes a tap from a drag; `x` carries the live
  // indicator-left px (the lens channel).
  const drag = useRef({ active: false, moved: false, startX: 0, x: 0 })
  // Keyboard glide is coalesced into one gesture: `bursting` guards a single
  // `grab` per arrow burst; `timer` debounces the `release`.
  const keyGlide = useRef<{ bursting: boolean; timer: number }>({ bursting: false, timer: 0 })
  // True between pointerdown and just-after pointerup so the trailing native radio
  // `change` (fired by the click) is ignored — the pointer handlers own selection.
  const pointerActive = useRef(false)

  const gesturePointer = useRef<number | null>(null)
  const cancelledPointers = useRef(new Set<number>())
  const requestedValue = useRef<string | undefined>(undefined)
  const latestIndex = useRef(selectedIndex)
  latestIndex.current = selectedIndex
  const settleTimer = useRef(0)

  // The magnifier — bound to the pill (the only moving element). Identical
  // controller + preset to SegmentedControl so the bloom / glide / stretch read
  // the same.
  const lens = useLiquidLens(pillRef, { shape: "pill", ...LENS_PRESETS.segmented })

  // The track IS the glass surface — the same `regular` glass recipe as
  // SegmentedControl. `material` / `perf` are fixed engine details (no public
  // prop); the moving indicator keeps its own clear/high glass via <Thumb>.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className })

  // One segment's width off the live track box so geometry follows the container
  // width without re-encoding px in JS. Unit fallback under jsdom (0×0).
  const segWidth = useCallback((): number => {
    const rect = rootRef.current?.getBoundingClientRect()
    /* v8 ignore next -- jsdom getBoundingClientRect mocked non-zero in tests; the 0-width fallback is the browser-only guard */
    if (rect === undefined || rect.width === 0 || items.length === 0) return 1
    return rect.width / items.length
  }, [items.length, rootRef])

  // Logical item order stays stable; only physical horizontal geometry mirrors.
  const physicalIndex = useCallback(
    (index: number): number => (isRtl(rootRef.current) ? items.length - 1 - index : index),
    [items.length, rootRef],
  )

  // The indicator-left px for a pointer x: clamp to [0, (N-1)*segW] so the pill
  // never leaves the rail; the lens reads this as `translateX(--lq-lens-x)`.
  const indicatorX = (clientX: number): number => {
    const rect = rootRef.current?.getBoundingClientRect()
    const w = segWidth()
    /* v8 ignore next -- rect resolves post-mount in browsers and is mocked non-zero under test */
    if (rect === undefined) return drag.current.x
    return Math.max(0, Math.min((items.length - 1) * w, clientX - rect.left - w / 2))
  }

  // Selection changes retain the existing glide. Layout/direction changes only
  // retarget the resting indicator; they never request a new application value.
  useEffect(() => {
    if (lens === null || selectedIndex < 0) return
    const place = (immediate: boolean): void => {
      if (pointerActive.current) return
      lens.moveTo(physicalIndex(selectedIndex) * segWidth(), { immediate })
    }
    place(!seeded.current)
    seeded.current = true
    const target = rootRef.current
    let previousWidth = target?.getBoundingClientRect().width
    let previousDirection = isRtl(target)
    const retargetLayout = (): void => {
      const width = target?.getBoundingClientRect().width
      const direction = isRtl(target)
      if (width === previousWidth && direction === previousDirection) return
      previousWidth = width
      previousDirection = direction
      place(true)
    }
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(retargetLayout)
    if (target !== null) resize?.observe(target)
    const direction = new MutationObserver(retargetLayout)
    direction.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["dir"] })
    return () => {
      resize?.disconnect()
      direction.disconnect()
    }
  }, [lens, selectedIndex, segWidth, physicalIndex, rootRef])

  // Resolve the segment index under a pointer x (clamped to a valid segment).
  const indexAtX = (clientX: number): number => {
    const rect = rootRef.current?.getBoundingClientRect()
    /* v8 ignore next -- rect is mocked non-zero under test and resolves post-mount in browsers */
    if (rect === undefined || rect.width === 0) return selectedIndex
    const i = Math.floor((clientX - rect.left) / (rect.width / items.length))
    return physicalIndex(Math.max(0, Math.min(items.length - 1, i)))
  }

  const settle = useCallback((): void => {
    const index = latestIndex.current
    if (index >= 0) lens?.moveTo(physicalIndex(index) * segWidth())
  }, [lens, physicalIndex, segWidth])
  const cancelPointer = useCallback((): void => {
    const id = gesturePointer.current
    if (id !== null) cancelledPointers.current.add(id)
    gesturePointer.current = null
    const target = rootRef.current
    if (id !== null && target?.hasPointerCapture?.(id)) target.releasePointerCapture(id)
    drag.current.active = false
    pointerActive.current = false
    setDragging(false)
    keyGlide.current.bursting = false
    window.clearTimeout(keyGlide.current.timer)
    lens?.release()
    settle()
  }, [lens, rootRef, settle])
  useEffect(() => {
    if (disabled) cancelPointer()
  }, [disabled, cancelPointer])
  useEffect(() => () => window.clearTimeout(settleTimer.current), [])

  // Select an index: fire onSelect ONLY when the selection actually changes, then
  // glide / track the pill there. `follow` uses the stiff tracking spring (drag);
  // `px` overrides the target with a live pointer x during a drag.
  const select = (index: number, opts?: { follow?: boolean; px?: number }): void => {
    const next = items[index]
    if (disabled || next === undefined || next.disabled) return
    if (next.value !== selectedValue && (!pointerActive.current || requestedValue.current !== next.value))
      onSelect(next.value)
    if (pointerActive.current) requestedValue.current = next.value
    lens?.moveTo(opts?.px ?? physicalIndex(index) * segWidth(), opts?.follow ? { follow: true } : undefined)
  }

  // Deflate the magnifier a beat after the LAST move so the bloom brackets the
  // whole soft glide. Re-armed on every step, so a keyboard burst / rapid taps
  // stay one continuous bloom and only deflate once the final glide has landed.
  const scheduleDeflate = (): void => {
    window.clearTimeout(keyGlide.current.timer)
    keyGlide.current.timer = window.setTimeout(() => {
      keyGlide.current.bursting = false
      lens?.release()
      settle()
    }, GLIDE_DEFLATE_MS)
  }

  // Keyboard / AT select — bloom on the first step of a burst, glide each step
  // with the soft travel spring, and deflate a beat after the burst goes idle.
  const selectFromKey = (index: number): void => {
    if (!keyGlide.current.bursting) {
      keyGlide.current.bursting = true
      lens?.grab()
    }
    select(index)
    scheduleDeflate()
  }

  // Cancel a pending glide deflate on unmount so the timer never fires
  // `release()` on a torn-down lens.
  useEffect(() => () => window.clearTimeout(keyGlide.current.timer), [])

  return (
    <div
      {...glassAttrs}
      ref={setRef}
      role="radiogroup"
      data-variant="segmented"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      data-state={dragging ? "dragging" : "idle"}
      data-disabled={disabled || undefined}
      data-size="regular"
      data-count={items.length}
      data-distribution="fill"
      className={["lq-segmented-control", glassClassName].filter(Boolean).join(" ")}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return
        const inputs = e.currentTarget.querySelectorAll<HTMLInputElement>(".lq-segmented-control-input")
        const focusedIndex = e.target instanceof HTMLInputElement ? Array.from(inputs).indexOf(e.target) : -1
        const from = focusedIndex >= 0 ? focusedIndex : tabTarget
        let next: number | null = null
        switch (e.key) {
          case "ArrowRight":
            next = stepIndex(items, from, isRtl(rootRef.current) ? -1 : 1)
            break
          case "ArrowDown":
            next = stepIndex(items, from, 1)
            break
          case "ArrowLeft":
            next = stepIndex(items, from, isRtl(rootRef.current) ? 1 : -1)
            break
          case "ArrowUp":
            next = stepIndex(items, from, -1)
            break
          case "Home":
            next = edgeIndex(items, 1)
            break
          case "End":
            next = edgeIndex(items, -1)
            break
          default:
            return
        }
        e.preventDefault()
        if (next < 0 || next === from) return // clamp: no move at the ends / past disabled
        selectFromKey(next)
        // Roving focus follows the selection (APG radiogroup): focus the newly
        // selected segment's input so the next arrow key continues from it.
        inputs[next]?.focus()
      }}
      onPointerDown={(e: ReactPointerEvent<HTMLDivElement>) => {
        if (disabled || e.button !== 0 || gesturePointer.current !== null) return
        cancelledPointers.current.delete(e.pointerId)
        const idx = indexAtX(e.clientX)
        if (items[idx]?.disabled) return // pressing a disabled segment: ignore
        gesturePointer.current = e.pointerId
        requestedValue.current = undefined
        window.clearTimeout(keyGlide.current.timer) // cancel any pending deflate
        keyGlide.current.bursting = true
        e.currentTarget.setPointerCapture(e.pointerId)
        pointerActive.current = true
        drag.current = { active: true, moved: false, startX: e.clientX, x: physicalIndex(idx) * segWidth() }
        lens?.grab() // bloom on press
        select(idx) // soft-glide to the pressed segment
      }}
      onPointerMove={(e: ReactPointerEvent<HTMLDivElement>) => {
        const d = drag.current
        if (disabled || gesturePointer.current !== e.pointerId || !d.active) return
        if (!d.moved && Math.abs(e.clientX - d.startX) < DRAG_DEADZONE) return
        d.moved = true
        setDragging(true)
        d.x = indicatorX(e.clientX)
        select(physicalIndex(Math.round(d.x / segWidth())), { follow: true, px: d.x }) // pill tracks the finger 1:1
      }}
      onPointerUp={(e) => {
        if (gesturePointer.current === null || gesturePointer.current !== e.pointerId) return
        gesturePointer.current = null
        const d = drag.current
        if (!d.active) return
        d.active = false
        setDragging(false)
        if (d.moved) {
          select(physicalIndex(Math.round(d.x / segWidth()))) // soft snap to the segment centre
          keyGlide.current.bursting = false
          lens?.release() // finger lifted → deflate now
        } else {
          select(indexAtX(d.startX)) // tap: settle on the pressed segment
          scheduleDeflate() // bloom brackets the glide, then a gentle settle
        }
        // Let the trailing native `change` (the click) see pointerActive=true so it
        // is ignored, then clear the flag on the next macrotask.
        window.clearTimeout(settleTimer.current)
        settleTimer.current = window.setTimeout(() => {
          pointerActive.current = false
          settle()
        }, 0)
      }}
      onPointerCancel={(e) => {
        if (gesturePointer.current === e.pointerId) cancelPointer()
      }}
      onLostPointerCapture={(e) => {
        if (gesturePointer.current === e.pointerId) cancelPointer()
      }}
      onAuxClickCapture={(e) => {
        if (e.button !== 0) e.preventDefault()
      }}
      onClickCapture={(e) => {
        const id = (e.nativeEvent as globalThis.PointerEvent).pointerId
        if (e.button !== 0 || (e.detail > 0 && cancelledPointers.current.has(id))) {
          e.preventDefault()
          e.stopPropagation()
        }
      }}
    >
      <Track className="lq-segmented-control-indicator-track">
        <Thumb ref={pillRef} className="lq-segmented-control-indicator" coatClassName="lq-toggle-coat" />
      </Track>
      {items.map((item, i) => (
        // Each segment is a real <input type="radio"> (native semantics + keyboard)
        // visually hidden behind its <label>; the label carries the glass styling
        // and the focus ring. Roving tabindex: only the selected, enabled input is
        // tab-stoppable.
        <label key={item.value} className="lq-segmented-control-label" data-selected={i === selectedIndex || undefined}>
          <input
            type="radio"
            // WebKit skips an entire native-name group when its checked radio
            // is disabled, even if an enabled peer has tabIndex=0. Disabled
            // radios cannot activate/submit; keep their ARIA selection in the
            // radiogroup while excluding them from native Tab resolution.
            name={item.disabled ? undefined : groupName}
            value={item.value}
            checked={i === selectedIndex}
            disabled={disabled || item.disabled}
            aria-checked={i === selectedIndex}
            aria-disabled={item.disabled || undefined}
            tabIndex={disabled || item.disabled || i !== tabTarget ? -1 : 0}
            className="lq-segmented-control-input"
            onChange={() => {
              // Pointer gestures are handled by the pointer handlers (which set
              // pointerActive); this fires only for non-pointer selection
              // (keyboard space / assistive tech), which blooms via the key path.
              if (disabled || pointerActive.current) return
              selectFromKey(i)
            }}
          />
          {item.icon}
          <TextLabel variant="body" color="inherit" {...labelProps}>
            {item.label}
          </TextLabel>
        </label>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// PickerRadioGroupImpl — radioGroup style
// ---------------------------------------------------------------------------

interface RadioGroupImplProps {
  readonly items: readonly PickerItem[]
  readonly labelProps?: LabelProps
  readonly selectedValue: string
  readonly disabled: boolean
  readonly ariaLabel?: string
  readonly ariaLabelledby?: string
  readonly onSelect: (value: string) => void
  readonly setRef: React.RefCallback<HTMLDivElement>
  readonly className?: string
}

/**
 * The `radioGroup` style — the SwiftUI `.pickerStyle(.radioGroup)` analogue,
 * rendered web-side with the **iOS checkmark-row idiom** (resolved
 * iOS-faithful-first per ADR-0014/0027: the sim's trailing-checkmark list wins
 * over the macOS leading radio-dot). A `role="radiogroup"` root of native
 * `<input type="radio">` rows laid out **vertically**, each with a `Text` label
 * followed by a trailing flat token-filled checkmark (only on the selected row)
 * and a hairline divider.
 *
 * This is the **one Picker variant with no glass surface and no moving
 * element** (spec acceptance criterion 8): no `GlassPrimitive`, no
 * `useLiquidLens`, no popover, no drum — `data-state` is always `"idle"`.
 * Selection is an instant per-row indicator toggle. Keyboard follows the APG
 * *Radio Group* pattern: arrows move focus AND selection, `Space` selects the
 * focused row, `Home`/`End` jump to the first/last enabled row, disabled rows
 * are skipped, and there is no wrap (clamp at the ends). Roving tabindex places
 * the single tab stop on the checked row (or the first enabled row when none is
 * checked).
 */
function PickerRadioGroupImpl({
  items,
  labelProps,
  selectedValue,
  disabled,
  ariaLabel,
  ariaLabelledby,
  onSelect,
  setRef,
  className,
}: RadioGroupImplProps): ReactElement {
  const selectedIndex = indexOf(items, selectedValue)
  // A per-instance name scopes the native radio group so two radioGroup pickers
  // never share a selection.
  const groupName = useId()
  // Focus and selection are separate: a disabled/missing checked row must not
  // remove every enabled radio from the Tab order or change the consumer value.
  const tabTarget = resolveFocusIndex(items, selectedValue)

  // Commit a selection by index — fire onSelect ONLY when the value actually
  // changes (a re-select of the checked row emits nothing) and never for a
  // disabled / out-of-range row.
  const select = (index: number): void => {
    const next = items[index]
    if (next === undefined || next.disabled) return
    if (next.value !== selectedValue) onSelect(next.value)
  }

  return (
    <div
      ref={setRef}
      role="radiogroup"
      data-variant="radioGroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      // No moving element: the radioGroup never leaves the idle state (spec
      // §States / acceptance #8) — selection is an instant indicator toggle.
      data-state="idle"
      data-disabled={disabled || undefined}
      className={["lq-picker", "lq-picker-radio-group", className].filter(Boolean).join(" ")}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return
        const inputs = e.currentTarget.querySelectorAll<HTMLInputElement>(".lq-picker-radio-input")
        const focusedIndex = e.target instanceof HTMLInputElement ? Array.from(inputs).indexOf(e.target) : -1
        const from = focusedIndex >= 0 ? focusedIndex : tabTarget
        let next: number | null = null
        switch (e.key) {
          case "ArrowDown":
          case "ArrowRight":
            next = stepIndex(items, from, 1)
            break
          case "ArrowUp":
          case "ArrowLeft":
            next = stepIndex(items, from, -1)
            break
          case "Home":
            next = edgeIndex(items, 1)
            break
          case "End":
            next = edgeIndex(items, -1)
            break
          default:
            // Space selection is owned by the native radio `change` (below); any
            // other key is not ours — let it pass without preventing default.
            return
        }
        e.preventDefault()
        if (next < 0 || next === from) return // clamp: no move / no change at the ends
        select(next)
        // Roving focus follows the selection (APG radiogroup): focus the newly
        // selected row's input so the next arrow continues from it.
        inputs[next]?.focus()
      }}
    >
      {items.map((item, i) => (
        // Each row is a native <input type="radio"> (native semantics + keyboard)
        // visually hidden behind its <label>; the label carries the row styling,
        // the hairline divider, and the focus ring. Roving tabindex: only the
        // checked (or first-enabled) input is tab-stoppable.
        <label
          key={item.value}
          className="lq-picker-radio-row"
          data-selected={i === selectedIndex || undefined}
          data-disabled={item.disabled || undefined}
        >
          <input
            type="radio"
            // A checked disabled radio must not suppress native Tab entry to
            // enabled peers in WebKit; ARIA grouping/selection stays intact.
            name={item.disabled ? undefined : groupName}
            value={item.value}
            checked={i === selectedIndex}
            disabled={disabled || item.disabled}
            aria-checked={i === selectedIndex}
            aria-disabled={item.disabled || undefined}
            tabIndex={disabled || item.disabled || i !== tabTarget ? -1 : 0}
            className="lq-picker-radio-input"
            // Fires for click / Space / assistive-tech selection (a native radio
            // `change` is never emitted for an already-checked row, so a re-select
            // is a no-op automatically). Guard whole-control `disabled`: a
            // synthetic click can still reach a disabled input, so drop it here.
            onChange={() => {
              if (disabled) return
              select(i)
            }}
          />
          <TextLabel variant="body" color="inherit" {...labelProps}>
            {item.label}
          </TextLabel>
          {/* Trailing selection indicator — the iOS checkmark-row cue, a flat
              token-filled glyph shown ONLY on the checked row (a shape cue, not
              colour alone; ADR-0019). Decorative: Icon's default aria-hidden. */}
          {i === selectedIndex ? <Icon name="checkmark" className="lq-picker-radio-check" /> : null}
        </label>
      ))}
    </div>
  )
}
