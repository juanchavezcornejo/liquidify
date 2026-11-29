"use client"

/**
 * Form / Section — the grouped-settings layout pair of the `\@liquidify/react`
 * package.
 *
 * The web analogue of SwiftUI `Form` (with `.formStyle(.grouped)`) and its
 * `Section` child: a vertical stack of titled, opaque row-group cards — the
 * "Profile" / "Preferences" shape of a settings screen. This one folder ships
 * **two distinct public components**, because their anatomies are genuinely
 * different (spec `## Anatomy`): `Form` owns the vertical `Section` stack and
 * the inter-section gap; `Section` owns its own
 * opaque inset card, its header (above, headline/secondary)/footer (below,
 * caption/secondary) typography, and its auto-inserted internal row
 * separators. `Section` is exported standalone **and** re-attached as
 * `Form.Section` for call-site discoverability, mirroring the SwiftUI
 * `Form { Section("Profile") { … } }` composition.
 *
 * Both components are **purely presentational, non-interactive layout
 * containers**: neither has a value, a runtime state machine, or a gesture of
 * its own — each is a pure function of its props, re-evaluated every render,
 * mirroring {@link GroupBox}/`LabeledContent`'s posture. All observable motion
 * and interaction on a Form screen (a `Picker`'s menu popover, a `Toggle`'s
 * knob slide, a `Slider`'s thumb drag) belongs entirely to the row controls
 * composed into `children`.
 *
 * The headline boundary finding (spec `## Purpose`): `Form`/`Section` are
 * **not** built by reusing `GroupBox` as a component, even though the two
 * share a visual family — a `GroupBox`'s label lives *inside* its card; a
 * `Section`'s header lives *outside/above* its card, and only `Section`
 * carries a footer and auto-inserted internal row separators. What the two
 * genuinely share is the opaque card *fill* + *corner-radius* treatment,
 * captured at the token/CSS layer (`--lq-color-bg-secondary`, `--lq-radius-14`),
 * never as a shared component.
 *
 * @remarks
 * Form is a layout group, not a native `<form>`: it owns no submit, reset,
 * validation, or field serialization behavior. Applications own those flows.
 * TextField/TextEditor can expose native field names and constraints; Picker's
 * private radio names are implementation details, not a serialization API.
 *
 * Spec: LQ-tbd. Geometry and colour resolve entirely through `var(--lq-*)`
 * tokens via plain element/class selectors in `styles.css`; no raw units live
 * in source (ADR-0003). `title`/`header` and `footer` route through the shared
 * `TextLabel` guard (ADR-0028): a bare `string` is wrapped in the internal
 * `Text` (header: `variant="headline"` `color="secondary"`; footer:
 * `variant="caption"` `color="secondary"`), while any other `ReactNode` passes
 * through unwrapped so the caller keeps ownership of its own typography.
 *
 * @example
 * ```tsx
 * <Form>
 *   <Section title="Profile">
 *     <LabeledContent label="Name" value="Ada Lovelace" />
 *     <Picker items={themeItems} aria-label="Theme" />
 *   </Section>
 *   <Section header="Preferences" footer="Applies to this device only.">
 *     <Toggle aria-label="Notifications" />
 *     <Slider aria-label="Volume" />
 *   </Section>
 * </Form>
 * ```
 */
import { useGlass } from "@liquidify/glass"
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode, useId } from "react"
import type { ControlProps } from "../../liquid-component-props"
import { Card } from "../../shared/card"
import { useForwardedRef } from "../../shared/merge-refs"
import type { LabelProps } from "../../shared/text-label"
import { TextLabel } from "../../shared/text-label"

/**
 * Merge a caller-supplied space-separated IDREFs string with `Form`'s own
 * injected id (charter audit §7 A, High): the caller's value is preserved
 * verbatim and kept first, the injected id is appended only when present and
 * not already listed. Never overwrites — the fix for the auto-wiring
 * `cloneElement` clobber this migration removes.
 */
const mergeIdRefs = (caller: string | undefined, injected: string | undefined): string | undefined => {
  if (!injected) return caller
  if (!caller) return injected
  const ids = caller.split(/\s+/).filter(Boolean)
  return ids.includes(injected) ? caller : `${caller} ${injected}`
}

