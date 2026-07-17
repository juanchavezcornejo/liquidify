"use client"

/**
 * ColorPicker — the colour-selection control of the `\@liquidify/react` package
 * (LQ-725).
 *
 * PHASE-5 SCAFFOLD STUB — renders an inert wrapper `<div>` only: no well, no
 * conic rainbow rim, no picker sheet, no controlled-state wiring. It exists
 * solely so the failing-first spec suite (`color-picker.test.tsx`,
 * `color-picker.e2e.spec.ts`) has a real module to import and typecheck
 * against (`tdd_ordering`, ADR-0002 — the test file lands with or before the
 * implementation). The `/implement` phase replaces this body with the full
 * spec.md contract — see `spec.md` `## Anatomy` for the target shape (label
 * slot, `<button>` well with the fixed conic rim + colour disc, and the
 * frosted `Popup`-composed picker sheet) — without changing this file's
 * public export shape (`ColorPicker`, `ColorPickerProps`).
 *
 * @remarks
 * Spec: LQ-725 (`spec.md`, DRAFT — awaiting human sign-off). Do not add real
 * behaviour in this commit: the `tdd_ordering` pre-push gate requires this
 * stub and its test file to land in the same (or an earlier) commit than the
 * implementation that makes the suite green.
 */
import { useGlass } from "@liquidify/glass"
import type { ReactElement, ReactNode, Ref } from "react"
import type { ControlProps } from "../../liquid-component-props"
import type { LabelProps } from "../../shared/text-label"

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
 * ColorPicker — PHASE-5 SCAFFOLD STUB (LQ-725).
 *
 * Renders an inert wrapper `<div>` only — see the module-level remarks. The
 * `/implement` phase builds out the label row, the well (conic rim + colour
 * disc), and the `Popup`-composed picker sheet per `spec.md`.
 *
 * @param props - See {@link ColorPickerProps}.
 */
export const ColorPicker = ({ className, ref }: ColorPickerProps): ReactElement => {
  // The obligatory-glass engine seam (D3, ADR-0012) — a discarded call, same
  // idiom as Text/GroupBox/Form pre-migration: the stub renders no glass
  // surface yet, but the engine binding exists so `glass_required` is
  // satisfied from this first commit. The `/implement` phase moves this onto
  // the real frosted picker-sheet surface (spec.md `## Tokens`).
  useGlass({ material: "clear", perf: "low" })
  return (
    <div ref={ref} className={className}>
      {null}
    </div>
  )
}
