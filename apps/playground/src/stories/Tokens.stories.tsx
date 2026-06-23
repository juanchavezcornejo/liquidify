/**
 * Tokens — the complete design-token reference, generated 1:1 from the token
 * manifest so it can never drift from the source of truth.
 *
 * Every semantic category (`@liquidify/tokens/tokens.json`) is enumerated
 * programmatically — add a token in `src/raw/**`, rebuild, and it shows up here
 * with no edit to this file. System colours (a separate generated artefact,
 * `system-color-classes.css`) are listed explicitly since they live outside the
 * manifest. Values are read live with `getComputedStyle` from an element inside
 * the `<Theme>` scope, so swatches reflect the active scheme.
 */

import { StoryBlock } from "@liquidify/react/story-kit"
import manifest from "@liquidify/tokens/tokens.json"
import type { Meta, StoryObj } from "@storybook/react"
import { type CSSProperties, type ReactElement, useEffect, useRef, useState } from "react"

const TOKENS = manifest as Record<string, Record<string, unknown>>

const LABEL_PRIMARY = "light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))"
const LABEL_SECONDARY = "light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))"
const HAIRLINE = "light-dark(rgba(60,60,67,0.18), rgba(235,235,245,0.18))"

type SwatchKind = "color" | "space" | "radius" | "shadow" | "text" | "font" | "opacity" | "value"

/** Manifest category → human label, render order, swatch kind, and section description. */
const CATEGORIES: ReadonlyArray<{ key: string; label: string; kind: SwatchKind; single?: boolean; details: string }> = [
  {
    key: "color",
    label: "Colour — semantic",
    kind: "color",
    details:
      "Semantic colour aliases that resolve to a light/dark system colour — always use these, never raw system values.",
  },
  {
    key: "space",
    label: "Space",
    kind: "space",
    single: true,
    details: "Base 4-pt spacing scale — all gap, padding, and margin in components derive from these tokens.",
  },
  {
    key: "radius",
    label: "Radius",
    kind: "radius",
    details: "Corner radius scale matched to Apple's rounded-rect family.",
  },
  {
    key: "shadow",
    label: "Shadow",
    kind: "shadow",
    details: "Elevation shadows — layered drop shadows per glass material tier.",
  },
  {
    key: "font-family",
    label: "Typography — family",
    kind: "font",
    single: true,
    details: "Font family stacks — sans for UI text, mono for code.",
  },
  {
    key: "font-size",
    label: "Typography — size",
    kind: "text",
    details: "Text size scale — HIG-aligned body / caption / title hierarchy.",
  },
  {
    key: "font-weight",
    label: "Typography — weight",
    kind: "value",
    details: "Font weight scale — regular, medium, semibold, bold.",
  },
  {
    key: "line-height",
    label: "Typography — line height",
    kind: "value",
    details: "Line height scale matched per HIG text style.",
  },
  {
    key: "letter-spacing",
    label: "Typography — letter spacing",
    kind: "value",
    details: "Letter spacing per HIG text style — often 0 for body, positive for captions and footnotes.",
  },
  {
    key: "duration",
    label: "Motion — duration",
    kind: "value",
    details: "Animation duration constants — spring presets reference these for settle timing.",
  },
  {
    key: "easing",
    label: "Motion — easing",
    kind: "value",
    details: "CSS easing functions for non-spring transitions.",
  },
  {
    key: "motion",
    label: "Motion — interaction",
    kind: "value",
    details: "Spring parameters exposed for the lens and warp systems — stiffness, damping, and mass.",
  },
  {
    key: "opacity",
    label: "Opacity",
    kind: "opacity",
    details: "Opacity scale used by fill layers, overlays, and disabled states.",
  },
  {
    key: "glass-engine",
    label: "Glass engine — L1 filter",
    kind: "value",
    details: "Blur radius, fill opacity, and displacement scale per material tier — the raw L1 compositor knobs.",
  },
  {
    key: "hit-target",
    label: "Hit target",
    kind: "space",
    details: "Minimum hit target sizes — 44 pt minimum per HIG accessibility guidelines.",
  },
  {
    key: "bp",
    label: "Breakpoints",
    kind: "value",
    details: "Viewport width thresholds for adaptive layout — compact, regular, and wide.",
  },
  {
    key: "z",
    label: "Z-index",
    kind: "value",
    details: "Stacking context assignments for overlays, popovers, and sheet layers.",
  },
]

const GRID: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
  gap: "2px 16px",
}

const GRID_SINGLE: CSSProperties = { display: "grid", gridTemplateColumns: "1fr", gap: 2 }

