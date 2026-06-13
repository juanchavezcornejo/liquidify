import type { Meta, StoryObj } from "@storybook/react"
import { type CSSProperties, type ReactElement, useEffect, useState } from "react"

const GRID: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
  gap: 12,
}

const GRID_SINGLE: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr",
  gap: 8,
}

const SECTION_LABEL: CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: "0.07em",
  color: "rgba(60,60,67,0.5)",
  margin: "0 0 12px",
}

type SwatchType = "blur" | "color" | "number" | "radius" | "shadow" | "space" | "text"

interface TokenRowProps {
  readonly name: string
  readonly type: SwatchType
}

function TokenRow({ name, type }: TokenRowProps): ReactElement {
  const [value, setValue] = useState("")

  useEffect(() => {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
    setValue(v)
  }, [name])

  const swatchStyle: CSSProperties = {
    width: 32,
    height: 32,
    borderRadius: 8,
    flexShrink: 0,
    border: "1px solid rgba(0,0,0,0.08)",
    ...(type === "color" ? { background: `var(${name})` } : {}),
    ...(type === "blur" ? { background: "rgba(120,120,128,0.15)", backdropFilter: `blur(var(${name}))` } : {}),
    ...(type === "shadow" ? { background: "#fff", boxShadow: `var(${name})` } : {}),
    ...(type === "number"
      ? { background: "rgba(0,122,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }
      : {}),
    ...(type === "space"
      ? {
          width: `var(${name})`,
          height: 6,
          borderRadius: 3,
          background: "rgba(0,122,255,0.3)",
          border: "none",
          minWidth: 4,
          alignSelf: "center",
        }
      : {}),
    ...(type === "radius"
      ? { borderRadius: `var(${name})`, background: "rgba(0,0,0,0.06)", border: "1.5px solid rgba(0,0,0,0.15)" }
      : {}),
    ...(type === "text"
      ? {
          width: "auto",
          minWidth: 32,
          height: "auto",
          border: "none",
          background: "transparent",
          fontSize: `var(${name})`,
          lineHeight: 1,
          color: "rgba(0,0,0,0.8)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }
      : {}),
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "6px 0",
        borderBottom: "1px solid rgba(0,0,0,0.05)",
      }}
    >
      <div style={swatchStyle}>
        {type === "number" && (
          <span style={{ fontSize: 10, fontFamily: "ui-monospace, monospace", color: "#007aff" }}>
            {value.slice(0, 4)}
          </span>
        )}
        {type === "text" && "Aa"}
      </div>
      <div style={{ minWidth: 0 }}>
        <code
          style={{
            fontSize: 11,
            fontFamily: "ui-monospace, monospace",
            color: "rgba(0,0,0,0.8)",
            display: "block",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {name}
        </code>
        <span style={{ fontSize: 11, color: "rgba(0,0,0,0.4)", fontFamily: "ui-monospace, monospace" }}>
          {value || "—"}
        </span>
      </div>
    </div>
  )
}

interface TokenSectionProps {
  readonly label: string
  readonly layout?: CSSProperties
  readonly names: string[]
  readonly type: SwatchType
}

function TokenSection({ label, names, type, layout = GRID }: TokenSectionProps): ReactElement {
  return (
    <section>
      <p style={SECTION_LABEL}>{label}</p>
      <div style={layout}>
        {names.map((name) => (
          <TokenRow key={name} name={name} type={type} />
        ))}
      </div>
    </section>
  )
}

function TokensPage(): ReactElement {
  return (
    <div
      style={{
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        display: "flex",
        flexDirection: "column",
        gap: 36,
        padding: 8,
        maxWidth: 900,
      }}
    >
      <TokenSection label="Glass material — blur" names={["--lq-glass-material-blur"]} type="blur" />
      <TokenSection label="Glass material — fills" names={["--lq-glass-fill-0", "--lq-glass-fill-1"]} type="color" />
      <TokenSection label="Glass material — specular tint" names={["--lq-glass-specular-tint"]} type="color" />
      <TokenSection
        label="Vibrant fills"
        names={["--lq-vibrant-fill-primary", "--lq-vibrant-fill-secondary", "--lq-vibrant-fill-tertiary"]}
        type="color"
      />
      <TokenSection
        label="Vibrant labels"
        names={[
          "--lq-vibrant-label-primary",
          "--lq-vibrant-label-secondary",
          "--lq-vibrant-label-tertiary",
          "--lq-vibrant-label-quaternary",
        ]}
        type="color"
      />
      <TokenSection
        label="Colors — surface"
        names={[
          "--lq-color-bg-primary",
          "--lq-color-bg-secondary",
          "--lq-color-bg-tertiary",
          "--lq-color-fg-primary",
          "--lq-color-fg-secondary",
          "--lq-color-accent",
          "--lq-color-separator",
          "--lq-color-contrast-floor",
        ]}
        type="color"
      />
      <TokenSection
        label="Colors — glass tints"
        names={[
          "--lq-color-glass-tint-light",
          "--lq-color-glass-tint-dark",
          "--lq-color-glass-tint-accent",
          "--lq-color-glass-specular",
        ]}
        type="color"
      />
      <TokenSection
        label="Colors — actions"
        names={[
          "--lq-color-action-primary",
          "--lq-color-action-secondary",
          "--lq-color-action-tinted",
          "--lq-color-action-destructive",
          "--lq-color-action-plain",
        ]}
        type="color"
      />
      <TokenSection
        label="Colors — on-action"
        names={[
          "--lq-color-on-action-primary",
          "--lq-color-on-action-secondary",
          "--lq-color-on-action-tinted",
          "--lq-color-on-action-destructive",
          "--lq-color-on-action-plain",
        ]}
        type="color"
      />
      <TokenSection
        label="System colors — named (default)"
        names={[
          "--lq-color-system-red-default-light",
          "--lq-color-system-red-default-dark",
          "--lq-color-system-orange-default-light",
          "--lq-color-system-orange-default-dark",
          "--lq-color-system-yellow-default-light",
          "--lq-color-system-yellow-default-dark",
          "--lq-color-system-green-default-light",
          "--lq-color-system-green-default-dark",
          "--lq-color-system-mint-default-light",
          "--lq-color-system-mint-default-dark",
          "--lq-color-system-teal-default-light",
          "--lq-color-system-teal-default-dark",
          "--lq-color-system-cyan-default-light",
          "--lq-color-system-cyan-default-dark",
          "--lq-color-system-blue-default-light",
          "--lq-color-system-blue-default-dark",
          "--lq-color-system-indigo-default-light",
          "--lq-color-system-indigo-default-dark",
          "--lq-color-system-purple-default-light",
          "--lq-color-system-purple-default-dark",
          "--lq-color-system-pink-default-light",
          "--lq-color-system-pink-default-dark",
          "--lq-color-system-brown-default-light",
          "--lq-color-system-brown-default-dark",
        ]}
        type="color"
      />
      <TokenSection
        label="System colors — named (increased contrast)"
        names={[
          "--lq-color-system-red-ic-light",
          "--lq-color-system-red-ic-dark",
          "--lq-color-system-orange-ic-light",
          "--lq-color-system-orange-ic-dark",
          "--lq-color-system-yellow-ic-light",
          "--lq-color-system-yellow-ic-dark",
          "--lq-color-system-green-ic-light",
          "--lq-color-system-green-ic-dark",
          "--lq-color-system-mint-ic-light",
          "--lq-color-system-mint-ic-dark",
          "--lq-color-system-teal-ic-light",
          "--lq-color-system-teal-ic-dark",
          "--lq-color-system-cyan-ic-light",
          "--lq-color-system-cyan-ic-dark",
          "--lq-color-system-blue-ic-light",
          "--lq-color-system-blue-ic-dark",
          "--lq-color-system-indigo-ic-light",
          "--lq-color-system-indigo-ic-dark",
          "--lq-color-system-purple-ic-light",
          "--lq-color-system-purple-ic-dark",
          "--lq-color-system-pink-ic-light",
          "--lq-color-system-pink-ic-dark",
          "--lq-color-system-brown-ic-light",
          "--lq-color-system-brown-ic-dark",
        ]}
        type="color"
      />
      <TokenSection
        label="System colors — grays (default)"
        names={[1, 2, 3, 4, 5, 6].flatMap((n) => [
          `--lq-color-system-gray-${n}-default-light`,
          `--lq-color-system-gray-${n}-default-dark`,
        ])}
        type="color"
      />
      <TokenSection
        label="System colors — grays (increased contrast)"
        names={[1, 2, 3, 4, 5, 6].flatMap((n) => [
          `--lq-color-system-gray-${n}-ic-light`,
          `--lq-color-system-gray-${n}-ic-dark`,
        ])}
        type="color"
      />
      <TokenSection
        label="Shadows — elevation"
        names={[
          "--lq-shadow-level1",
          "--lq-shadow-level2",
          "--lq-shadow-level3",
          "--lq-shadow-ambient-1",
          "--lq-shadow-ambient-2",
          "--lq-shadow-ambient-3",
        ]}
        type="shadow"
      />
      <TokenSection
        label="Shadows — glass edge"
        names={[
          "--lq-shadow-glass-edge",
          "--lq-shadow-glass-edge-chrome",
          "--lq-shadow-glass-specular-corners",
          "--lq-shadow-inset-rim",
        ]}
        type="shadow"
      />
      <section>
        <p style={SECTION_LABEL}>Shadows — specular details</p>
        <div style={GRID}>
          <TokenRow name="--lq-shadow-glass-specular-width" type="number" />
          <TokenRow name="--lq-shadow-glass-specular-inset" type="number" />
          <TokenRow name="--lq-shadow-glass-specular-opacity" type="number" />
          <TokenRow name="--lq-shadow-glass-specular-mask" type="color" />
        </div>
      </section>
      <TokenSection
        label="Space"
        layout={GRID_SINGLE}
        names={[
          "--lq-space-2",
          "--lq-space-4",
          "--lq-space-8",
          "--lq-space-12",
          "--lq-space-16",
          "--lq-space-20",
          "--lq-space-24",
          "--lq-space-32",
          "--lq-space-40",
          "--lq-space-48",
          "--lq-space-56",
          "--lq-space-64",
        ]}
        type="space"
      />
      <TokenSection
        label="Radius"
        names={[
          "--lq-radius-4",
          "--lq-radius-6",
          "--lq-radius-8",
          "--lq-radius-10",
          "--lq-radius-14",
          "--lq-radius-22",
          "--lq-radius-pill",
        ]}
        type="radius"
      />
      <TokenSection
        label="Typography — font size"
        names={[
          "--lq-font-size-caption2",
          "--lq-font-size-caption1",
          "--lq-font-size-footnote",
          "--lq-font-size-subheadline",
          "--lq-font-size-callout",
          "--lq-font-size-body",
          "--lq-font-size-headline",
          "--lq-font-size-title3",
          "--lq-font-size-title2",
          "--lq-font-size-title1",
          "--lq-font-size-large-title",
        ]}
        type="text"
      />
      <TokenSection
        label="Typography — font weight"
        names={[
          "--lq-font-weight-ultra-light",
          "--lq-font-weight-thin",
          "--lq-font-weight-light",
          "--lq-font-weight-regular",
          "--lq-font-weight-medium",
          "--lq-font-weight-semibold",
          "--lq-font-weight-bold",
          "--lq-font-weight-heavy",
          "--lq-font-weight-black",
        ]}
        type="number"
      />
      <TokenSection
        label="Typography — line height"
        names={[
          "--lq-line-height-caption2",
          "--lq-line-height-caption1",
          "--lq-line-height-footnote",
          "--lq-line-height-subheadline",
          "--lq-line-height-callout",
          "--lq-line-height-body",
          "--lq-line-height-headline",
          "--lq-line-height-title3",
          "--lq-line-height-title2",
          "--lq-line-height-title1",
          "--lq-line-height-large-title",
        ]}
        type="number"
      />
      <TokenSection
        label="Typography — letter spacing"
        names={[
          "--lq-letter-spacing-caption2",
          "--lq-letter-spacing-caption1",
          "--lq-letter-spacing-footnote",
          "--lq-letter-spacing-subheadline",
          "--lq-letter-spacing-callout",
          "--lq-letter-spacing-body",
          "--lq-letter-spacing-headline",
          "--lq-letter-spacing-title3",
          "--lq-letter-spacing-title2",
          "--lq-letter-spacing-title1",
          "--lq-letter-spacing-large-title",
        ]}
        type="number"
      />
      <TokenSection
        label="Duration"
        names={[
          "--lq-duration-instant",
          "--lq-duration-snappy",
          "--lq-duration-fast",
          "--lq-duration-quick",
          "--lq-duration-standard",
          "--lq-duration-smooth",
          "--lq-duration-lazy",
        ]}
        type="number"
      />
      <TokenSection
        label="Easing"
        names={[
          "--lq-easing-standard",
          "--lq-easing-decelerate",
          "--lq-easing-accelerate",
          "--lq-easing-spring-snappy",
          "--lq-easing-spring-soft",
        ]}
        type="number"
      />
      <TokenSection
        label="Engine — unitless"
        names={[
          "--lq-glass-engine-displacement-scale",
          "--lq-glass-engine-edge-attenuation-radius",
          "--lq-glass-engine-saturate",
          "--lq-glass-engine-specular-intensity",
          "--lq-glass-engine-light-x",
          "--lq-glass-engine-light-y",
          "--lq-glass-engine-chromatic-offset",
          "--lq-glass-engine-fresnel-power",
        ]}
        type="number"
      />
      <TokenSection
        label="Breakpoints"
        names={["--lq-bp-sm", "--lq-bp-md", "--lq-bp-lg", "--lq-bp-xl", "--lq-bp-2xl"]}
        type="number"
      />
      <TokenSection label="Hit targets" names={["--lq-hit-target-min", "--lq-hit-target-touch"]} type="number" />
      <TokenSection
        label="Z-index"
        names={["--lq-z-content", "--lq-z-sticky", "--lq-z-overlay", "--lq-z-modal", "--lq-z-toast"]}
        type="number"
      />
    </div>
  )
}

const meta = {
  title: "Tokens",
  component: TokensPage,
  parameters: {
    layout: "fullscreen",
    labScrollable: true,
    toolbar: {
      labBackdrop: { hidden: true },
      labMaterial: { hidden: true },
      labTheme: { hidden: true },
    },
  },
} satisfies Meta<typeof TokensPage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
