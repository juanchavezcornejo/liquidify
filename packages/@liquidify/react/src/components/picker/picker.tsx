"use client"

/**
 * Picker — the multi-style value-selection control of the `\@liquidify/react`
 * package.
 *
 * The web analogue of SwiftUI `Picker(…)` with its five `pickerStyle`
 * variants: `menu`, `inline`, `wheel`, `navigationLink`, and `segmented`.
 * Renders Apple's Liquid Glass material via the CSS/SVG glass engine
 * (ADR-0009). The glass material appears on the floating popover panel
 * (`menu`/`navigationLink` styles) and on the sliding selection pill
 * (`inline`/`segmented` styles) and the center selection band (`wheel` style).
 * Container bodies and rows are not glass.
 *
 * @remarks
 * Spec: LQ-716. Geometry, colour, and motion are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003). The `menu`/`navigationLink` trigger is a
 * borderless Button (accent label + trailing up/down arrows icon); clicking it
 * blooms a glass listbox open via the shared liquid-lens "Bloom" animation
 * (`useLiquidLens`, the same controller the flagship "Dropdown" drives). The
 * panel is portalled to `<body>` so no ancestor `overflow` can clip it, and it
 * inherits the enclosing `<Material>` / `<Backdrop>` (React context crosses the
 * portal) and re-stamps the `<Theme>` scope; it stays mounted so both the open
 * and the close animate.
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
import { GlassPrimitive, LENS_PRESETS, useGlass, useLiquidLens, useThemeContext } from "@liquidify/glass"
import {
  type AriaAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { Thumb } from "../../shared/thumb"
import { Track } from "../../shared/track"
import "../../styles.css"

export type { ControlProps } from "../../liquid-component-props"

/** The visual variants of the Picker — maps to SwiftUI `pickerStyle`. */
export type PickerVariant = "menu" | "inline" | "wheel" | "navigationLink" | "segmented"

/**
 * The corner the `menu`/`navigationLink` bloom panel anchors to.
 *
 * The panel overlaps the trigger: its matching corner seats on the trigger's
 * same corner and the bloom grows away from it — `"top-left"` grows down-right,
 * `"top-right"` down-left, `"bottom-left"` up-right, `"bottom-right"` up-left.
 * Ignored by the `inline`, `segmented`, and `wheel` styles (no popover).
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
 * be supplied via `aria-label` / `aria-labelledby`. `asChild` is inherited from
 * the base but unused (out of scope per spec — the control is fixed internal
 * elements, ADR-0016).
 */
