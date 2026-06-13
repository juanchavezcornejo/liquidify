import { Backdrop, type BackdropType, type GlassMaterial, GlassPrimitive } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import type { CSSProperties, ReactElement } from "react"

const MATERIALS: GlassMaterial[] = ["frosted", "regular", "clear"]
const BACKDROPS: BackdropType[] = ["static", "low", "high"]

const LABEL: CSSProperties = {
  position: "absolute",
  bottom: 6,
  left: 0,
  right: 0,
  textAlign: "center",
  fontSize: 11,
  fontWeight: 500,
  color: "rgba(0,0,0,0.55)",
  pointerEvents: "none",
}

const SECTION_LABEL: CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: "0.07em",
  color: "rgba(60,60,67,0.5)",
  margin: "0 0 10px",
}

function GlassCell({ material, backdrop }: { material: GlassMaterial; backdrop: BackdropType }): ReactElement {
  return (
    <Backdrop type={backdrop}>
      <div style={{ position: "relative" }}>
        <GlassPrimitive
          material={material}
          style={{
            width: 80,
            height: 80,
            borderRadius: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        />
        <span style={LABEL}>{backdrop}</span>
      </div>
    </Backdrop>
  )
}

function EngineShowcase(): ReactElement {
  return (
    <div
      style={{
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        display: "flex",
        flexDirection: "column",
        gap: 32,
        padding: 8,
      }}
    >
      <p style={{ margin: 0, fontSize: 13, color: "rgba(0,0,0,0.55)", maxWidth: 420 }}>
        Each cell shows a GlassPrimitive surface at a given material tier × backdrop volatility. The toolbar Material
        selector overrides the per-cell material default. Use the background selector to verify refraction across
        different backdrops.
      </p>

      {MATERIALS.map((material) => (
        <section key={material}>
          <p style={SECTION_LABEL}>{material}</p>
          <div style={{ display: "flex", gap: 16 }}>
            {BACKDROPS.map((backdrop) => (
              <GlassCell key={backdrop} material={material} backdrop={backdrop} />
            ))}
          </div>
        </section>
      ))}

      {/* Engine token reference */}
      <section>
        <p style={SECTION_LABEL}>Engine tokens</p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: "6px 24px",
            maxWidth: 480,
            fontSize: 12,
            fontFamily: "ui-monospace, monospace",
            color: "rgba(0,0,0,0.7)",
          }}
        >
          {[
            "--lq-glass-engine-displacement-scale",
            "--lq-glass-engine-edge-attenuation-radius",
            "--lq-glass-engine-saturate",
            "--lq-glass-engine-specular-intensity",
            "--lq-glass-engine-light-x",
            "--lq-glass-engine-light-y",
          ].map((name) => (
            <div key={name} style={{ padding: "4px 0", borderBottom: "1px solid rgba(0,0,0,0.06)" }}>
              {name.replace("--lq-glass-engine-", "")}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

const meta = {
  title: "Engine",
  component: EngineShowcase,
  parameters: {
    layout: "fullscreen",
    toolbar: {
      labMaterial: { hidden: true },
      labTheme: { hidden: true },
      labBackdrop: { hidden: true },
    },
  },
} satisfies Meta<typeof EngineShowcase>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
