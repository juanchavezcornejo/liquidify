"use client"

/**
 * TextEditor — the glass long-form text-editing region of `@liquidify/react`.
 *
 * The web analogue of SwiftUI `TextEditor(text:)` with
 * `.glassEffect(in: .rect(cornerRadius: 18))`, rendering Apple's Liquid Glass
 * material via the CSS/SVG glass engine (ADR-0009). Unlike `TextField`,
 * TextEditor is **always** multiline, carries no style-variant family, and
 * has no `secure` / `pattern` masking — see spec.md for the full anatomy.
 *
 * @remarks
 * Spec: LQ-736. The DOM root is a wrapper `<div data-component="text-editor">`
 * that is not interactive itself; inside it a `GlassPrimitive material="regular"`
 * shell wraps the native `<textarea>` — always a `<textarea>`, there is no
 * `<input>` path and no `multiline` discriminant. Geometry, colour, and state
 * resolve entirely through `var(--lq-*)` tokens via `data-*` attribute selectors
 * in `styles.css` (ADR-0003); the panel corner radius is the new `--lq-radius-18`
 * token. Controlled/uncontrolled per ADR-0015 via the shared `useTextSurface`
 * machine; `:focus-visible` ring on the inner element; disabled via the native
 * `disabled` attribute.
 *
 * Six open spec design questions were resolved by orchestrator autonomous
 * sign-off (2026-07-16, iOS-faithful-first / library-consistency-second —
 * see spec.md "Resolved design questions"): `placeholder` is adopted, a new
 * `--lq-radius-18` token closes the corner-radius gap, `tint` is inherited from
 * the TextField surface (`TintableControlProps`), no disabled-dim step is
 * applied, and TextEditor stands as a standalone component sharing TextField's
 * non-DOM internals via `src/shared/text-surface.ts` (**Resolved Q6** — the
 * extraction happened).
 *
 * Q2 (height) is **superseded**: the original fixed `rows` count is replaced by
 * TextField's `sizing` + `lineLimit` vocabulary, so the two text surfaces share
 * one height contract instead of disagreeing on it. `sizing="fixed"` with
 * `lineLimit.min = 6` is the default and reproduces the pinned iOS render
 * exactly; `"relative"` and `"content"` opt into growth. The web-only
 * `resizable` affordance is new and off by default.
 *
 * @example
 * ```tsx
 * <TextEditor aria-label="Notes" defaultValue="Draft…" onChange={setNotes} />
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import { type AriaAttributes, type ReactElement, useRef } from "react"
import type { TintableControlProps } from "../../liquid-component-props"
import { type LineLimit, type LineLimitBounds, sanitizeLineLimit } from "../../shared/line-limit"
import { type TextInputMode, type TextSurfaceProps, useTextSurface } from "../../shared/text-surface"
import { useRowBounds } from "../../shared/use-row-bounds"

export type { LiquidColor, LiquidTintValue, TintableControlProps } from "../../liquid-component-props"
export type { LineLimit } from "../../shared/line-limit"

/** A native `inputmode` token accepted by the underlying `<textarea>`. */
export type TextEditorInputMode = TextInputMode

/**
 * Height behaviour of the editing region — the same three-mode vocabulary
 * TextField's multiline branch speaks, so a caller who has learned one has
 * learned the other.
 *
 * - `"fixed"` — locked to `lineLimit.min` rows; content scrolls (the default,
 *   and the iOS-faithful one: the demo pins the region's height).
 * - `"relative"` — grows from `lineLimit.min` to `lineLimit.max` rows, then
 *   scrolls.
 * - `"content"` — grows to fit ALL content, uncapped.
 */
export type TextEditorSizing = "fixed" | "relative" | "content"

/**
 * Whether the reader may drag the editing region taller — a web-native
 * affordance with no SwiftUI analogue, so it is off by default and the
 * authentic Apple render is what an undecorated `<TextEditor>` produces.
 */
export type TextEditorResizable = "none" | "vertical"

/**
 * Props for {@link TextEditor} — a single flat interface (no discriminated
 * union: there is no single-line branch to narrow against).
 *
 * @remarks
 * The controlled value triad, the native form passthroughs, and the a11y set
 * are inherited from {@link TextSurfaceProps} — the glass text-surface
 * foundation TextEditor shares with TextField (**Resolved Q6** — the shared
 * `src/shared/` extraction). {@link TintableControlProps} is named alongside so
 * `className` and the caret/selection `tint` axis (**Resolved Q4**) stay one
 * resolution hop from this interface. Never `SizedControlProps` — see spec.md
 * ## Sizes.
 */
