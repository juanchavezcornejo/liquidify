"use client"

/**
 * Picker — the multi-style value-selection control of the `\@liquidify/react`
 * package.
 *
 * The web analogue of SwiftUI `Picker(…)` with its five `pickerStyle`
 * variants: `menu`, `inline`, `wheel`, `navigationLink`, and `palette`.
 * Renders Apple's Liquid Glass material via the CSS/SVG glass engine
 * (ADR-0009). The glass material appears on the floating popover panel
 * (`menu`/`navigationLink` styles) and on the sliding selection pill
 * (`inline`/`palette` styles) and the center selection band (`wheel` style).
 * Container bodies and rows are not glass.
 *
 * @remarks
 * Spec: LQ-716. Geometry, colour, and motion are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003). The shared `<Popover>` primitive
 * (`src/overlay/overlay.tsx`) is reused for `menu` and `navigationLink` styles
 * — no per-component overlay is invented (ADR-0016).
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
import { GlassPrimitive, LENS_PRESETS, useLiquidLens } from "@liquidify/glass"
import {
  type AriaAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import type { ControlProps } from "../../liquid-component-props"
import { Popover } from "../../overlay/overlay"
import "../../styles.css"

export type { ControlProps } from "../../liquid-component-props"

/** The style variants of the Picker — maps to SwiftUI `pickerStyle`. */
export type PickerStyle = "menu" | "inline" | "wheel" | "navigationLink" | "palette"

/**
 * One option in the {@link Picker} value-select model.
 *
 * `value` is the stable controlled key; `label` is the visible content (text
 * or an icon node); `disabled` greys the option, ignores taps, and skips it
 * during keyboard navigation. `icon` is an optional leading icon for the
 * `palette` style.
 */
export interface PickerItem {
  /** Stable key — the controlled value committed when this item is selected. */
  readonly value: string
  /** Visible item content: text or an icon node. */
  readonly label: ReactNode
  /** When `true`, the item is greyed, ignores taps, and is keyboard-skipped. */
  readonly disabled?: boolean
  /** Optional leading icon for the `palette` style. */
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
 * model, whole-control `disabled`, and the `style` variant axis.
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
   * The visual style of the picker — maps to SwiftUI `pickerStyle`.
   *
   * @defaultValue `"menu"`
   */
  readonly style?: PickerStyle

  /** Optional visible label node (supplement to `aria-label`). */
  readonly label?: ReactNode

  /**
   * Uncontrolled seed for the open state of the menu/navigationLink popover
   * panel. Ignored for `inline`, `palette`, and `wheel` styles.
   *
   * Pass `defaultOpen={true}` in a Storybook story or test to pre-open the
   * listbox panel for visual grading without a user interaction.
   *
   * @defaultValue `false`
   */
  readonly defaultOpen?: boolean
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

// ---------------------------------------------------------------------------
// Picker — the public component
// ---------------------------------------------------------------------------

/**
 * Picker — the multi-style value-selection control of `\@liquidify/react`.
 *
 * Renders one of five picker styles based on the `style` prop, each mapping to
 * a SwiftUI `pickerStyle` variant. The glass material renders on the floating
 * popover panel (`menu`/`navigationLink`) or on the sliding indicator pill
 * (`inline`/`palette`) or the center selection band (`wheel`). Controlled or
 * uncontrolled per ADR-0015.
 *
 * @param props - See {@link PickerProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). Glass surface via `GlassPrimitive` /
 *   `<Popover>` primitive.
 * - Uses the shared `<Popover>` primitive for `menu` and `navigationLink`
 *   overlays — no per-component overlay invented (ADR-0016).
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
  style = "menu",
  className,
  ref: forwardedRef,
  label,
  defaultOpen = false,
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

  if (style === "inline") {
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

  if (style === "palette") {
    return (
      <PickerPaletteImpl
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

  if (style === "wheel") {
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
      pickerStyle={style === "navigationLink" ? "navigationLink" : "menu"}
      label={label}
      ariaLabel={ariaLabel}
      ariaLabelledby={ariaLabelledby}
      onSelect={handleSelect}
      setRef={setRef}
      className={className}
      defaultOpen={defaultOpen}
    />
  )
}

// ---------------------------------------------------------------------------
// PickerMenuImpl — menu / navigationLink styles
// ---------------------------------------------------------------------------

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
}: MenuImplProps): ReactElement {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  const handleSelect = (item: PickerItem): void => {
    if (item.disabled) return
    onSelect(item.value)
    setIsOpen(false)
  }

  const selectedLabel = items.find((it) => it.value === selectedValue)?.label ?? selectedValue
  const isNavLink = pickerStyle === "navigationLink"

  return (
    <div
      ref={setRef}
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
      <Popover open={isOpen} onOpenChange={disabled ? undefined : setIsOpen}>
        <Popover.Trigger
          aria-haspopup="listbox"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          disabled={disabled}
          data-value={selectedValue}
          className={["lq-picker-trigger", isNavLink ? "lq-picker-trigger--navlink" : ""].filter(Boolean).join(" ")}
          tabIndex={disabled ? -1 : 0}
        >
          <span className="lq-picker-trigger-label">{selectedLabel}</span>
          {/* navigationLink resting state: no trailing chevron (matches sim ref) */}
          {!isNavLink && (
            <span className="lq-picker-chevron" aria-hidden="true">
              ⌃⌄
            </span>
          )}
        </Popover.Trigger>
        <Popover.Content
          role="listbox"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          material="frosted"
          perf="high"
          className="lq-picker-listbox"
        >
          {items.map((item) => (
            <div
              key={item.value}
              role="option"
              aria-selected={item.value === selectedValue}
              aria-disabled={item.disabled || undefined}
              className={["lq-picker-option", item.disabled ? "lq-picker-option--disabled" : ""]
                .filter(Boolean)
                .join(" ")}
              tabIndex={item.disabled ? -1 : 0}
              onClick={() => handleSelect(item)}
              onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  handleSelect(item)
                }
              }}
            >
              {item.value === selectedValue && (
                <span className="lq-picker-checkmark" aria-hidden="true">
                  ✓
                </span>
              )}
              {item.label}
            </div>
          ))}
        </Popover.Content>
      </Popover>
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
// PickerPaletteImpl — palette style
// ---------------------------------------------------------------------------

