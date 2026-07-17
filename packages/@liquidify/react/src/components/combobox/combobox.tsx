"use client"

/**
 * Combobox — the editable value-selection control of the `@liquidify/react`
 * package (LQ-750).
 *
 * The web analogue of AppKit's `NSComboBox` + the SwiftUI `TextField` idiom +
 * the WAI-ARIA APG *editable combobox* pattern (design-driven — there is no
 * first-class SwiftUI `Combobox`). A `GlassPrimitive material="regular"`
 * rounded-rect field shell (radius `--lq-radius-10`, a text field, **not**
 * SearchField's pill) wrapping a native `<input type="text" role="combobox">`
 * and a trailing out-of-tab-order disclosure chevron, plus a floating frosted
 * `role="listbox"` suggestions panel rendered by the shared {@link Popup}
 * primitive.
 *
 * The signature behaviour is APG editable-combobox interaction: **DOM focus
 * never leaves the `<input>`** — option navigation moves only
 * `aria-activedescendant`; the listbox never takes DOM focus (the deliberate
 * divergence from Picker's `menu`, which roves focus into the panel). Typing a
 * printable character opens + live-filters the popup; `↓`/`↑` open and move the
 * active option; `Enter` commits the active option (writing its `value` string
 * into the field, firing `onChange` + `onSelect`) or the free text (`onChange`
 * only); `Escape` / outside-pointerdown / `Tab` dismiss with the field value
 * retained. State runs off two controlled triads — field text and popup
 * presentation — resolved through the shared {@link useControllableState}
 * machine (ADR-0015/0017).
 *
 * @remarks
 * Spec: LQ-750. `ComboboxProps extends ControlProps<HTMLInputElement>`
 * (ADR-0023) — non-sizable, non-tintable: no `size`, no `tint`, no
 * `material`/`perf`, no `asChild` (a fixed wrapper+shell+input+chevron+popup
 * structure). The public `ref` targets the native `<input type="text">` (the
 * primary interactive element and documented semantic root, cross-component API
 * charter §4), never the styling wrapper.
 *
 * Each `ComboboxItem` carries a required, consumer-supplied stable `id` (the
 * shared collection contract, §16.6): options key on `id`, duplicate labels /
 * duplicate `value` strings are permitted, a duplicate `id` is a dev-mode
 * `console.error` (first occurrence wins in production), and the active option
 * reconciles by `id` on removal / disable / reorder through
 * {@link resolveActiveId}. Geometry + colour resolve through `var(--lq-*)`
 * tokens via `data-*` selectors (ADR-0003).
 *
 * Resolved open questions (autonomous Phase-5 run — iOS-faithful first,
 * ADR-0014/ADR-0027; library-consistency second):
 * - **filtering** is **case-insensitive substring** on the item `value` (the
 *   locked test contract: `"a"` surfaces both `Apple` and `Banana`), not the
 *   prefix rule the prose draft floated — substring is the least-surprising web
 *   default and matches the committed suite.
 * - **`autocomplete`** defaults to `"list"` (popup-only filtering); `"both"`
 *   maps to `aria-autocomplete="both"`; `"none"` disables filtering (static
 *   list). Mapped 1:1 to `aria-autocomplete`.
 * - **Escape** is one-step (closes the popup; never clears the field).
 * - **no-matches** keeps the popup closed (no visible empty state).
 * - **trailing chevron** is a real `tabindex="-1"` button (a pointer open
 *   affordance) whose glyph is `aria-hidden`.
 * - **option rows** reuse the Picker-menu row surface (`.lq-picker-option`)
 *   verbatim for one-library parity; because `aria-activedescendant` requires a
 *   stable per-option DOM `id` — which the shared `MenuRow` does not surface —
 *   the row is authored inline here (same classes + `TextLabel` body ramp)
 *   rather than through `MenuRow`.
 *
 * @example
 * ```tsx
 * <Combobox
 *   aria-label="Fruit"
 *   items={[
 *     { id: "apple", value: "Apple" },
 *     { id: "banana", value: "Banana" },
 *   ]}
 *   onChange={setText}
 *   onSelect={(item) => console.log(item.id)}
 * />
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import {
  type AriaAttributes,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { resolveActiveId, resolveCollection } from "../../shared/collection/collection"
import { edgeIndex, type NavItem, stepIndex } from "../../shared/list-navigation"
import { Popup } from "../../shared/popup"
import { TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"

export type { ControlProps } from "../../liquid-component-props"

/**
 * One suggestion in the Combobox's `items` collection.
 *
 * Mirrors `PickerItem`: `id` is the stable, consumer-supplied collection
 * identity (audit §16) — the React key and the identity {@link resolveActiveId}
 * / {@link resolveCollection} resolve duplicates against — never the visible
 * label or `value` string. `value` is the literal string written into the field
 * when the row is chosen; `label` defaults to `value` when omitted.
 */