export type { ControlProps } from "../../liquid-component-props"
export type { LabelProps } from "../../shared/text-label"

/**
 * Props for the {@link Form} component.
 *
 * Extends `ControlProps<HTMLDivElement>` (ADR-0023, charter §4) — a
 * plain presentational base, so no `material`/`perf`, no `tint`, and no
 * `size`: `Form` has no tint surface and is not sizable. `ref` targets the
 * rendered `role="group"` root `<div>`.
 *
 * @remarks
 * No controlled triad (ADR-0015/0017): `Form` holds no value/state of its
 * own, so `children` is one-directional display content, not a
 * controlled/uncontrolled pair.
 */
export interface FormProps extends ControlProps<HTMLDivElement> {
  /**
   * The Section stack (SwiftUI `Form(content:)` `{ … }` content closure).
   *
   * children role: `items` (charter §8) — {@link Section} / {@link Form.Body} /
   * {@link Form.Header} / {@link Form.Footer} are the only documented direct
   * slots. Strict, but non-destructive: any other direct child — including a
   * `Fragment` wrapping otherwise-valid slots, which `Children.toArray` does
   * NOT unwrap, mirroring `SegmentedControl`'s identical Fragment posture — is
   * a dev-mode `console.error` and still renders verbatim (pass-through —
   * `Form` never filters, unlike `SegmentedControl`'s `.Item`-only filtering)
   * so a production build never throws or drops content. Spread `Section`/
   * `Form.Body`/`Form.Header`/`Form.Footer` as direct top-level children
   * rather than wrapping them in a `Fragment`.
   */
  readonly children: ReactNode
}

/**
 * Props for the {@link Section} component.
 *
 * Extends `ControlProps<HTMLDivElement>` (ADR-0023, charter §4) — a
 * plain presentational base, so no `material`/`perf`, no `tint`, and no
 * `size`: `Section` has no tint surface and is not sizable. `ref` targets the
 * outer `.lq-section` wrapper `<div>`, which contains the header, card and
 * footer. The inner `.lq-section-card` owns `role="group"`.
 *
 * @remarks
 * No controlled triad (ADR-0015/0017): `Section` holds no value/state of its
 * own — `title`/`header`/`footer`/`children` are one-directional display
 * content, not a controlled/uncontrolled pair.
 */
export interface SectionProps extends ControlProps<HTMLDivElement> {
  /**
   * The card's title, as a plain string (SwiftUI `Section(_ titleKey:, content:)`
   * — `Section("Profile") { … }`). Routes through the `TextLabel` guard into
   * the header `Text` (`variant="headline"`, `color="secondary"`). Mutually
   * exclusive convenience for {@link SectionProps.header} — `header`
   * supersedes `title` when both are supplied.
   */
  readonly title?: string

  /**
   * The card's header, as arbitrary content (SwiftUI
   * `Section(content:header:footer:)`). A bare `string` routes through
   * `TextLabel` (same typography as {@link SectionProps.title}); any other
   * `ReactNode` passes through unwrapped so the caller keeps ownership of its
   * own typography. Supersedes `title` when both are supplied. Omitted
   * entirely renders no header region and no `aria-labelledby` — an
   * intentionally unnamed group.
   */
  readonly header?: ReactNode

  /**
   * The card's footer, as arbitrary content (SwiftUI
   * `Section(content:header:footer:)`). A bare `string` routes through
   * `TextLabel` into the footer `Text` (`variant="caption"`,
   * `color="secondary"`); any other `ReactNode` passes through unwrapped.
   * Omitted entirely renders no footer region and no `aria-describedby`.
   */
  readonly footer?: ReactNode

  /**
   * Per-instance typography override for a `string` {@link SectionProps.title}
   * or {@link SectionProps.header}, forwarded to the header's internal `Text`
   * (ADR-0028). Token-backed axes only; ignored when the header resolves to a
   * `ReactNode` — the caller already owns that typography. Does not affect
   * the footer's typography.
   */
  readonly labelProps?: LabelProps