/** Per-kind swatch styling. The swatch is the only "visual" — name + value are text. */
function swatchStyle(name: string, kind: SwatchKind, value: string): CSSProperties {
  const base: CSSProperties = { width: 36, height: 28, borderRadius: 7, flexShrink: 0, border: `1px solid ${HAIRLINE}` }
  switch (kind) {
    case "color":
      return { ...base, background: `var(${name})` }
    case "shadow":
      return { ...base, background: "light-dark(#fff, #2c2c2e)", boxShadow: `var(${name})` }
    case "radius":
      return {
        ...base,
        borderRadius: `var(${name})`,
        background: "light-dark(rgba(0,0,0,0.06), rgba(255,255,255,0.1))",
      }
    case "opacity":
      return { ...base, background: LABEL_PRIMARY, opacity: value || 1, border: "none" }
    case "space":
      return {
        width: `var(${name})`,
        minWidth: 2,
        height: 8,
        borderRadius: 4,
        background: "var(--lq-color-accent)",
        alignSelf: "center",
      }
    case "text":
      return {
        ...base,
        width: "auto",
        minWidth: 36,
        height: "auto",
        border: "none",
        background: "transparent",
        fontSize: `var(${name})`,
        lineHeight: 1,
        color: LABEL_PRIMARY,
        display: "flex",
        alignItems: "center",
      }
    case "font":
      return {
        ...base,
        width: "auto",
        minWidth: 36,
        height: "auto",
        border: "none",
        background: "transparent",
        fontFamily: `var(${name})`,
        fontSize: 17,
        lineHeight: 1,
        color: LABEL_PRIMARY,
        display: "flex",
        alignItems: "center",
      }
    default:
      return { ...base, background: "transparent", border: "none", width: 0, height: 0 }
  }
}

function TokenRow({ name, kind }: { readonly name: string; readonly kind: SwatchKind }): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState("")

  useEffect(() => {
    const el = ref.current
    if (el === null) return
    setValue(getComputedStyle(el).getPropertyValue(name).trim())
  }, [name])

  return (
    <div
      ref={ref}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "6px 0",
        borderBottom: `1px solid ${HAIRLINE}`,
        minWidth: 0,
      }}
    >
      <div style={swatchStyle(name, kind, value)}>{kind === "text" || kind === "font" ? "Ag" : null}</div>
      <div style={{ minWidth: 0 }}>
        <code
          style={{
            fontSize: 11,
            fontFamily: "ui-monospace, monospace",
            color: LABEL_PRIMARY,
            display: "block",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {name}
        </code>
        <span style={{ fontSize: 11, color: LABEL_SECONDARY, fontFamily: "ui-monospace, monospace" }}>
          {value || "—"}
        </span>
      </div>
    </div>
  )
}

function Section({
  label,
  names,
  kind,
  single,
  details,
}: {
  readonly label: string
  readonly names: readonly string[]
  readonly kind: SwatchKind
  readonly single?: boolean
  readonly details: string
}): ReactElement {
  return (
    <StoryBlock title={label} details={details}>
      <div style={{ width: "100%" }}>
        <div style={single ? GRID_SINGLE : GRID}>
          {names.map((name) => (
            <TokenRow key={name} name={name} kind={kind} />
          ))}
        </div>
      </div>
    </StoryBlock>
  )
}

/** Manifest keys for a category, skipping `$`-prefixed metadata. */
function tokenNames(category: string): string[] {
  const group = TOKENS[category]
  if (group === undefined) return []
  return Object.keys(group)
    .filter((k) => !k.startsWith("$"))
    .map((k) => `--lq-${category}-${k}`)
}

/* System colours live in system-color-classes.css (a separate generated
 * artefact, not in the manifest) — enumerated explicitly here. */
const SYSTEM_FAMILIES = [
  "red",
  "orange",
  "yellow",
  "green",
  "mint",
  "teal",
  "cyan",
  "blue",
  "indigo",
  "purple",
  "pink",
  "brown",
]
const SYSTEM_VARIANTS = ["default-light", "default-dark", "ic-light", "ic-dark"]
const systemNames = (stem: string): string[] => SYSTEM_VARIANTS.map((v) => `--lq-color-system-${stem}-${v}`)

function TokensPage(): ReactElement {
  return (
    <div
      style={{
        fontFamily: "var(--lq-font-family-sans)",
        display: "flex",
        flexDirection: "column",
        gap: 32,
        padding: 16,
      }}
    >
      {CATEGORIES.filter((c) => tokenNames(c.key).length > 0).map((c) => (
        <Section
          key={c.key}
          label={c.label}
          names={tokenNames(c.key)}
          kind={c.kind}
          single={c.single}
          details={c.details}
        />
      ))}

      <Section
        label="Colour — system (named)"
        kind="color"
        names={SYSTEM_FAMILIES.flatMap(systemNames)}
        details="Named system colours — iOS 26 resolved values for each hue in light and dark, default and increased-contrast variants."
      />
      <Section
        label="Colour — system (grays)"
        kind="color"
        names={[1, 2, 3, 4, 5, 6].flatMap((n) => systemNames(`gray-${n}`))}
        details="System gray scale — six gray levels in light and dark for backgrounds, fills, and separators."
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
    toolbar: { labBackdrop: { hidden: true }, labMaterial: { hidden: true } },
  },
} satisfies Meta<typeof TokensPage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