export interface ComboboxItem {
  /** Stable identity, supplied by the consumer — never an array index. */
  readonly id: string
  /** The string committed into the field when this row is chosen. */
  readonly value: string
  /** Visible row content. Defaults to {@link ComboboxItem.value} when omitted. */
  readonly label?: ReactNode
  /** Skips this row on pointer tap and `↑`/`↓` active-option navigation. */
  readonly disabled?: boolean
}

/** The `autocomplete` behavioural axis — mapped 1:1 to `aria-autocomplete`. */
export type ComboboxAutocomplete = "list" | "both" | "none"

/**
 * Props for the {@link Combobox} component.
 *
 * Extends {@link ControlProps} (ADR-0023) — no `size`, no `tint`, no
 * `material`/`perf`, no `asChild` (a fixed wrapper+shell+input+chevron+popup
 * structure). The public `ref` targets the native `<input type="text">`
 * (cross-component API charter §4 "retarget" row), not the styling wrapper.
 */
export interface ComboboxProps
  extends ControlProps<HTMLInputElement>,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /** The suggestion collection. Supplied via this prop, never as JSX children. */
  readonly items: readonly ComboboxItem[]

  /** Controlled field text. Switches Combobox to controlled mode for the value triad. */
  readonly value?: string
  /** Uncontrolled seed for the field text (read once). @defaultValue `""` */
  readonly defaultValue?: string
  /** Fires the next full string on every edit and on commit (free text or picked option). */
  readonly onChange?: (next: string) => void

  /** Controlled popup presentation. Switches Combobox to controlled mode for the open triad. */
  readonly open?: boolean
  /** Uncontrolled seed for the popup presentation. @defaultValue `false` */
  readonly defaultOpen?: boolean
  /** Fires on every open/close path. Hard-suppressed while `disabled`. */
  readonly onOpenChange?: (open: boolean) => void

  /** Fires only when a list option is committed (not on free-text commit). */
  readonly onSelect?: (item: ComboboxItem) => void

  /** Completion behaviour, mapped 1:1 to `aria-autocomplete`. @defaultValue `"list"` */
  readonly autocomplete?: ComboboxAutocomplete

  /** Secondary-gray prompt shown when the field is empty. Not a substitute for the accessible name. */
  readonly placeholder?: string

  /** Visible-row cap before the popup panel scrolls (inferred; open question 3). */
  readonly visibleItemCount?: number

  /** Native `disabled` on the input; dims, removes from tab order, hard-suppresses open. */
  readonly disabled?: boolean
}

/** Case-insensitive substring match of the query against an item's committed `value`. */
const matchesQuery = (item: ComboboxItem, query: string, autocomplete: ComboboxAutocomplete): boolean => {
  if (autocomplete === "none") return true
  return item.value.toLowerCase().includes(query.toLowerCase())
}

/**
 * Combobox — the glass editable-field-plus-suggestions control of
 * `@liquidify/react`. See {@link ComboboxProps}; see spec.md for the full
 * behavioural contract.
 *
 * @param props - See {@link ComboboxProps}.
 */