  /**
   * The row controls (SwiftUI `{ … }` content closure). `Section`
   * auto-inserts a hairline separator between nonempty direct children — none
   * above the first row or below the last. Null, undefined, boolean and empty
   * string children do not create rows; Fragments remain direct child slots.
   *
   * children role: `content` (charter §8) — free-form row content, rendered
   * as-is.
   */
  readonly children: ReactNode
}

/**
 * Section — the opaque inset row-group card of `\@liquidify/react`.
 *
 * Renders, in fixed vertical order: an optional header region above the
 * card (present only when `title`/`header` is supplied), the opaque inset
 * card itself (`<div role="group" class="lq-section-card">`, `--lq-radius-14`
 * / `--lq-color-bg-secondary` — the same token pair `GroupBox` uses) wrapping
 * `children` with auto-inserted hairline separators between direct children,
 * and an optional footer region below the card (present only when `footer`
 * is supplied). There is no moving element and no glass surface — `Section`
 * is static, like `GroupBox`/`LabeledContent`.
 *
 * @param props - See {@link SectionProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003).
 * - The {@link useGlass} call is the obligatory-glass engine seam (ADR-0012
 *   D3), called every render; its returned props are never applied — the
 *   card always paints the opaque grouped-background fill via CSS instead.
 * - No `tabIndex`: `Section` is never part of the tab sequence; any focusable
 *   row control inside `children` is reached in natural DOM order.
 *
 * @example
 * ```tsx
 * <Section title="Profile">
 *   <LabeledContent label="Name" value="Ada Lovelace" />
 *   <Picker items={themeItems} aria-label="Theme" />
 * </Section>
 * ```
 */
export const Section = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const Section = ({
    title,
    header,
    footer,
    labelProps,
    children,
    className,
    ref: forwardedRef,
  }: SectionProps): ReactElement => {
    // Engine seam (D3 / glass_required): called every render, but Section
    // never applies the returned props — the opaque fill is a flat
    // token-driven CSS background, not a glass surface (spec ## Anatomy /
    // ## Glass).
    useGlass({ material: "clear", perf: "low" })

    const [, setRef] = useForwardedRef<HTMLDivElement>(forwardedRef)

    const headerId = useId()
    const footerId = useId()

    // `header` supersedes `title` when both are given (spec ## Variants).
    const resolvedHeader = header ?? title
    const hasHeader = resolvedHeader !== undefined
    const hasFooter = footer !== undefined

    return (
      <div ref={setRef} className={["lq-section", className].filter(Boolean).join(" ")}>
        {hasHeader ? (
          <div id={headerId} className="lq-section-header">
            <TextLabel variant="headline" color="secondary" {...labelProps}>
              {resolvedHeader}
            </TextLabel>
          </div>
        ) : null}
        {/* The opaque inset card + its auto-inserted hairline row separators are
          the shared {@link Card} primitive; Section only adds the surrounding
          header/footer regions and the aria wiring onto the card. */}
        <Card
          className="lq-section-card"
          aria-labelledby={hasHeader ? headerId : undefined}
          aria-describedby={hasFooter ? footerId : undefined}
        >
          {children}
        </Card>
        {hasFooter ? (
          <div id={footerId} className="lq-section-footer">
            <TextLabel variant="caption" color="secondary">
              {footer}
            </TextLabel>
          </div>
        ) : null}
      </div>
    )
  }
  Section.displayName = "Section"
  return Section
})()