export interface PickerProps extends ControlProps, Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /** The selectable options, rendered in order. At least one item is required. */
  readonly items: readonly PickerItem[]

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
   * all interaction is suppressed. Since the roots vary by style (some are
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
   * Optional visible caption node — the leading accent label of the
   * `navigationLink` variant (a supplement to `aria-label`, not a replacement).
   * Ignored by the other variants.
   */
  readonly children?: ReactNode

  /**
   * Uncontrolled seed for the open state of the menu/navigationLink popover
   * panel. Ignored for `inline`, `segmented`, and `wheel` styles.
   *
   * Pass `defaultOpen={true}` in a Storybook story or test to pre-open the
   * listbox panel for visual grading without a user interaction.
   *
   * @defaultValue `false`
   */
  readonly defaultOpen?: boolean

  /**
   * Which corner the `menu`/`navigationLink` bloom panel anchors to — its
   * matching corner seats on the trigger's same corner and the panel grows
   * away from it. Ignored for `inline`, `segmented`, and `wheel` styles.
   *
   * @defaultValue `"top-left"`
   */
  readonly placement?: PickerPlacement
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/** Resolve the selected index for a value. Returns 0 when not found. */
const indexOf = (items: readonly PickerItem[], value: string): number => {
  const i = items.findIndex((it) => it.value === value)
  return i < 0 ? 0 : i
}

/**
 * Step from `from` toward `dir` (±1), skipping disabled items, clamping at
 * the ends. Returns the next selectable index, or `from` when none lies ahead.
 */
const stepIndex = (items: readonly PickerItem[], from: number, dir: 1 | -1): number => {
  let i = from + dir
  while (i >= 0 && i < items.length) {
    if (!items[i]?.disabled) return i
    i += dir
  }
  return from
}

/** First / last selectable index in a direction (for Home / End). */
const edgeIndex = (items: readonly PickerItem[], dir: 1 | -1): number => {
  const start = dir === 1 ? 0 : items.length - 1
  for (let i = start; i >= 0 && i < items.length; i += dir) {
    if (!items[i]?.disabled) return i
  }
  return 0
}

/** Delay (ms) between the press inflate and the glide — grow→slide feel. */
const SELECT_GLIDE_DELAY_MS = 90
/** How long the magnifier stays bloomed after glide starts. */
const SELECT_GLIDE_HOLD_MS = 360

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

/**
 * Lens peak scale for the `menu` dropdown's Bloom (Motion → "Bloom" default).
 * Drives the `--lq-lens-progress` spring the panel CSS reads to grow-from-point.
 */
const BLOOM_PEAK_SCALE = 70

// ---------------------------------------------------------------------------
// Picker — the public component
// ---------------------------------------------------------------------------

/**
 * Picker — the multi-style value-selection control of `\@liquidify/react`.
 *
 * Renders one of five picker styles based on the `variant` prop, each mapping
 * to a SwiftUI `pickerStyle`. The glass material renders on the floating
 * popover panel (`menu`/`navigationLink`) or on the sliding indicator pill
 * (`inline`/`segmented`) or the center selection band (`wheel`). Controlled or
 * uncontrolled per ADR-0015.
 *
 * @param props - See {@link PickerProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). Glass surface via `GlassPrimitive`.
 * - The `menu`/`navigationLink` dropdown is a liquid-lens Bloom popup (see the
 *   component-level remarks); `inline`/`segmented`/`wheel` are always-inline.
 *
 * @example
 * ```tsx
 * <Picker aria-label="Period" items={periods} value={period} onChange={setPeriod} />
 * ```
 */
export const Picker = ({
  items,
  value,
  defaultValue,
  onChange,
  disabled = false,
  variant = "menu",
  className,
  ref: forwardedRef,
  children,
  defaultOpen = false,
  placement = "top-left",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: PickerProps): ReactElement => {
  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState(() => defaultValue ?? items[0]?.value ?? "")
  const resolved = isControlled ? value : internalValue

  const rootRef = useRef<HTMLDivElement>(null)

  const setRef = (node: HTMLDivElement | null): void => {
    ;(rootRef as { current: HTMLDivElement | null }).current = node
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef != null) {
      ;(forwardedRef as { current: HTMLElement | null }).current = node
    }
  }

  const handleSelect = useCallback(
    (next: string): void => {
      if (!isControlled) setInternalValue(next)
      onChange?.(next)
    },
    [isControlled, onChange],
  )

  if (variant === "inline") {
    return (
      <PickerInlineImpl
        items={items}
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

  if (variant === "segmented") {
    return (
      <PickerSegmentedImpl
        items={items}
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
    return (
      <PickerWheelImpl
        items={items}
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

  // "menu" and "navigationLink" share the same popover-based picker
  return (
    <PickerMenuImpl
      items={items}
      selectedValue={resolved}
      disabled={disabled}
      pickerStyle={variant === "navigationLink" ? "navigationLink" : "menu"}
      label={children}
      ariaLabel={ariaLabel}
      ariaLabelledby={ariaLabelledby}
      onSelect={handleSelect}
      setRef={setRef}
      className={className}
      defaultOpen={defaultOpen}
      placement={placement}
    />
  )
}

// ---------------------------------------------------------------------------
// PickerMenuImpl — menu / navigationLink styles
// ---------------------------------------------------------------------------

/**
 * The viewport anchor point for a placement — the trigger corner the bloom
 * panel's matching corner seats on. The CSS (`data-placement`) handles the
 * transform-origin + translate that grow the panel away from that corner.
 */
const anchorForPlacement = (r: DOMRect, placement: PickerPlacement): { x: number; y: number } => ({
  x: placement === "top-right" || placement === "bottom-right" ? r.right : r.left,
  y: placement === "bottom-left" || placement === "bottom-right" ? r.bottom : r.top,
})

interface MenuImplProps {
  readonly items: readonly PickerItem[]
  readonly selectedValue: string
  readonly disabled: boolean
  readonly pickerStyle: "menu" | "navigationLink"
  readonly label?: ReactNode
  readonly ariaLabel?: string
  readonly ariaLabelledby?: string
  readonly onSelect: (value: string) => void
  readonly setRef: (node: HTMLDivElement | null) => void
  readonly className?: string
  readonly defaultOpen?: boolean
  readonly placement: PickerPlacement
}

function PickerMenuImpl({
  items,
  selectedValue,
  disabled,
  pickerStyle,
  label,
  ariaLabel,
  ariaLabelledby,
  onSelect,
  setRef,
  className,
  defaultOpen = false,
  placement,
}: MenuImplProps): ReactElement {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  // The bloom origin: the trigger's centre in viewport coords. The panel is
  // portalled to <body> (Popover behaviour) so no ancestor `overflow` can clip
  // it; it is positioned `fixed` at this point and grows up out of it.
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null)
  const listboxId = useId()

  const rootElRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Bloom popup: the liquid lens drives `--lq-lens-progress` 0→1 (open) and
  // 1→0 (close) on the panel; the panel's transform/opacity/radius/blur read
  // it from CSS. Mirrors the flagship "Dropdown" (peakScale 70, shape "rect").
  const lens = useLiquidLens(panelRef, { shape: "rect", peakScale: BLOOM_PEAK_SCALE })

  // The panel is portalled to <body>, leaving the <Theme> DOM subtree. Material
  // / Backdrop / contrast survive (React context crosses the portal), but the
  // <Theme> scope is DOM-inherited — `color-scheme` (which resolves every
  // `light-dark()` token) and the `:where([data-lq-theme])` default label
  // colour + font. Re-stamp that scope on the portalled panel so the dropdown
  // matches its enclosing <Theme> instead of the document default.
  const theme = useThemeContext()
  const themeScheme = theme === null ? undefined : theme.type === "system" ? "light dark" : theme.type

  // Stamp the portalled panel via the DOM API rather than a JSX `style` prop:
  //  - the bloom anchor is a RUNTIME viewport coordinate (measured trigger
  //    corner) with no token form — CSS reads `--lq-picker-anchor-x/y` for the
  //    `fixed` position (the `var(…, 50%)` fallback covers the pre-measure paint);
  //  - color-scheme re-applies the enclosing <Theme>'s scheme so light-dark()
  //    tokens resolve correctly outside the <Theme> DOM subtree. It is set
  //    inline-on-the-element (not below-root CSS) exactly as <Theme> does —
  //    ADR-0011/0020 — and via the DOM API, not JSX style — ADR-0003.
  useLayoutEffect(() => {
    const el = panelRef.current
    if (el === null) return
    if (anchor !== null) {
      el.style.setProperty("--lq-picker-anchor-x", `${anchor.x}px`)
      el.style.setProperty("--lq-picker-anchor-y", `${anchor.y}px`)
    }
    if (themeScheme !== undefined) el.style.setProperty("color-scheme", themeScheme)
    else el.style.removeProperty("color-scheme")
  }, [anchor, themeScheme])

  // Merge the local root ref with the forwarded ref so the dismiss handlers
  // can hit-test outside clicks against the rendered root.
  const setRootRef = (node: HTMLDivElement | null): void => {
    ;(rootElRef as { current: HTMLDivElement | null }).current = node
    setRef(node)
  }

  // Re-measure the trigger corner named by `placement` — the portalled panel's
  // `fixed` anchor. The panel's matching corner seats on this point (CSS
  // transform-origin + translate per `data-placement`) so it opens flush over
  // the trigger and blooms away from that corner.
  const measure = useCallback((): void => {
    const r = triggerRef.current?.getBoundingClientRect()
    if (r !== undefined) setAnchor(anchorForPlacement(r, placement))
  }, [placement])

  const open = useCallback((): void => {
    measure()
    setIsOpen(true)
    lens?.grab()
  }, [lens, measure])

  const close = useCallback((): void => {
    setIsOpen(false)
    lens?.release()
  }, [lens])

  // defaultOpen: anchor + bloom in once the lens controller is ready.
  const seededOpen = useRef(false)
  useEffect(() => {
    if (defaultOpen && !seededOpen.current && lens !== null) {
      seededOpen.current = true
      measure()
      lens.grab()
    }
  }, [defaultOpen, lens, measure])

  // Dismiss while open: Escape or an outside pointer-down. Reposition on scroll
  // / resize so the portalled panel tracks the trigger. Focus returns to the
  // trigger on Escape (APG listbox restore contract); an outside click leaves
  // focus where the user put it.
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: globalThis.KeyboardEvent): void => {
      if (e.key === "Escape") {
        e.preventDefault()
        close()
        triggerRef.current?.focus()
      }
    }
    const onPointerDown = (e: PointerEvent): void => {
      const t = e.target as Node
      if (rootElRef.current?.contains(t) || panelRef.current?.contains(t)) return
      close()
    }
    const onReflow = (): void => measure()
    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("pointerdown", onPointerDown)
    window.addEventListener("scroll", onReflow, true)
    window.addEventListener("resize", onReflow)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("scroll", onReflow, true)
      window.removeEventListener("resize", onReflow)
    }
  }, [isOpen, close, measure])

  const handleSelect = (item: PickerItem): void => {
    if (item.disabled) return
    onSelect(item.value)
    close()
    triggerRef.current?.focus()
  }

  const selectedLabel = items.find((it) => it.value === selectedValue)?.label ?? selectedValue
  const isNavLink = pickerStyle === "navigationLink"

  // The portalled bloom panel — stays mounted so both open and close animate;
  // its own `data-state` gates visibility / pointer-events (CSS). Positioned
  // `fixed` at the trigger centre (`--lq-picker-anchor-*`).
  const panel = (
    <GlassPrimitive
      ref={panelRef}
      id={listboxId}
      role="listbox"
      data-state={isOpen ? "open" : "idle"}
      data-placement={placement}
      data-lq-theme={theme?.type}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-hidden={!isOpen}
      perf="high"
      className="lq-picker-listbox"
    >
      <div className="lq-picker-listbox-inner">
        {items.map((item) => (
          <div
            key={item.value}
            role="option"
            aria-selected={item.value === selectedValue}
            aria-disabled={item.disabled || undefined}
            className={["lq-picker-option", item.disabled ? "lq-picker-option--disabled" : ""]
              .filter(Boolean)
              .join(" ")}
            tabIndex={!isOpen || item.disabled ? -1 : 0}
            onClick={() => handleSelect(item)}
            onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                handleSelect(item)
              }
            }}
          >
            {/* Always render the checkmark slot (fixed width) so unselected
                rows reserve the same leading space and all labels align; the
                <Icon> shows only on the selected row. */}
            <span className="lq-picker-checkmark" aria-hidden="true">
              {item.value === selectedValue && <Icon name="checkmark" />}
            </span>
            {item.label}
          </div>
        ))}
      </div>
    </GlassPrimitive>
  )

  return (
    <div
      ref={setRootRef}
      data-testid="picker-root"
      data-variant={isNavLink ? "navigationLink" : "menu"}
      data-state={isOpen ? "open" : "idle"}
      data-disabled={disabled || undefined}
      aria-disabled={disabled || undefined}
      className={["lq-picker", className].filter(Boolean).join(" ")}
    >
      {/* navigationLink style: leading accent label + trailing value+chevron */}
      {isNavLink && (
        <span className="lq-picker-navlink-label" aria-hidden="true">
          {label}
        </span>
      )}
      {/* Trigger — a borderless Button: accent label + trailing up/down arrows. */}
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        disabled={disabled}
        data-value={selectedValue}
        className={["lq-picker-trigger", isNavLink ? "lq-picker-trigger--navlink" : ""].filter(Boolean).join(" ")}
        tabIndex={disabled ? -1 : 0}
        onClick={() => {
          if (disabled) return
          if (isOpen) close()
          else open()
        }}
      >
        <span className="lq-picker-trigger-label">{selectedLabel}</span>
        {/* navigationLink resting state: no trailing chevron (matches sim ref) */}
        {!isNavLink && <Icon name="chevron-up-down" className="lq-picker-chevron" />}
      </button>
      {typeof document !== "undefined" ? createPortal(panel, document.body) : panel}
    </div>
  )
}

