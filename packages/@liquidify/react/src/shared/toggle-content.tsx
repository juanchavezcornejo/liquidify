"use client"

import type { ReactNode, Ref } from "react"
import { CheckboxFace } from "./checkbox-face"
import { PressableContent } from "./pressable-surface"
import { type LabelProps, TextLabel } from "./text-label"
import { Thumb } from "./thumb"
import { Track } from "./track"

interface ToggleContentProps {
  readonly checkbox: boolean
  readonly state: "mixed" | "on" | "off"
  readonly labelProps?: LabelProps
  readonly variant: "switch" | "checkbox" | "button"
  readonly children?: ReactNode
  readonly thumbRef: Ref<HTMLDivElement>
}

/** Existing checkbox or track anatomy; this helper adds no wrapping DOM. */
export function ToggleContent({ checkbox, state, labelProps, variant, children, thumbRef }: ToggleContentProps) {
  return checkbox ? (
    // Checkbox anatomy (spec ## Anatomy): leading box + state glyph, then the
    // trailing label. No thumb / no liquid-lens — the Track/Thumb are absent.
    <CheckboxFace state={state} labelProps={labelProps}>
      {children}
    </CheckboxFace>
  ) : (
    <>
      {/* button variant: render the visible label content (icon/text/icon+text)
              inside the pill capsule. The thumb is still in the DOM for engine
              binding but is hidden via CSS — the capsule fill IS the visual. */}
      {variant === "button" && children !== undefined ? (
        <PressableContent className="lq-toggle-btn-label">
          <TextLabel variant="body" color="inherit" {...labelProps}>
            {children}
          </TextLabel>
        </PressableContent>
      ) : null}
      <Track className="lq-toggle-indicator-track">
        <Thumb ref={thumbRef} className="lq-toggle-thumb" coatClassName="lq-toggle-coat" />
      </Track>
    </>
  )
}
