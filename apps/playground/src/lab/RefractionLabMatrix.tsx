/**
 * Refraction Lab subject matrix (LQ-424).
 *
 * Variant rows × border-radius columns of the glass {@link Button}.
 * Lives separately from the `.stories.tsx` so the unit suite can
 * render it directly through testing-library without booting
 * Storybook decorators. Both the story and the unit tests consume the
 * same `VARIANT_ROWS` / `RADIUS_COLUMNS` constants — drift between the
 * grading surface and the test target is structurally impossible.
 */
import { Button, type ButtonVariant } from "@liquidify/react"
import type { CSSProperties, ReactElement } from "react"

export const VARIANT_ROWS = [
  "primary",
  "secondary",
  "tinted",
  "destructive",
  "plain",
] as const satisfies readonly ButtonVariant[]

export const RADIUS_COLUMNS = [
  { name: "none", value: "0" },
  { name: "sm", value: "6px" },
  { name: "md", value: "10px" },
  { name: "lg", value: "16px" },
  { name: "pill", value: "9999px" },
] as const

const GRID: CSSProperties = {
  display: "grid",
  gridTemplateColumns: `repeat(${RADIUS_COLUMNS.length}, minmax(0, 1fr))`,
  gap: "16px",
  width: "min(960px, 100%)",
}

const ROW_LABEL: CSSProperties = {
  gridColumn: "1 / -1",
  fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  fontSize: "12px",
  fontWeight: 600,
  opacity: 0.6,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
}

export interface RefractionLabMatrixProps {
  /**
   * Perf hint for the engine. Wired through `data-perf-mode` on the
   * grid host so consumers can opt the subject tree into the high
   * fidelity displacement path (LQ-425) without touching every cell.
   */
  readonly perfMode?: "low" | "high"
}

export const RefractionLabMatrix = ({ perfMode = "high" }: RefractionLabMatrixProps): ReactElement => {
  return (
    <div data-refraction-lab="matrix" data-perf-mode={perfMode} style={GRID}>
      {VARIANT_ROWS.flatMap((variant) => [
        <div key={`${variant}-label`} style={ROW_LABEL} aria-hidden="true">
          {variant}
        </div>,
        ...RADIUS_COLUMNS.map((radius) => (
          <div
            key={`${variant}-${radius.name}`}
            data-radius={radius.name}
            style={{ display: "flex", justifyContent: "center" }}
          >
            <Button variant={variant} perf={perfMode} className={`refraction-lab-cell rl-${radius.name}`}>
              {variant}
            </Button>
          </div>
        )),
      ])}
      {/*
        Per-radius border-radius override is applied via inline style on
        the Button's `style` prop is not part of its public contract;
        instead the className-keyed CSS below resolves the column's
        radius value. Centralising via className keeps the radius value
        addressable from both the story and the unit test (data-radius)
        without leaking inline styles onto the subject element.
      */}
      <style>
        {RADIUS_COLUMNS.map((r) => `.refraction-lab-cell.rl-${r.name} { border-radius: ${r.value} !important; }`).join(
          "\n",
        )}
      </style>
    </div>
  )
}