interface PaletteImplProps {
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

function PickerPaletteImpl({
  items,
  selectedValue,
  disabled,
  ariaLabel,
  ariaLabelledby,
  onSelect,
  setRef,
  rootRef,
  className,
}: PaletteImplProps): ReactElement {
  const pillRef = useRef<HTMLDivElement>(null)
  const selectedIndex = indexOf(items, selectedValue)
  const seeded = useRef(false)
  const glideTimers = useRef<{ start: number; end: number }>({ start: 0, end: 0 })
  // A per-instance name scopes the native radio group
  const groupName = useId()

  const lens = useLiquidLens(pillRef, { shape: "pill", ...LENS_PRESETS.segmented })

  const segWidth = useCallback((): number => {
    const rect = rootRef.current?.getBoundingClientRect()
    /* v8 ignore next -- jsdom getBoundingClientRect mocked in tests; real browsers measure non-zero */
    if (rect === undefined || rect.width === 0 || items.length === 0) return 1
    return rect.width / items.length
  }, [items.length, rootRef])

  useEffect(() => {
    if (lens === null || seeded.current) return
    seeded.current = true
    lens.moveTo(selectedIndex * segWidth(), { immediate: true })
  }, [lens, selectedIndex, segWidth])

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
        lens?.moveTo(index * segWidth())
      }, SELECT_GLIDE_DELAY_MS)
      glideTimers.current.end = window.setTimeout(() => {
        lens?.release()
      }, SELECT_GLIDE_DELAY_MS + SELECT_GLIDE_HOLD_MS)
    },
    [items, onSelect, lens, segWidth],
  )

  return (
    <div
      ref={setRef}
      role="radiogroup"
      data-testid="picker-root"
      data-variant="palette"
      data-state="idle"
      data-disabled={disabled || undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      className={["lq-picker", "lq-picker--palette", className].filter(Boolean).join(" ")}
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
        if (next === selectedIndex) return
        commit(next)
        const inputs = (e.currentTarget as HTMLElement).querySelectorAll<HTMLInputElement>(".lq-picker-radio-input")
        inputs[next]?.focus()
      }}
    >
      <GlassPrimitive
        ref={pillRef}
        as="span"
        material="frosted"
        perf="high"
        shape="pill"
        className="lq-picker-palette-indicator"
        aria-hidden="true"
      >
        <span aria-hidden="true" className="lq-picker-coat" />
      </GlassPrimitive>
      {/* Each palette item is a hidden <input type="radio"> behind a <label>
          (mirrors Segmented's approach), so we get native radio semantics
          without a ARIA role="radio" on a div (Biome useSemanticElements). */}
      {items.map((item, i) => (
        <label
          key={item.value}
          className={["lq-picker-radio", i === selectedIndex ? "lq-picker-radio--selected" : ""]
            .filter(Boolean)
            .join(" ")}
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
            className="lq-picker-radio-input"
            onChange={() => commit(i)}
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

  return (
    <div
      ref={setRef}
      role="listbox"
      data-testid="picker-root"
      data-variant="wheel"
      data-state="idle"
      data-disabled={disabled || undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      className={["lq-picker", "lq-picker--wheel", className].filter(Boolean).join(" ")}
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
      {/* Glass center band — the selection indicator */}
      <GlassPrimitive as="div" material="frosted" perf="high" className="lq-picker-wheel-band" aria-hidden="true" />
      {/* Accessible listbox options (roving tabindex) */}
      {items.map((item, i) => (
        <div
          key={item.value}
          role="option"
          aria-selected={i === selectedIndex}
          aria-disabled={item.disabled || undefined}
          tabIndex={disabled || item.disabled ? -1 : i === selectedIndex ? 0 : -1}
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
    </div>
  )
}
