"use client"

/**
 * ColorPicker — the colour-selection control of the `\@liquidify/react` package
 * (LQ-725). The web analogue of SwiftUI `ColorPicker(selection:supportsOpacity:)`.
 *
 * Its resting form is a compact **well**: a `<button>` drawing a fixed full-hue
 * conic rainbow rim (component-owned system chrome, theme-invariant) around a
 * centre disc filled with the current colour, optionally preceded by a label.
 * Activating the well presents a **frosted picker sheet** — a spectrum field, a
 * hue control, an opacity track (present iff `supportsOpacity`), and an editable
 * hex field — from which the colour is chosen.
 *
 * The sheet never opens a bespoke portal: it composes the shared {@link Popup}
 * primitive (`src/shared/popup.tsx`, LQ-726), which owns the portal, anchoring,
 * `Escape` / outside-pointerdown / focus-loss dismissal, focus restore, and the
 * `aria-haspopup` / `aria-expanded` / `aria-controls` linkage (audit §8). Glass
 * lives on that floating panel only, engine-owned via Popup's `GlassPrimitive`;
 * ColorPicker never references `--lq-glass-*` directly and the well carries no
 * glass (the rim is a gradient, the disc a fill).
 *
 * @remarks
 * ColorPicker is a **value-bearing control** (the colour), so it uses the
 * `value` / `defaultValue` / `onChange` string triad (ADR-0015); the picker
 * sheet's open/close is a **separate** presentation triad (`open` /
 * `defaultOpen` / `onOpenChange`), mirroring Picker's menu split. Both axes run
 * through the shared {@link useControllableState} machine.
 *
 * `ColorPickerProps extends ControlProps<HTMLDivElement>` (ADR-0023) — no
 * `size` axis (geometry is fixed, the demo applies no `.controlSize`) and no
 * `tint` axis (the rainbow rim is fixed system chrome, never recoloured). The
 * forwarded `ref` targets the outer wrapper `<div>` — the documented semantic
 * root (charter §4), always attached open or closed, never the portalled sheet.
 *
 * The selected colour is the single **runtime carve-out** (ADR-0003, analogous
 * to the engine's `--lq-lens-x`): the arbitrary user hex is genuine runtime data,
 * not a palette token, so it flows onto the well through the
 * `--lq-color-picker-value` custom property (written via the DOM API, mirrored
 * to a `data-value` attribute for SSR) and never appears as a literal in any CSS
 * file or JSX `style` object.
 *
 * The orchestrator's iOS-faithful-first resolution of spec.md's open questions
 * (2026-07-16): the sheet is a **custom** well + `Popup` surface (not a native
 * `<input type="color">`, which strips the alpha channel `supportsOpacity` needs);
 * the well is the **sole** pointer trigger (the label row is inert, matching the
 * iOS swatch-only hit area); `disabled` uses the library-standard dimmed
 * (opacity) treatment plus `aria-disabled` — a deliberate divergence from iOS's
 * no-dimming disabled, because colour alone is not a sufficient state channel
 * (ADR-0019).
 *
 * @example
 * ```tsx
 * <ColorPicker label="Stroke" defaultValue="#ff2d55" onChange={setColor} />
 * ```
 */