/**
 * Form — the grouped page-level stack of `\@liquidify/react`.
 *
 * Renders a single non-interactive `<div role="group" class="lq-form">`
 * containing `children` (typically {@link Section}s) stacked vertically with
 * a uniform inter-child gap. The root is always transparent — the host
 * backdrop shows through the inter-section gaps. `Form` draws no card and no
 * separator of its own — that is entirely `Section`'s responsibility. There
 * is no moving element and no glass surface — `Form` is static, like
 * `GroupBox`/`LabeledContent`.
 *
 * Exposed as a compound component: the callable root plus the
 * {@link Section} accessor (`Form.Section`), the exact same component as the
 * standalone `Section` export, re-attached purely for call-site
 * discoverability.
 *
 * @param props - See {@link FormProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003).
 * - The {@link useGlass} call is the obligatory-glass engine seam (ADR-0012
 *   D3), called every render; its returned props are never applied.
 * - No `tabIndex`: `Form` is never part of the tab sequence.
 * - Not a native `<form>` element: `Form` is a layout grouping for a settings
 *   screen, not an HTML submission form — there is nothing to submit, no
 *   `action`, no `method` (spec ## Accessibility).
 *
 * @example
 * ```tsx
 * <Form>
 *   <Form.Section title="Profile">
 *     <LabeledContent label="Name" value="Ada Lovelace" />
 *   </Form.Section>
 * </Form>
 * ```
 */
const FormRoot = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const FormRoot = ({ children, className, ref: forwardedRef }: FormProps): ReactElement => {
    // Engine seam (D3 / glass_required): called every render, but FormRoot
    // never applies the returned props — Form paints no glass surface (spec
    // ## Anatomy / ## Glass).
    useGlass({ material: "clear", perf: "low" })

    const [, setRef] = useForwardedRef<HTMLDivElement>(forwardedRef)

    const baseId = useId()

    const items = Children.toArray(children)
    const typeOf = (node: ReactNode): unknown => (isValidElement(node) ? node.type : undefined)

    // Strict direct-slot children (children role `items`, charter §8): only
    // Section / Form.Body / Form.Header / Form.Footer are documented slots.
    // Diagnostic-only, never a filter — a non-slot child still renders
    // verbatim below (spec ## Anatomy "Bare non-slot rows"); the dev-mode
    // console.error is read at call time so test spies stay observable
    // (mirrors SegmentedControl's fragment/wrapper diagnostic, audit §7).
    if (process.env.NODE_ENV !== "production") {
      const isFormSlot = (node: ReactNode): boolean => {
        const kind = typeOf(node)
        return kind === Section || kind === Body || kind === Header || kind === Footer
      }
      if (items.some((item) => !isFormSlot(item))) {
        const { error: reportNonSlotChild } = console
        reportNonSlotChild(
          "[Form] `children` should be `Section` / `Form.Body` / `Form.Header` / `Form.Footer` elements only — " +
            "other direct children still render, but are not part of the documented `items` contract.",
        )
      }
    }

    // Auto-associate composable Form.Header / Form.Footer with the Body they
    // bracket (spec ## Accessibility): a Header immediately before a Body names
    // it (aria-labelledby), a Footer immediately after describes it
    // (aria-describedby). Ids are derived from a single stable useId() suffixed
    // by child index, so they stay stable across renders — UNLESS the Header/
    // Footer itself carries a caller-supplied `id`, which is preserved and used
    // as the wiring target instead of a generated one (never clobbered, audit
    // §7 A). A caller-supplied Body `aria-labelledby`/`aria-describedby` is
    // preserved and MERGED with the injected id (caller's IDREFs first, the
    // injected id space-appended and deduped) rather than overwritten. Non-
    // Header/Footer/Body children pass through untouched.
    const idFor = (node: ReactNode, index: number): string =>
      typeOf(node) === Header ? `${baseId}-h${index}` : `${baseId}-f${index}`
    const resolvedIds = items.map((node, index) => {
      const kind = typeOf(node)
      if (kind !== Header && kind !== Footer) return undefined
      const callerId = (node as ReactElement<FormHeaderProps>).props.id
      return callerId ?? idFor(node, index)
    })
    const wired = items.map((node, index) => {
      const kind = typeOf(node)
      if (kind === Header || kind === Footer) {
        const element = node as ReactElement<FormHeaderProps>
        return element.props.id ? node : cloneElement(element, { id: resolvedIds[index] })
      }
      if (kind === Body) {
        const element = node as ReactElement<FormBodyProps>
        const injectedLabelledby = typeOf(items[index - 1]) === Header ? resolvedIds[index - 1] : undefined
        const injectedDescribedby = typeOf(items[index + 1]) === Footer ? resolvedIds[index + 1] : undefined
        const labelledby = mergeIdRefs(element.props["aria-labelledby"], injectedLabelledby)
        const describedby = mergeIdRefs(element.props["aria-describedby"], injectedDescribedby)
        const unchanged =
          labelledby === element.props["aria-labelledby"] && describedby === element.props["aria-describedby"]
        if (unchanged) return node
        return cloneElement(element, {
          "aria-labelledby": labelledby,
          "aria-describedby": describedby,
        })
      }
      return node
    })

    return (
      // biome-ignore lint/a11y/useSemanticElements: SwiftUI Form is a settings-screen layout grouping, not an HTML submission form — rendering a native <form> would incorrectly imply submit semantics this component never provides (spec ## Accessibility). role="group" on a plain <div> is the correct WAI-ARIA primitive here.
      <div ref={setRef} role="group" className={["lq-form", className].filter(Boolean).join(" ")}>
        {wired}
      </div>
    )
  }
  FormRoot.displayName = "Form"
  return FormRoot
})()