export interface TextEditorProps
  extends TextSurfaceProps<HTMLTextAreaElement>,
    Omit<TintableControlProps, "ref">,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "aria-errormessage"> {
  /**
   * Height behaviour of the region (**Q2 SUPERSEDED** — the editor adopts
   * TextField's multiline height vocabulary rather than a bare `rows` count,
   * so the two surfaces cannot disagree on what a row range means). Resolved
   * via `data-sizing` in CSS.
   *
   * @defaultValue `"fixed"`
   */
  readonly sizing?: TextEditorSizing

  /**
   * Row-range bound. `lineLimit.min` is the region's initial height and drives
   * the native `rows` attribute; `lineLimit.max` caps growth under
   * `sizing="relative"` and is inert under the other two modes. See
   * {@link LineLimit} for the sanitisation policy applied at render time.
   *
   * @defaultValue `{ min: 6, max: 12 }`
   */
  readonly lineLimit?: LineLimit

  /**
   * Whether the reader may drag the region taller. `"vertical"` exposes the
   * native resize handle; the inline axis is never resizable, so the region can
   * never break the enclosing layout's width.
   *
   * Precedence, deliberately documented rather than silently enforced: where
   * the browser supports `field-sizing: content` the UA's auto-sizing wins
   * under `sizing="relative"` / `"content"`, which makes the handle inert or
   * puts it in tension with the `lineLimit.max` cap; and a reader's drag writes
   * an inline height that may exceed that cap. The handle is therefore most
   * meaningful with `sizing="fixed"`. It is not gated on the sizing mode — a
   * prop that silently no-ops under three of four values is worse than a
   * documented precedence rule.
   *
   * @defaultValue `"none"`
   */
  readonly resizable?: TextEditorResizable
}

/** The editor's row-range default — a document region, not a two-line form field. */
const DEFAULT_LINE_LIMIT: LineLimitBounds = { min: 6, max: 12 }

/**
 * TextEditor — the glass long-form text-editing region of `@liquidify/react`.
 *
 * Renders a `<div data-component="text-editor">` wrapper (not interactive)
 * around a `GlassPrimitive material="regular"` shell holding the native
 * `<textarea>` — always a `<textarea>`, no `<input>` path. `ref` forwards to
 * that native element directly (charter §4). Controlled or uncontrolled per
 * ADR-0015 (via the shared `useTextSurface` machine); `:focus-visible` ring on
 * the inner element; disabled via the native `disabled` attribute.
 *
 * @param props - See {@link TextEditorProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). No inline `style` — the glass surface is
 *   owned by `GlassPrimitive`; the wrapper is plain.
 * - No `useLiquidLens` — TextEditor has no draggable thumb (out of scope).
 * - `asChild` is not on the public surface (P0.B6 truthful-base rule).
 *
 * @example
 * ```tsx
 * <TextEditor
 *   aria-label="Notes"
 *   placeholder="Start writing…"
 *   value={notes}
 *   onChange={setNotes}
 *   tint="blue"
 * />
 * ```
 */
export const TextEditor = ({
  sizing = "fixed",
  lineLimit,
  resizable = "none",
  disabled = false,
  tint = "blue",
  className,
  ...rest
}: TextEditorProps): ReactElement => {
  // The shared glass text-surface machine (audit §6.1 / §16.3): the controlled
  // triad, the generated-id fallback, the `aria-invalid` precedence rule, the
  // disabled/read-only hard suppression, and the merged ref all resolve there,
  // so the editor and the field can never drift apart on them.
  const surface = useTextSurface<HTMLTextAreaElement>({
    ...rest,
    disabled,
    componentName: "TextEditor",
    inputClassName: "lq-text-editor-input",
  })

  // Row bounds are runtime numbers from props, not design tokens, so they reach
  // CSS as custom properties on the wrapper rather than static rules (ADR-0003).
  // Unlike TextField the editor is always multiline, so they are never removed.
  const rootElRef = useRef<HTMLDivElement>(null)
  const bounds = sanitizeLineLimit(lineLimit, DEFAULT_LINE_LIMIT, "TextEditor")
  useRowBounds(rootElRef, "--lq-text-editor-rows", bounds)

  return (
    <div
      ref={rootElRef}
      data-component="text-editor"
      data-state="idle"
      data-sizing={sizing}
      data-resizable={resizable}
      data-disabled={disabled || undefined}
      data-tint={tint}
      className={["lq-text-editor", className].filter(Boolean).join(" ")}
    >
      <GlassPrimitive as="div" material="regular" className="lq-text-editor-shell">
        <textarea {...surface.nativeProps} rows={bounds.min} />
      </GlassPrimitive>
    </div>
  )
}
