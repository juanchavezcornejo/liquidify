"use client"

import { useGlass } from "@liquidify/glass"
import { GlassMorphBoundary, useGlassMorphSurface } from "@liquidify/motion/react"
import { type AriaAttributes, type MouseEvent, type ReactElement, type ReactNode, useId, useMemo } from "react"
import type { LiquidTintValue, SizedControlProps, TintableControlProps } from "../../liquid-component-props"
import { ControlGroupContext, useControlGroup } from "../../shared/control-group-context"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import type { Size } from "../../sizing"

/** The control-size subset implemented by the group's Button children. */
export type ControlGroupSize = Extract<Size, "small" | "regular" | "large">

/** Props for a stateless group of related independent actions. */
export interface ControlGroupProps
  extends SizedControlProps<HTMLFieldSetElement>,
    TintableControlProps<HTMLFieldSetElement>,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby"> {
  /**
   * References the elements that name the group. A supplied reference takes precedence over the visible label.
   * @defaultValue - Visible group label without aria-label → label ID
   * - Otherwise → unset
   */
  "aria-labelledby"?: AriaAttributes["aria-labelledby"]
  /** Related controls, normally existing Button components. Each owns its onClick. */
  readonly children: ReactNode
  /** Visible group label; use aria-label for an unnamed visual surface.
   * @defaultValue undefined
   */
  readonly label?: ReactNode
  /** Typography overrides for a string or number label (ADR-0028).
   * @defaultValue undefined
   */
  readonly labelProps?: LabelProps
  /**
   * Default child size; an explicit child size wins.
   * @defaultValue - Nested group → enclosing group size
   * - Outermost group → "regular"
   */
  readonly size?: ControlGroupSize
  /**
   * Sets the accent inherited by child Buttons. Nested groups inherit an enclosing tint, and an explicit child tint takes precedence.
   * @defaultValue - Nested group → enclosing group tint
   * - Outermost group → child or system accent
   */
  readonly tint?: LiquidTintValue
  /** Disable the group. A disabled ancestor always wins over a child's false.
   * @defaultValue false
   */
  readonly disabled?: boolean
  /** Show decorative dividers between adjacent actions.
   * @defaultValue true
   */
  readonly separators?: boolean
  /** Use Button's prominent tint and enlarge the shared pill on hover/activation.
   * @defaultValue false
   */
  readonly prominent?: boolean
}

/**
 * ControlGroup — independent actions sharing one Liquid Glass capsule.
 *
 * Adapts SwiftUI ControlGroup with native fieldset semantics. Buttons retain
 * their callbacks, refs, keyboard behavior and individual disabled/loading
 * states. Size/tint and the plain button style are inherited defaults; explicit
 * child props win except that disabled ancestry cannot be overridden.
 *
 * @remarks
 * Stateless: no selection, onChange, or roving focus. The React 19 ref targets
 * the fieldset, and each enabled child remains a separate Tab stop. Native form
 * controls inherit fieldset disabling; arbitrary third-party non-form controls
 * must implement their own disabled semantics. Context also disables Button's
 * asChild links. The group label is descriptive, outside the action row.
 * Each capsule stays horizontal and does not collapse actions into an overflow menu.
 * For narrow placements, keep labels concise and split additional related
 * actions into separately named groups in a caller-owned wrapping row.
 * Check translated labels and enlarged text; never clip actions or focus rings.
 *
 * @example
 * ```tsx
 * <ControlGroup aria-label="History">
 *   <Button aria-label="Undo" onClick={undo}>Undo</Button>
 *   <Button aria-label="Redo" onClick={redo}>Redo</Button>
 * </ControlGroup>
 * ```
 */
export const ControlGroup = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const ControlGroup = ({
    children,
    label,
    labelProps,
    size: sizeProp,
    tint: tintProp,
    disabled: disabledProp = false,
    separators = true,
    prominent = false,
    className,
    ref,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
  }: ControlGroupProps): ReactElement => {
    const parent = useControlGroup()
    const size = sizeProp ?? parent?.size ?? "regular"
    const tint = tintProp ?? parent?.tint
    const disabled = disabledProp || (parent?.disabled ?? false)
    const environment = useMemo(() => ({ size, tint, disabled }), [size, tint, disabled])
    const labelId = useId()
    const hasLabel = label != null && label !== false && label !== true && label !== ""
    const { props: glassProps } = useGlass({ shape: "pill" })
    const morphRef = useGlassMorphSurface<HTMLDivElement>(undefined, prominent)

    const handleActivation = (event: MouseEvent<HTMLDivElement>) => {
      if (!prominent || disabled || event.defaultPrevented) return
      const action = (event.target as Element).closest(".lq-button")
      const surface = event.currentTarget
      if (
        !action ||
        action.closest(".lq-control-group-surface") !== surface ||
        action.matches(':disabled, [data-disabled], [aria-busy="true"]')
      )
        return
      surface.removeAttribute("data-pop")
      surface.getBoundingClientRect()
      surface.setAttribute("data-pop", "")
    }

    return (
      <ControlGroupContext.Provider value={environment}>
        <fieldset
          ref={ref}
          className={["lq-control-group", className].filter(Boolean).join(" ")}
          disabled={disabled}
          data-disabled={disabled || undefined}
          data-size={size}
          data-tint={tint}
          data-prominent={prominent || undefined}
          data-separators={separators}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby ?? (hasLabel && ariaLabel === undefined ? labelId : undefined)}
          aria-describedby={ariaDescribedby}
        >
          {hasLabel ? (
            <div id={labelId} className="lq-control-group-label">
              <TextLabel variant="subheadline" color="secondary" {...labelProps}>
                {label}
              </TextLabel>
            </div>
          ) : null}
          {/* Descendant Buttons own activation; bubbling only adds shared visual feedback. */}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: Native Button keyboard clicks bubble through this surface. */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: Visual feedback only; this is not an extra action or focus target. */}
          <div
            {...glassProps}
            ref={morphRef}
            onClick={handleActivation}
            className={["lq-control-group-surface", glassProps.className].filter(Boolean).join(" ")}
          >
            <GlassMorphBoundary>{children}</GlassMorphBoundary>
          </div>
        </fieldset>
      </ControlGroupContext.Provider>
    )
  }
  ControlGroup.displayName = "ControlGroup"
  return ControlGroup
})()