/**
 * Props for the {@link Form.Body} component.
 *
 * Extends `ControlProps<HTMLDivElement>` (ADR-0023, charter §4) — a
 * plain presentational base, so no `material`/`perf`, no `tint`, and no
 * `size`. `ref` targets the rendered `role="group"` card `<div>`.
 */
export interface FormBodyProps extends ControlProps<HTMLDivElement> {
  /**
   * The row content. `Body` accepts arbitrary children and auto-inserts a
   * hairline separator between every direct child but the first — the same
   * rule as {@link Section}. Rows are typically {@link LabeledContent}s but any
   * node is accepted.
   *
   * children role: `content` (charter §8) — free-form row content, rendered
   * as-is.
   */
  readonly children: ReactNode

  /**
   * Accessible-name wiring. A caller-supplied value is preserved verbatim; if
   * a {@link Form.Header} also sits immediately before this `Body` as a
   * sibling `Form` child, `Form` MERGES its injected header id into this
   * value (caller's IDREFs first, the header id space-appended and deduped)
   * rather than overwriting it (spec ## Accessibility, audit §7 A High). A
   * standalone `Body` with neither a caller value nor an adjacent `Header` is
   * an intentionally unnamed group.
   */
  readonly "aria-labelledby"?: string

  /**
   * Accessible-description wiring — same caller-preserved, `Form`-merged
   * posture as `aria-labelledby` above, but for an adjacent {@link Form.Footer}.
   */
  readonly "aria-describedby"?: string
}

/**
 * Form.Body — the header/footer-less opaque row-group card of `Form`.
 *
 * The chrome-lite sibling of {@link Section}: it paints the same opaque inset
 * card (`--lq-color-bg-secondary` / `--lq-radius-14`) and auto-inserts the same
 * hairline {@link Divider} between every direct child but the first, but carries
 * no header, no footer, no title, and no `aria-labelledby`/`aria-describedby` —
 * an intentionally unnamed group for callers who want only the fill + separators
 * + rows (typically {@link LabeledContent}s).
 *
 * @param props - See {@link FormBodyProps}.
 *
 * @remarks
 * - Styling tokens-only (ADR-0003).
 * - The {@link useGlass} call is the obligatory-glass engine seam (ADR-0012
 *   D3), called every render; its returned props are never applied — the card
 *   paints a flat token-driven fill, exactly like {@link Section}'s card.
 * - No `tabIndex`: never part of the tab sequence.
 */
const Body = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const Body = ({
    children,
    className,
    ref: forwardedRef,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
  }: FormBodyProps): ReactElement => {
    // Engine seam (D3 / glass_required): called every render, returned props
    // never applied — the opaque fill is a flat token-driven CSS background, not
    // a glass surface (mirrors Section).
    useGlass({ material: "clear", perf: "low" })

    // The opaque inset card + auto-inserted hairline row separators are the
    // shared {@link Card} primitive; Form.Body is Card with no header/footer
    // region and the `lq-form-body` scoping class (spec ## Anatomy).
    return (
      <Card
        // Card's own ref prop is typed Ref<HTMLElement> (widened for every
        // caller, see shared/card.tsx); Form.Body's public ref narrows to
        // Ref<HTMLDivElement> (charter §4) and Card always renders a <div>, so
        // the widen-back-out cast here is sound — the same posture Card takes
        // internally for its own SolidPrimitive ref.
        ref={forwardedRef as React.Ref<HTMLElement>}
        className={["lq-form-body", className].filter(Boolean).join(" ")}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
      >
        {children}
      </Card>
    )
  }
  Body.displayName = "Form.Body"
  return Body
})()