export const Combobox = ({
  items,
  value,
  defaultValue = "",
  onChange,
  open,
  defaultOpen = false,
  onOpenChange,
  onSelect,
  autocomplete = "list",
  placeholder,
  disabled = false,
  className,
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: ComboboxProps): ReactElement => {
  // Stable base for the per-option DOM ids that `aria-activedescendant` points
  // at (the APG editable-combobox linkage the field carries while an option is
  // active). Consumer-supplied item `id`s namespace the option ids.
  const baseId = useId()
  const optionDomId = (itemId: string): string => `${baseId}-opt-${itemId}`

  // The field-text triad (§6.1 / §8): the resolved string bound onto the fully
  // controlled `<input value=…>` so its rendered text follows both typing and a
  // parent-driven `value` in lockstep.
  const [query, setQuery] = useControllableState<string>({
    value,
    defaultValue,
    onChange,
    componentName: "Combobox",
    propName: "value",
  })

  // The popup-presentation triad (§6.1). `disabled` HARD-SUPPRESSES open
  // (charter §3, Picker precedent): every open request is dropped so
  // `onOpenChange` never fires while disabled — but the raw machine still
  // tracks the controlled prop so its mode-switch warning stays accurate.
  const [rawOpen, setRawOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "Combobox",
    propName: "open",
  })
  const requestOpen = useCallback(
    (next: boolean): void => {
      if (disabled) return
      setRawOpen(next)
    },
    [disabled, setRawOpen],
  )
  const effectiveOpen = rawOpen && !disabled

  // Collection identity (§16.6): dedupe by `id` (first occurrence wins) and
  // dev-error on a duplicate id — memoised so the warning fires once per `items`
  // change, not once per render.
  const resolvedItems = useMemo(() => resolveCollection(items, "Combobox"), [items])
  // The live-filtered suggestions. An empty query matches everything (so `↓` /
  // the chevron surface the whole list); `autocomplete="none"` never filters.
  const visibleItems = useMemo(
    () => resolvedItems.filter((item) => matchesQuery(item, query, autocomplete)),
    [resolvedItems, query, autocomplete],
  )

  // The popup renders only when open AND there is something to show — the
  // no-matches state stays visually closed (no empty affordance, open question
  // 4). `aria-expanded` and `data-open` track this effective panel state.
  const isPanelOpen = effectiveOpen && visibleItems.length > 0

  // The active option cursor, tracked by item `id` (never index) so a live
  // mutation re-resolves to a valid enabled row rather than stranding on a
  // position. `undefined` = no active option (free-text priority).
  const [rawActiveId, setRawActiveId] = useState<string | undefined>(undefined)
  // Reconcile every render (§7): removal → gone, disable → skipped, reorder →
  // same id. Only meaningful while the panel is open.
  const activeItemId = isPanelOpen ? resolveActiveId(visibleItems, rawActiveId) : undefined
  const activeDescendantId = activeItemId === undefined ? undefined : optionDomId(activeItemId)

  const inputRef = useRef<HTMLInputElement | null>(null)
  // The visual field shell — the popup's geometry anchor (the trigger seam is
  // the inner <input>; the dropdown must seat against the whole field).
  const shellRef = useRef<HTMLDivElement | null>(null)
  const setInputRef = (node: HTMLInputElement | null): void => {
    inputRef.current = node
    if (typeof ref === "function") ref(node)
    else if (ref != null) (ref as { current: HTMLInputElement | null }).current = node
  }

  // The panel portals to `<body>` (Popup, via `createPortal`), which the React
  // server renderer cannot render. Gate it on a client-mount flag so SSR (and
  // the first client render) emits only the field — the panel appears on the
  // client, exactly as React's portal-in-SSR guidance prescribes. The field's
  // `aria-expanded` still reflects the open state during SSR (it rides the
  // trigger, not the portalled panel).
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  // Reset the active cursor whenever the panel is not open, so a reopen re-seeds
  // from a fresh `↓`/`↑` rather than restoring a stale row.
  useEffect(() => {
    if (!isPanelOpen) setRawActiveId(undefined)
  }, [isPanelOpen])

  // Toggling `disabled` true blurs the field, so focus leaves the control
  // alongside its removal from the tab order (spec §Interaction / §States).
  useEffect(() => {
    if (disabled) inputRef.current?.blur()
  }, [disabled])

  // The flat nav model over the currently-visible rows (disabled rows skipped
  // by the shared index helpers).
  const navItems: NavItem[] = visibleItems.map((item) => ({ value: item.id, disabled: item.disabled }))
  const idAt = (index: number): string | undefined => (index >= 0 ? visibleItems[index]?.id : undefined)

  const commitOption = (item: ComboboxItem): void => {
    if (item.disabled) return
    setQuery(item.value)
    onSelect?.(item)
    requestOpen(false)
    setRawActiveId(undefined)
  }

  const commitFreeText = (): void => {
    // The field already holds the free text (`value` is bound to `query`); a
    // redundant `setQuery(query)` is suppressed by the machine's same-value
    // policy, so `onChange` is not re-fired. Just close.
    requestOpen(false)
    setRawActiveId(undefined)
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    // Hard suppression (charter §3): a disabled field emits nothing even if a
    // synthetic change reaches here.
    if (disabled) return
    const next = event.target.value
    setQuery(next)
    // Typing resets the active option (free-text priority) and opens the popup
    // only when something matches — the no-matches state stays closed.
    setRawActiveId(undefined)
    requestOpen(resolvedItems.some((item) => matchesQuery(item, next, autocomplete)))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (disabled) return
    const currentIndex = rawActiveId === undefined ? -1 : visibleItems.findIndex((item) => item.id === rawActiveId)
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      // `↓`/`↑` open a closed popup and seed the active option to the first /
      // last enabled row; while open they step the active option one enabled row
      // in that direction (no wrap — the shared index helpers clamp at the ends).
      event.preventDefault()
      const dir = event.key === "ArrowDown" ? 1 : -1
      if (!effectiveOpen) {
        requestOpen(true)
        setRawActiveId(idAt(edgeIndex(navItems, dir)))
      } else {
        setRawActiveId(idAt(currentIndex < 0 ? edgeIndex(navItems, dir) : stepIndex(navItems, currentIndex, dir)))
      }
    } else if (event.key === "Enter") {
      const active = activeItemId === undefined ? undefined : visibleItems.find((item) => item.id === activeItemId)
      if (active !== undefined) {
        event.preventDefault()
        commitOption(active)
      } else {
        commitFreeText()
      }
    }
    // `Escape`, outside-pointerdown, and `Tab` dismissal are owned by the shared
    // Popup primitive (focus restores to the field on `Escape`); `Home`/`End`
    // and `←`/`→` fall through to the native caret (APG editable-field priority).
  }

  const toggleFromChevron = (): void => {
    if (disabled) return
    requestOpen(!effectiveOpen)
  }

  return (
    <div
      className={["lq-combobox", className].filter(Boolean).join(" ")}
      data-component="combobox"
      data-open={String(isPanelOpen)}
      data-autocomplete={autocomplete}
      data-disabled={disabled || undefined}
    >
      {/* The panel presentation is the shared Popup (spec acceptance 7: no
          per-component overlay): portal, geometry, Escape + outside-pointerdown
          dismissal, focus restore, and the aria-expanded / aria-controls /
          aria-haspopup linkage all live there. The open triad is owned HERE
          (so the mode-switch warning names Combobox) and forwarded to Popup as
          controlled. */}
      <Popup
        open={isPanelOpen}
        onOpenChange={requestOpen}
        hasPopup="listbox"
        placement="bottom"
        align="start"
        anchorRef={shellRef}
      >
        <GlassPrimitive as="div" ref={shellRef} material="regular" className="lq-combobox-shell">
          <Popup.Trigger asChild disabled={disabled}>
            <input
              ref={setInputRef}
              type="text"
              // biome-ignore lint/a11y/useAriaPropsForRole: aria-expanded/aria-controls for role="combobox" are injected onto this input at runtime by Popup.Trigger via Slot (biome only sees the static JSX).
              role="combobox"
              className="lq-combobox-input"
              value={query}
              placeholder={placeholder}
              disabled={disabled}
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledby}
              aria-autocomplete={autocomplete}
              aria-activedescendant={activeDescendantId}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
            />
          </Popup.Trigger>
          <button
            type="button"
            aria-label="Show suggestions"
            tabIndex={-1}
            className="lq-combobox-chevron"
            // Keep DOM focus on the field when the chevron is pressed (APG: the
            // field is the single tab stop; the chevron is a pointer affordance).
            onMouseDown={(event) => event.preventDefault()}
            onClick={toggleFromChevron}
          >
            <Icon name="chevron-up-down" className="lq-combobox-chevron-glyph" />
          </button>
        </GlassPrimitive>

        {mounted ? (
          <Popup.Content role="listbox" material="frosted" aria-label={ariaLabel} className="lq-combobox-listbox">
            {visibleItems.map((item, index) => {
              const selected = item.value === query
              const active = activeItemId === item.id
              return (
                // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: role="option" on a <div> is the APG listbox row; DOM focus + the keyboard model deliberately never enter the listbox (APG editable combobox) — the active row is tracked by aria-activedescendant + Enter on the input, so the row is non-focusable and pointer-only.
                <div
                  key={item.id}
                  id={optionDomId(item.id)}
                  role="option"
                  data-menu-row-index={index}
                  aria-selected={selected}
                  aria-disabled={item.disabled || undefined}
                  data-active={active || undefined}
                  className={[
                    "lq-picker-option",
                    "lq-combobox-option",
                    item.disabled ? "lq-picker-option--disabled" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => commitOption(item)}
                >
                  <span className="lq-menu-row-leading" aria-hidden="true">
                    {selected ? <Icon name="checkmark" className="lq-combobox-check" /> : null}
                  </span>
                  <TextLabel variant="body" color="inherit">
                    {item.label ?? item.value}
                  </TextLabel>
                </div>
              )
            })}
          </Popup.Content>
        ) : null}
      </Popup>
    </div>
  )
}
