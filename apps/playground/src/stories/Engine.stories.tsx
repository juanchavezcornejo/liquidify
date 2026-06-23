/**
 * Engine — the live Liquid Glass surface, exercised across every axis the L1–L3
 * compositor exposes: material tier, perf mode, silhouette, backdrop volatility,
 * and the colour-only increased-contrast path.
 *
 * Every cell is a real `GlassPrimitive` over the decorator's backdrop — no
 * faked visuals. The axes are driven by the engine's own exported constants
 * (`GLASS_MATERIALS` / `GLASS_PERF_MODES` / `GLASS_SHAPES`), so a new tier or
 * shape appears here automatically. Toggle the Theme / Background toolbars to
 * verify refraction holds across schemes and backdrops.
 */
import {
  BACKDROP_TYPES,
  Backdrop,
  GLASS_MATERIALS,
  GLASS_PERF_MODES,
  GLASS_SHAPES,
  GlassPrimitive,
  type GlassShape,
  IncreaseContrast,
} from "@liquidify/glass"
import { StoryBlock } from "@liquidify/react/story-kit"
import type { Meta, StoryObj } from "@storybook/react"
import type { CSSProperties, ReactElement } from "react"

const LABEL_SECONDARY = "light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))"

const CELL_LABEL: CSSProperties = { fontSize: 11, color: LABEL_SECONDARY, marginTop: 8, textAlign: "center" }
const ROW: CSSProperties = { display: "flex", gap: 20, flexWrap: "wrap" }

/** Per-shape dimensions so the silhouette classifier reads each one correctly. */
const SHAPE_BOX: Record<GlassShape, CSSProperties> = {
  rect: { width: 96, height: 72, borderRadius: 14 },
  pill: { width: 132, height: 52, borderRadius: 26 },
  circle: { width: 76, height: 76, borderRadius: 9999 },
  squircle: { width: 84, height: 84, borderRadius: 22 },
}

function Cell({ children, caption }: { readonly children: ReactElement; readonly caption: string }): ReactElement {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      {children}
      <span style={CELL_LABEL}>{caption}</span>
    </div>
  )
}

function Surface(props: Parameters<typeof GlassPrimitive>[0]): ReactElement {
  return <GlassPrimitive {...props} style={{ width: 96, height: 72, borderRadius: 14, ...props.style }} />
}

function EnginePage(): ReactElement {
  return (
    <div
      style={{
        fontFamily: "var(--lq-font-family-sans)",
        display: "flex",
        flexDirection: "column",
        gap: "var(--lq-space-40)",
        padding: "var(--lq-space-24)",
      }}
    >
      <StoryBlock
        title="Material"
        details="Three frost tiers — same L1 displacement lens; only the fill opacity and blur veil differ."
      >
        <div style={ROW}>
          {GLASS_MATERIALS.map((material) => (
            <Cell key={material} caption={material}>
              <Surface material={material} />
            </Cell>
          ))}
        </div>
      </StoryBlock>

      <StoryBlock
        title="Shape"
        details="Silhouette drives the lens map. rect / pill / circle are auto-classified from border-radius; squircle is always explicit."
      >
        <div style={ROW}>
          {GLASS_SHAPES.map((shape) => (
            <Cell key={shape} caption={shape}>
              <GlassPrimitive material="regular" perf="high" shape={shape} style={SHAPE_BOX[shape]} />
            </Cell>
          ))}
        </div>
      </StoryBlock>

      <StoryBlock
        title="Perf"
        details="low = full-frame displacement (SSR-safe). high adds an additive edge-lensing rim via a compositor subgraph."
      >
        <div style={ROW}>
          {GLASS_PERF_MODES.map((perf) => (
            <Cell key={perf} caption={perf}>
              <Surface material="clear" perf={perf} />
            </Cell>
          ))}
        </div>
      </StoryBlock>

      <StoryBlock
        title="Backdrop volatility"
        details="Declared per-region via <Backdrop>; a perf hint to the warp governor, not a visual switch."
      >
        <div style={ROW}>
          {BACKDROP_TYPES.map((type) => (
            <Cell key={type} caption={type}>
              <Backdrop type={type}>
                <Surface material="regular" />
              </Backdrop>
            </Cell>
          ))}
        </div>
      </StoryBlock>

      <StoryBlock
        title="Increased contrast"
        details="Colour-only a11y path via <IncreaseContrast> — fills and labels swap to -ic tokens; the engine is untouched."
      >
        <div style={ROW}>
          <Cell caption="off">
            <IncreaseContrast level="off">
              <Surface material="regular" />
            </IncreaseContrast>
          </Cell>
          <Cell caption="on">
            <IncreaseContrast level="on">
              <Surface material="regular" />
            </IncreaseContrast>
          </Cell>
        </div>
      </StoryBlock>
    </div>
  )
}

const meta = {
  title: "Engine",
  component: EnginePage,
  parameters: {
    layout: "fullscreen",
    labScrollable: true,
    toolbar: { labMaterial: { hidden: true }, labBackdrop: { hidden: true } },
  },
} satisfies Meta<typeof EnginePage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