/**
 * Props for the {@link Form.Header} / {@link Form.Footer} components.
 *
 * Extends `ControlProps<HTMLDivElement>` (ADR-0023, charter §4) — a
 * plain presentational base. `ref` targets the rendered `<div>`.
 */
export interface FormHeaderProps extends ControlProps<HTMLDivElement> {
  /**
   * The header/footer content. A bare `string` routes through the shared
   * `TextLabel` guard (ADR-0028) into the region's internal `Text` — `Header`
   * as `variant="headline"` `color="secondary"`, `Footer` as `variant="caption"`
   * `color="secondary"`, mirroring {@link Section}. Any other `ReactNode` passes
   * through unwrapped so the caller keeps ownership of its own typography.
   *
   * children role: `label` (charter §8) — routed through `TextLabel`.
   */
  readonly children: ReactNode

  /**
   * Per-instance typography override for a `string` child, forwarded to the
   * region's internal `Text` (ADR-0028). Token-backed axes only; ignored when
   * the child is a `ReactNode` — the caller already owns that typography.
   */
  readonly labelProps?: LabelProps

  /**
   * The region's DOM `id`. When omitted, {@link Form} generates one and wires
   * the adjacent {@link Form.Body}'s `aria-labelledby`/`aria-describedby` to
   * it (spec ## Accessibility). A caller-supplied `id` is preserved verbatim —
   * never overwritten — and becomes the wiring target instead (audit §7 A).
   */
  readonly id?: string
}

/**
 * Form.Header — a standalone, composable section header for a {@link Form}.
 *
 * The composition counterpart to {@link Section}'s `title`/`header` prop: place
 * it immediately before a {@link Form.Body} and `Form` auto-wires the Body's
 * `aria-labelledby` to this region's `id` (spec ## Accessibility). Renders
 * `<div class="lq-form-header">` with the same headline/secondary typography as
 * a `Section` header.
 *
 * @param props - See {@link FormHeaderProps}.
 */
const Header = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const Header = ({ children, labelProps, className, id, ref: forwardedRef }: FormHeaderProps): ReactElement => {
    const [, setRef] = useForwardedRef<HTMLDivElement>(forwardedRef)

    return (
      <div ref={setRef} id={id} className={["lq-form-header", className].filter(Boolean).join(" ")}>
        <TextLabel variant="headline" color="secondary" {...labelProps}>
          {children}
        </TextLabel>
      </div>
    )
  }
  Header.displayName = "Form.Header"
  return Header
})()

/**
 * Form.Footer — a standalone, composable section footer for a {@link Form}.
 *
 * The composition counterpart to {@link Section}'s `footer` prop: place it
 * immediately after a {@link Form.Body} and `Form` auto-wires the Body's
 * `aria-describedby` to this region's `id`. Renders `<div class="lq-form-footer">`
 * with the same caption/secondary typography as a `Section` footer.
 *
 * @param props - See {@link FormHeaderProps}.
 */
const Footer = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const Footer = ({ children, labelProps, className, id, ref: forwardedRef }: FormHeaderProps): ReactElement => {
    const [, setRef] = useForwardedRef<HTMLDivElement>(forwardedRef)

    return (
      <div ref={setRef} id={id} className={["lq-form-footer", className].filter(Boolean).join(" ")}>
        <TextLabel variant="caption" color="secondary" {...labelProps}>
          {children}
        </TextLabel>
      </div>
    )
  }
  Footer.displayName = "Form.Footer"
  return Footer
})()

export const Form = /* @__PURE__ */ Object.assign(FormRoot, { Section, Body, Header, Footer })