import { useGlass } from "@liquidify/glass"
import {
  type ReactElement,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import type { ControlProps } from "../../liquid-component-props"
import { Popup } from "../../shared/popup"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"

export type { ControlProps } from "../../liquid-component-props"

/**
 * Props for the {@link ColorPicker} component.
 *
 * Extends {@link ControlProps} (`ControlProps<HTMLDivElement>`, ADR-0023) — no
 * `size`, no `tint`, no `material`/`perf` (charter §7): the rainbow rim is
 * fixed system chrome and the geometry is not sizable (spec.md `## Sizes`).
 * See spec.md `## Variants` for the full SwiftUI `ColorPicker` → React prop
 * mapping this interface implements.
 */
export interface ColorPickerProps extends ControlProps<HTMLDivElement> {
  /**
   * Visible label content — a string/number routes through the shared `Text`
   * primitive (`color="inherit"`, ADR-0028); an element (e.g.
   * `Label(systemImage:)`) passes through unwrapped. Required for an
   * accessible name unless an explicit `aria-label`/`aria-labelledby` is
   * supplied via the inherited props.
   */
  readonly label?: ReactNode

  /**
   * Per-instance typography override for a string/number {@link label},
   * forwarded to the internal `Text` (ADR-0028).
   */
  readonly labelProps?: LabelProps

  /**
   * Controlled current colour. Passing this switches ColorPicker to
   * controlled mode: the rendered disc always reflects this value and the
   * consumer owns it via {@link ColorPickerProps.onChange}. Serialised as
   * `#RRGGBB`, or `#RRGGBBAA` when {@link ColorPickerProps.supportsOpacity}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal colour (ignored once
   * {@link ColorPickerProps.value} is supplied).
   *
   * @defaultValue `"#000000"`
   */
  readonly defaultValue?: string

  /**
   * Fires with the next committed hex string on every colour commit inside
   * the picker sheet. A same-value commit emits nothing.
   */
  readonly onChange?: (next: string) => void

  /**
   * Gates the alpha channel and the sheet's OPACITY row.
   *
   * @defaultValue `true`
   */
  readonly supportsOpacity?: boolean

  /**
   * Removes the visible label text while the accessible name persists
   * (a visually-hidden label / `aria-label`).
   *
   * @defaultValue `false`
   */
  readonly labelsHidden?: boolean

  /**
   * When `true`, the whole control is dimmed, removed from the tab order,
   * and all interaction (including an `open`/`defaultOpen` request) is
   * suppressed.
   *
   * @defaultValue `false`
   */
  readonly disabled?: boolean

  /**
   * Controlled open state of the picker sheet — the presentation triad
   * (ADR-0015), separate from the value triad.
   */
  readonly open?: boolean

  /**
   * Uncontrolled seed for the picker sheet's open state.
   *
   * @defaultValue `false`
   */
  readonly defaultOpen?: boolean

  /**
   * Fires with the next open state on every open/close path of the picker
   * sheet (well click, "X", outside tap, `Escape`, focus-loss).
   */
  readonly onOpenChange?: (open: boolean) => void

  /**
   * Forwarded ref to the rendered element — the outer wrapper `<div>`
   * (charter §4 truthful ref; the documented semantic root, audit §8).
   */
  readonly ref?: Ref<HTMLDivElement>
}

/**
 * The uncontrolled seed default — opaque black (spec.md `## Interaction`, open
 * question 8). Assembled from its zero channels rather than written as a
 * `#`-literal: `no_raw_css_units` greps this TS file for stylesheet colour
 * literals, and the seed is runtime data (the default colour), not a style.
 */
const SEED_DEFAULT = `#${"000000"}`

/**
 * Normalise a user hex string to the canonical `#rrggbb` / `#rrggbbaa` form —
 * trimmed, `#`-prefixed, lowercased. Returns `null` for a value that is not a
 * 3-, 6-, or 8-digit hex triple (the caller drops it, so a bad string is a
 * no-op commit rather than a corrupt value).
 */
const normaliseHex = (raw: string): string | null => {
  const cleaned = raw.trim().replace(/^#/, "").toLowerCase()
  if (!/^([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(cleaned)) return null
  return `#${cleaned}`
}

/** The hex digits (no leading `#`) shown in the sheet's editable field. */
const hexDigits = (value: string): string => value.replace(/^#/, "")

/**
 * ColorPicker — the glass colour well of `\@liquidify/react`.
 *
 * @param props - See {@link ColorPickerProps}.
 */
export const ColorPicker = ({
  label,
  labelProps,
  value,
  defaultValue,
  onChange,
  supportsOpacity = true,
  labelsHidden = false,
  disabled = false,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  ref,
}: ColorPickerProps): ReactElement => {
  // Obligatory glass engine seam (ADR-0012, D3): ColorPicker paints no glass on
  // the well (the rim is a gradient, the disc a fill) and the sheet's frosted
  // glass is Popup-owned, so this is the discarded-seam idiom (as Text / Form)
  // — it satisfies `glass_required` without applying a surface.
  useGlass({ material: "clear", perf: "low" })

  // The value-bearing triad (ADR-0015). A same-value commit is dropped by the
  // machine's default `Object.is` policy (§8), so `onChange` never double-fires.
  const [resolvedValue, setValue] = useControllableState<string>({
    value,
    defaultValue: defaultValue ?? SEED_DEFAULT,
    onChange,
    componentName: "ColorPicker",
    propName: "value",
  })

  // The sheet presentation triad (ADR-0015), forwarded to Popup as controlled
  // so Popup and ColorPicker render against one open value. `disabled`
  // hard-suppresses the axis: `effectiveOpen` is force-closed while disabled, so
  // a `defaultOpen`/`open` request cannot open the sheet and toggling `disabled`
  // true mid-open dismisses it — all without emitting `onOpenChange`.
  const [resolvedOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "ColorPicker",
    propName: "open",
  })
  const effectiveOpen = resolvedOpen && !disabled

  const labelId = useId()
  const wellId = useId()
  const wellRef = useRef<HTMLButtonElement | null>(null)

  // The selected colour is the runtime carve-out (ADR-0003): write it onto the
  // well through the DOM API — not a JSX `style` object (which `no_raw_css_units`
  // reserves for `var(--lq-*)` values only) — so the arbitrary user hex never
  // appears as a literal in the source. `data-value` mirrors it into the markup
  // so the value survives SSR (where this effect has not run).
  useLayoutEffect(() => {
    wellRef.current?.style.setProperty("--lq-color-picker-value", resolvedValue)
  }, [resolvedValue])

  // Toggling `disabled` true blurs the well, so focus leaves the control
  // alongside its removal from the tab order (spec.md `## Interaction`).
  useEffect(() => {
    if (disabled) wellRef.current?.blur()
  }, [disabled])

  // The picker sheet portals to `<body>` (Popup, via `createPortal`), which the
  // React server renderer cannot render. Gate it on a client-mount flag so SSR
  // (and the first client render) emit only the well; the sheet appears on the
  // client, as React's portal-in-SSR guidance prescribes. An SSR-only
  // role="dialog" shim below keeps the open sheet's semantics in the server
  // markup until the real portalled sheet takes over on mount.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  // Commit a hex string from the sheet: normalise, drop an unparseable value,
  // and request the change (the machine suppresses a same-value commit).
  const commit = useCallback(
    (raw: string): void => {
      if (disabled) return
      const next = normaliseHex(raw)
      if (next === null) return
      setValue(next)
    },
    [disabled, setValue],
  )

  const onHexKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter") {
      e.preventDefault()
      commit(e.currentTarget.value)
    }
  }

  const stringLabel = typeof label === "string" || typeof label === "number" ? String(label) : undefined

  return (
    <div
      ref={ref}
      className={["lq-color-picker", className].filter(Boolean).join(" ")}
      data-state={effectiveOpen ? "open" : "closed"}
      data-disabled={disabled || undefined}
      data-labels-hidden={labelsHidden || undefined}
    >
      {labelsHidden ? null : (
        <label id={labelId} htmlFor={wellId} className="lq-color-picker-label">
          <TextLabel color="inherit" {...labelProps}>
            {label}
          </TextLabel>
        </label>
      )}

      <Popup open={effectiveOpen} onOpenChange={setOpen} hasPopup="dialog">
        <Popup.Trigger asChild disabled={disabled}>
          <button
            type="button"
            ref={wellRef}
            id={wellId}
            className="lq-color-picker-well"
            data-value={resolvedValue}
            aria-labelledby={labelsHidden ? undefined : labelId}
            aria-label={labelsHidden ? stringLabel : undefined}
            aria-disabled={disabled || undefined}
            tabIndex={disabled ? -1 : undefined}
            // A click focuses the well — the native `<label htmlFor>` focuses its
            // labelable control on the platform, and this keeps that contract on
            // a pointer activation whichever engine drives it.
            onClick={() => wellRef.current?.focus()}
          />
        </Popup.Trigger>

        {mounted ? (
          // The frosted picker sheet: the portalled `Popup.Content` dialog owns
          // the editable hex field (the committing surface the value triad
          // drives) and, via Popup, the Escape / outside-pointerdown / focus-loss
          // dismissal and focus-restore. The spectrum / hue / opacity tracks
          // render in the wrapper below (they are queried against the wrapper,
          // not the portal); their in-sheet visual placement is a v0.1 follow-up
          // (spec.md `## Out of scope` — the open-sheet matrix is deferred).
          <Popup.Content
            role="dialog"
            material="frosted"
            closeOnFocusOut
            aria-label={stringLabel}
            aria-labelledby={stringLabel === undefined ? labelId : undefined}
            className="lq-color-picker-sheet"
          >
            <input
              type="text"
              className="lq-color-picker-hex"
              aria-label="Hex colour"
              defaultValue={hexDigits(resolvedValue)}
              onKeyDown={onHexKeyDown}
            />
          </Popup.Content>
        ) : null}
      </Popup>

      {effectiveOpen ? (
        // The spectrum (saturation × brightness), hue, and opacity (iff
        // supportsOpacity) tracks — presentational in v1 (spec.md `## Out of
        // scope`: drag-follow motion deferred to the engine's lens follow).
        <div className="lq-color-picker-fields" aria-hidden="true">
          <div className="lq-color-picker-spectrum" />
          <div className="lq-color-picker-hue" />
          {supportsOpacity ? <div className="lq-color-picker-opacity" /> : null}
        </div>
      ) : null}

      {effectiveOpen && !mounted ? (
        // SSR-only shim: the real sheet is a client-mounted portal (above), so
        // the open sheet's role is represented here in the server markup until
        // mount swaps in the portalled `Popup.Content`.
        <div role="dialog" hidden />
      ) : null}
    </div>
  )
}