// ---------------------------------------------------------------------------
// PickerInlineImpl — inline style
// ---------------------------------------------------------------------------

interface InlineImplProps {
  readonly items: readonly PickerItem[]
  readonly selectedValue: string
  readonly disabled: boolean
  readonly ariaLabel?: string
  readonly ariaLabelledby?: string
  readonly onSelect: (value: string) => void
  readonly setRef: (node: HTMLDivElement | null) => void
  readonly rootRef: React.RefObject<HTMLDivElement | null>
  readonly className?: string
}

function PickerInlineImpl({
  items,
  selectedValue,
  disabled,
  ariaLabel,
  ariaLabelledby,
  onSelect,
  setRef,
  rootRef,
  className,
}: InlineImplProps): ReactElement {
  const pillRef = useRef<HTMLDivElement>(null)
  const selectedIndex = indexOf(items, selectedValue)
  const seeded = useRef(false)
  const glideTimers = useRef<{ start: number; end: number }>({ start: 0, end: 0 })

  const lens = useLiquidLens(pillRef, { shape: "pill", ...LENS_PRESETS.segmented })

  const rowHeight = useCallback((): number => {
    const rect = rootRef.current?.getBoundingClientRect()
    /* v8 ignore next -- jsdom getBoundingClientRect mocked in tests; real browsers measure non-zero */
    if (rect === undefined || rect.height === 0 || items.length === 0) return 1
    return rect.height / items.length
  }, [items.length, rootRef])

  useEffect(() => {
    if (lens === null || seeded.current) return
    seeded.current = true
    lens.moveTo(selectedIndex * rowHeight(), { immediate: true })
  }, [lens, selectedIndex, rowHeight])

  useEffect(() => {
    const timers = glideTimers.current
    return () => {
      window.clearTimeout(timers.start)
      window.clearTimeout(timers.end)
    }
  }, [])

  const commit = useCallback(
    (index: number): void => {
      const next = items[index]
      if (next === undefined || next.disabled) return
      onSelect(next.value)
      window.clearTimeout(glideTimers.current.start)
      window.clearTimeout(glideTimers.current.end)
      lens?.grab()
      glideTimers.current.start = window.setTimeout(() => {
        lens?.moveTo(index * rowHeight())
      }, SELECT_GLIDE_DELAY_MS)
      glideTimers.current.end = window.setTimeout(() => {
        lens?.release()
      }, SELECT_GLIDE_DELAY_MS + SELECT_GLIDE_HOLD_MS)
    },
    [items, onSelect, lens, rowHeight],
  )

  return (
    <div
      ref={setRef}
      role="listbox"
      data-testid="picker-root"
      data-variant="inline"
      data-state="idle"
      data-disabled={disabled || undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      className={["lq-picker", "lq-picker--inline", className].filter(Boolean).join(" ")}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return
        let next: number | null = null
        switch (e.key) {
          case "ArrowDown":
            next = stepIndex(items, selectedIndex, 1)
            break
          case "ArrowUp":
            next = stepIndex(items, selectedIndex, -1)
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
        if (next === selectedIndex) return
        commit(next)
      }}
    >
      <GlassPrimitive
        ref={pillRef}
        as="span"
        material="frosted"
        perf="high"
        shape="pill"
        className="lq-picker-indicator"
        aria-hidden="true"
      >
        <span aria-hidden="true" className="lq-picker-coat" />
      </GlassPrimitive>
      {items.map((item, i) => (
        <div
          key={item.value}
          role="option"
          aria-selected={i === selectedIndex}
          aria-disabled={item.disabled || undefined}
          tabIndex={disabled || item.disabled ? -1 : i === selectedIndex ? 0 : -1}
          className={["lq-picker-inline-option", i === selectedIndex ? "lq-picker-inline-option--selected" : ""]
            .filter(Boolean)
            .join(" ")}
          onClick={() => {
            if (disabled || item.disabled) return
            commit(i)
          }}
          onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              if (!disabled && !item.disabled) commit(i)
            }
          }}
        >
          {item.label}
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// PickerSegmentedImpl — segmented style
// ---------------------------------------------------------------------------

interface SegmentedImplProps {
  readonly items: readonly PickerItem[]
  readonly selectedValue: string
  readonly disabled: boolean
  readonly ariaLabel?: string
  readonly ariaLabelledby?: string
  readonly onSelect: (value: string) => void
  readonly setRef: (node: HTMLDivElement | null) => void
  readonly rootRef: React.RefObject<HTMLDivElement | null>
  readonly className?: string
}

function PickerSegmentedImpl({
  items,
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

  // The indicator-left px for a pointer x: clamp to [0, (N-1)*segW] so the pill
  // never leaves the rail; the lens reads this as `translateX(--lq-lens-x)`.
  const indicatorX = (clientX: number): number => {
    const rect = rootRef.current?.getBoundingClientRect()
    const w = segWidth()
    /* v8 ignore next -- rect resolves post-mount in browsers and is mocked non-zero under test */
    if (rect === undefined) return drag.current.x
    return Math.max(0, Math.min((items.length - 1) * w, clientX - rect.left - w / 2))
  }

  // Seed the lens position once the controller exists; later moves are animated.
  useEffect(() => {
    if (lens === null || seeded.current) return
    seeded.current = true
    lens.moveTo(selectedIndex * segWidth(), { immediate: true })
  }, [lens, selectedIndex, segWidth])

  // Resolve the segment index under a pointer x (clamped to a valid segment).
  const indexAtX = (clientX: number): number => {
    const rect = rootRef.current?.getBoundingClientRect()
    /* v8 ignore next -- rect is mocked non-zero under test and resolves post-mount in browsers */
    if (rect === undefined || rect.width === 0) return selectedIndex
    const i = Math.floor((clientX - rect.left) / (rect.width / items.length))
    return Math.max(0, Math.min(items.length - 1, i))
  }

  // Select an index: fire onSelect ONLY when the selection actually changes, then
  // glide / track the pill there. `follow` uses the stiff tracking spring (drag);
  // `px` overrides the target with a live pointer x during a drag.
  const select = (index: number, opts?: { follow?: boolean; px?: number }): void => {
    const next = items[index]
    if (next === undefined || next.disabled) return
    if (next.value !== selectedValue) onSelect(next.value)
    lens?.moveTo(opts?.px ?? index * segWidth(), opts?.follow ? { follow: true } : undefined)
  }

  // Deflate the magnifier a beat after the LAST move so the bloom brackets the
  // whole soft glide. Re-armed on every step, so a keyboard burst / rapid taps
  // stay one continuous bloom and only deflate once the final glide has landed.
  const scheduleDeflate = (): void => {
    window.clearTimeout(keyGlide.current.timer)
    keyGlide.current.timer = window.setTimeout(() => {
      keyGlide.current.bursting = false
      lens?.release()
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
      data-testid="picker-root"
      data-variant="segmented"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      data-state={dragging ? "dragging" : "idle"}
      data-disabled={disabled || undefined}
      data-size="regular"
      data-count={items.length}
      data-display="block"
      className={["lq-segmented-control", glassClassName].filter(Boolean).join(" ")}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return
        let next: number | null = null
        switch (e.key) {
          case "ArrowRight":
          case "ArrowDown":
            next = stepIndex(items, selectedIndex, 1)
            break
          case "ArrowLeft":
          case "ArrowUp":
            next = stepIndex(items, selectedIndex, -1)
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
        if (next === selectedIndex) return // clamp: no move at the ends / past disabled
        selectFromKey(next)
        // Roving focus follows the selection (APG radiogroup): focus the newly
        // selected segment's input so the next arrow key continues from it.
        const inputs = e.currentTarget.querySelectorAll<HTMLInputElement>(".lq-segmented-control-input")
        inputs[next]?.focus()
      }}
      onPointerDown={(e: ReactPointerEvent<HTMLDivElement>) => {
        if (disabled) return
        const idx = indexAtX(e.clientX)
        if (items[idx]?.disabled) return // pressing a disabled segment: ignore
        window.clearTimeout(keyGlide.current.timer) // cancel any pending deflate
        keyGlide.current.bursting = true
        e.currentTarget.setPointerCapture(e.pointerId)
        pointerActive.current = true
        drag.current = { active: true, moved: false, startX: e.clientX, x: idx * segWidth() }
        lens?.grab() // bloom on press
        select(idx) // soft-glide to the pressed segment
      }}
      onPointerMove={(e: ReactPointerEvent<HTMLDivElement>) => {
        const d = drag.current
        if (!d.active) return
        if (!d.moved && Math.abs(e.clientX - d.startX) < DRAG_DEADZONE) return
        d.moved = true
        setDragging(true)
        d.x = indicatorX(e.clientX)
        select(Math.round(d.x / segWidth()), { follow: true, px: d.x }) // pill tracks the finger 1:1
      }}
      onPointerUp={() => {
        const d = drag.current
        if (!d.active) return
        d.active = false
        setDragging(false)
        if (d.moved) {
          select(Math.round(d.x / segWidth())) // soft snap to the segment centre
          keyGlide.current.bursting = false
          lens?.release() // finger lifted → deflate now
        } else {
          select(indexAtX(d.startX)) // tap: settle on the pressed segment
          scheduleDeflate() // bloom brackets the glide, then a gentle settle
        }
        // Let the trailing native `change` (the click) see pointerActive=true so it
        // is ignored, then clear the flag on the next macrotask.
        window.setTimeout(() => {
          pointerActive.current = false
        }, 0)
      }}
      onPointerCancel={() => {
        drag.current.active = false
        setDragging(false)
        pointerActive.current = false
        keyGlide.current.bursting = false
        window.clearTimeout(keyGlide.current.timer)
        lens?.release()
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
        <label
          key={item.value}
          className="lq-segmented-control-label"
          data-selected={i === selectedIndex || undefined}
          // Stamp the string label so the CSS width-ghost (::after) reserves the
          // selected (medium) width on every segment, keeping the column stable as
          // selection moves. Icon/ReactNode labels have no string and need none.
          data-label={typeof item.label === "string" ? item.label : undefined}
        >
          <input
            type="radio"
            name={groupName}
            value={item.value}
            checked={i === selectedIndex}
            disabled={disabled || item.disabled}
            aria-checked={i === selectedIndex}
            aria-disabled={item.disabled || undefined}
            tabIndex={disabled || item.disabled || i !== selectedIndex ? -1 : 0}
            className="lq-segmented-control-input"
            onChange={() => {
              // Pointer gestures are handled by the pointer handlers (which set
              // pointerActive); this fires only for non-pointer selection
              // (keyboard space / assistive tech), which blooms via the key path.
              if (pointerActive.current) return
              selectFromKey(i)
            }}
          />
          {item.icon}
          {item.label}
        </label>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// PickerWheelImpl — wheel style
// ---------------------------------------------------------------------------

interface WheelImplProps {
  readonly items: readonly PickerItem[]
  readonly selectedValue: string
  readonly disabled: boolean
  readonly ariaLabel?: string
  readonly ariaLabelledby?: string
  readonly onSelect: (value: string) => void
  readonly setRef: (node: HTMLDivElement | null) => void
  readonly className?: string
}

/** Window (ms) after the last scroll event before the centred row commits. */
const WHEEL_SETTLE_MS = 120
/** How long the `programmatic` guard suppresses scroll-commits after a glide. */
const WHEEL_GLIDE_GUARD_MS = 420
/** Same guard, shortened for an instant (non-animated) jump. */
const WHEEL_JUMP_GUARD_MS = 60

function PickerWheelImpl({
  items,
  selectedValue,
  disabled,
  ariaLabel,
  ariaLabelledby,
  onSelect,
  setRef,
  className,
}: WheelImplProps): ReactElement {
  const selectedIndex = indexOf(items, selectedValue)
  // Stable id base for the options, so the listbox root can point its
  // aria-activedescendant at the selected row (options are not tab stops).
  const optionIdBase = useId()

  // The root is the ARIA listbox + focus target (it carries the focus ring,
  // which a CSS mask would clip — so the mask lives on the inner viewport, not
  // here). The viewport is the scroll drum. `viewportRef` drives scrollTop; the
  // forwarded ref points at the root (the consumer's handle on the control).
  const viewportRef = useRef<HTMLDivElement>(null)
  const programmatic = useRef(false)
  const settleTimer = useRef(0)
  const guardTimer = useRef(0)
  const seeded = useRef(false)

  // Live drum geometry, read from the DOM so the scroll math is correct no
  // matter how the spacers / sticky band / margins lay out. `firstTop` is the
  // first option's offset within the scroller; `optH` the uniform row pitch;
  // `viewport` the visible drum height. Returns null under jsdom (zero layout)
  // when there is no measurable row, which makes the callers no-op safely.
  const geometry = useCallback((): { el: HTMLDivElement; firstTop: number; optH: number; viewport: number } | null => {
    const el = viewportRef.current
    const first = el?.querySelector<HTMLElement>(".lq-picker-wheel-option")
    if (el === null || first == null) return null
    const optH = first.offsetHeight
    if (optH === 0) return null
    return { el, firstTop: first.offsetTop, optH, viewport: el.clientHeight }
  }, [])

  // Nearest selectable index to `from` — a scroll may settle on a disabled row.
  const nearestEnabled = useCallback(
    (from: number): number => {
      if (items[from]?.disabled !== true) return from
      for (let d = 1; d < items.length; d++) {
        const lo = items[from - d]
        if (lo !== undefined && lo.disabled !== true) return from - d
        const hi = items[from + d]
        if (hi !== undefined && hi.disabled !== true) return from + d
      }
      return from
    },
    [items],
  )

  // Scroll the drum so option `index` seats under the centre band. First pass
  // after mount jumps (auto); later passes glide (smooth), honouring
  // prefers-reduced-motion. The `programmatic` guard suppresses the scroll
  // handler so our own scroll never re-commits a selection (no feedback loop).
  const centerTo = useCallback(
    (index: number, smooth: boolean): void => {
      const g = geometry()
      if (g === null) return
      // Seat option `index`'s centre on the drum's vertical centre.
      const target = g.firstTop + index * g.optH - (g.viewport - g.optH) / 2
      if (Math.abs(g.el.scrollTop - target) < 1) return
      const reduce =
        typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
      const animate = smooth && !reduce
      programmatic.current = true
      window.clearTimeout(guardTimer.current)
      guardTimer.current = window.setTimeout(
        () => {
          programmatic.current = false
        },
        animate ? WHEEL_GLIDE_GUARD_MS : WHEEL_JUMP_GUARD_MS,
      )
      if (typeof g.el.scrollTo === "function") {
        g.el.scrollTo({ top: target, behavior: animate ? "smooth" : "auto" })
      } else {
        g.el.scrollTop = target
      }
    },
    [geometry],
  )

  // Keep the centred row in sync with the selected value (keyboard, click, a
  // settled scroll, or a controlled value change). First pass jumps; later
  // passes glide.
  useEffect(() => {
    centerTo(selectedIndex, seeded.current)
    seeded.current = true
  }, [selectedIndex, centerTo])

  useEffect(
    () => () => {
      window.clearTimeout(settleTimer.current)
      window.clearTimeout(guardTimer.current)
    },
    [],
  )

  // Mouse-wheel / trackpad / touch scrolling: after the scroll settles, commit
  // the row nearest the centre band. Ignored while our own programmatic scroll
  // is in flight.
  const handleScroll = (): void => {
    if (disabled || programmatic.current) return
    const g = geometry()
    if (g === null) return
    window.clearTimeout(settleTimer.current)
    settleTimer.current = window.setTimeout(() => {
      const viewportCenter = g.el.scrollTop + g.viewport / 2
      const raw = Math.round((viewportCenter - g.firstTop - g.optH / 2) / g.optH)
      const clamped = Math.max(0, Math.min(items.length - 1, raw))
      const next = nearestEnabled(clamped)
      const nextItem = items[next]
      if (nextItem !== undefined && next !== selectedIndex) onSelect(nextItem.value)
    }, WHEEL_SETTLE_MS)
  }

  return (
    // Outer frame: presentational, NOT scrollable and NOT masked, so it can host
    // the focus ring (a CSS mask clips an element's own outline / box-shadow).
    // The ring is drawn here on :has(viewport:focus-visible) — see styles.css.
    <div
      ref={setRef}
      data-disabled={disabled || undefined}
      className={["lq-picker", "lq-picker--wheel", className].filter(Boolean).join(" ")}
    >
      {/* The listbox IS the scroll drum — a scroll container is the one element
          the browser already makes keyboard-focusable, so making it the listbox
          yields a single, natural tab stop (no tabindex juggling). The mask
          lives here; the ring lives on the unmasked frame above. */}
      <div
        ref={viewportRef}
        role="listbox"
        data-testid="picker-root"
        data-variant="wheel"
        data-state="idle"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-disabled={disabled || undefined}
        aria-activedescendant={disabled ? undefined : `${optionIdBase}-${selectedIndex}`}
        tabIndex={disabled ? -1 : 0}
        className="lq-picker-wheel-viewport"
        onScroll={handleScroll}
        onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
          if (disabled) return
          let next: number | null = null
          switch (e.key) {
            case "ArrowDown":
              next = stepIndex(items, selectedIndex, 1)
              break
            case "ArrowUp":
              next = stepIndex(items, selectedIndex, -1)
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
          if (next === null || next === selectedIndex) return
          const nextItem = items[next]
          if (nextItem !== undefined) onSelect(nextItem.value)
        }}
      >
        {/* Centre selection pill behind the focused row (iOS UIPickerView).
            Reserved flow height is negated in CSS so the spacers set centring. */}
        <div className="lq-picker-wheel-band" aria-hidden="true" />
        {/* Half-drum spacer so the first option can scroll up to the pill. */}
        <div className="lq-picker-wheel-spacer" aria-hidden="true" />
        {items.map((item, i) => (
          <div
            key={item.value}
            id={`${optionIdBase}-${i}`}
            role="option"
            aria-selected={i === selectedIndex}
            aria-disabled={item.disabled || undefined}
            tabIndex={-1}
            className={["lq-picker-wheel-option", i === selectedIndex ? "lq-picker-wheel-option--selected" : ""]
              .filter(Boolean)
              .join(" ")}
            onClick={() => {
              if (disabled || item.disabled) return
              onSelect(item.value)
            }}
            onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                if (!disabled && !item.disabled) onSelect(item.value)
              }
            }}
          >
            {item.label}
          </div>
        ))}
        {/* Half-drum spacer so the last option can scroll down to the pill. */}
        <div className="lq-picker-wheel-spacer" aria-hidden="true" />
      </div>
    </div>
  )
}
