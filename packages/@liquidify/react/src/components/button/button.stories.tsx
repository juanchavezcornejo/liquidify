"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { Button, type ButtonRole, type ButtonVariant } from "./button"

const meta = {
  title: "Controls/Button",
  component: Button,
  args: { children: "Button", "aria-label": "Button" },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "automatic",
        "plain",
        "bordered",
        "borderedProminent",
        "borderless",
        "glass",
        "glassProminent",
        "translucent",
      ],
    },
    size: { control: "select", options: ["small", "regular", "large"] },
    disabled: { control: "boolean" },
    loading: { control: "boolean" },
  },
} satisfies Meta<typeof Button>

export default meta

type Story = StoryObj<typeof meta>

// Page structure mirrors ~/Projects/demo-app ButtonDemo.swift 1:1 — same
// sections, same example labels, same SwiftUI buttonStyle / role per example.
// Each tuple is [variant, rowLabel]; the rowLabel matches the SwiftUI demo's
// LabeledRow caption (the two diverge only where Apple abbreviates the caption:
// borderedProminent→"prominent", glassProminent→"glassProm").
const STYLES: readonly (readonly [ButtonVariant, string])[] = [
  ["automatic", "automatic"],
  ["plain", "plain"],
  ["bordered", "bordered"],
  ["borderedProminent", "prominent"],
  ["borderless", "borderless"],
  ["glass", "glass"],
  ["glassProminent", "glassProm"],
]

const SIZES = ["small", "regular", "large"] as const

// Roles section (SwiftUI: all three are .buttonStyle(.bordered), varying only
// role:). role flows from this typed const — not a JSX literal — so it stays a
// data-role styling hook with no aria-role lint false-positive.
const ROLES: readonly (readonly [string, ButtonRole | undefined])[] = [
  ["Default", undefined],
  ["Delete", "destructive"],
  ["Cancel", "cancel"],
]

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

const renderPage: Story["render"] = (args) => (
  // No wrapper styling: Buttons render 1:1 with the engine; layout + prose come
  // only from the sanctioned story-kit primitives (ADR-0020). StoryBlock
  // supplies the bordered inspector frame with title + details above each demo.
  <Stack>
    {/* Styles — one row per SwiftUI buttonStyle (ButtonDemo "Styles" section),
        leading caption + the button, matching the sim row alignment in
        light/styles--top.png. */}
    <StoryBlock
      title="Styles"
      details="Seven buttonStyle variants — automatic adapts to context; glass and glassProminent apply the Liquid Glass material."
    >
      <Row gap="var(--lq-space-16)">
        {STYLES.map(([variant, label]) => (
          <Stack key={label} gap="var(--lq-space-8)" align="center">
            <Button loadingLabel="Loading" {...args} aria-label="Button" variant={variant}>
              Button
            </Button>
            <Caption>{label}</Caption>
          </Stack>
        ))}
      </Row>
    </StoryBlock>

    {/* Sizes — SwiftUI "Sizes (bordered)": Small · Regular · Large bordered
        capsules at stepped heights. Ref: light/styles--top.png. */}
    <StoryBlock
      title="Sizes"
      details="Three controlSize steps — small, regular, large — applied to bordered; capsule height and font scale together."
    >
      <Row gap="var(--lq-space-16)">
        {SIZES.map((size) => (
          <Stack key={size} gap="var(--lq-space-8)" align="center">
            <Button loadingLabel="Loading" {...args} aria-label="Button" variant="bordered" size={size}>
              Button
            </Button>
            <Caption>{cap(size)}</Caption>
          </Stack>
        ))}
      </Row>
    </StoryBlock>

    {/* Roles — SwiftUI "Roles": Default / Delete / Cancel, all .bordered, role
        is the only axis. Delete = destructive (red label); Cancel = cancel
        (neutral). Ref: light/states-tint--lower.png Roles row. */}
    <StoryBlock
      title="Roles"
      details="Three SwiftUI button roles with bordered style — Default (primary), Delete (destructive, red label), Cancel (neutral)."
    >
      <Row gap="var(--lq-space-16)">
        {ROLES.map(([label, role]) => (
          <Stack key={label} gap="var(--lq-space-8)" align="center">
            <Button loadingLabel="Loading" {...args} aria-label={label} variant="bordered" role={role}>
              {label}
            </Button>
            <Caption>{role ?? "default"}</Caption>
          </Stack>
        ))}
      </Row>
    </StoryBlock>

    {/* States & Content — SwiftUI "States & content": .borderedProminent,
        Enabled / Disabled / Icon. Ref: light/states-tint--lower.png. */}
    <StoryBlock
      title="States & Content"
      details="borderedProminent across enabled, disabled, and icon+label — disabled desaturates fill and lowers opacity."
    >
      <Row gap="var(--lq-space-16)">
        <Stack gap="var(--lq-space-8)" align="center">
          <Button loadingLabel="Loading" {...args} aria-label="Enabled" variant="borderedProminent">
            Enabled
          </Button>
          <Caption>enabled</Caption>
        </Stack>
        <Stack gap="var(--lq-space-8)" align="center">
          <Button loadingLabel="Loading" {...args} aria-label="Disabled" variant="borderedProminent" disabled>
            Disabled
          </Button>
          <Caption>disabled</Caption>
        </Stack>
        <Stack gap="var(--lq-space-8)" align="center">
          <Button loadingLabel="Loading" {...args} aria-label="★ Icon" variant="borderedProminent">
            {/* Leading star glyph stands in for SwiftUI Label(_, systemImage: "star.fill") */}★ Icon
          </Button>
          <Caption>icon</Caption>
        </Stack>
      </Row>
    </StoryBlock>

    {/* Tint palette — SwiftUI "Tint palette (prominent)": .borderedProminent +
        .tint(color) across the 13 system colours in an adaptive grid, each
        button labelled "Button" (the fill colour is the differentiator).
        Ref: light/tint--bottom.png. */}
    <StoryBlock
      title="Tint palette"
      details="All 13 system tints on borderedProminent — fill colour and label colour both track the active tint token."
    >
      <Row gap="var(--lq-space-8)">
        {LIQUID_COLORS.map((tint) => (
          <Stack key={tint} gap="var(--lq-space-8)" align="center">
            <Button loadingLabel="Loading" {...args} aria-label="Button" variant="borderedProminent" tint={tint}>
              Button
            </Button>
            <Caption>{tint}</Caption>
          </Stack>
        ))}
      </Row>
    </StoryBlock>

    {/* Translucent — the one ButtonVariant with no SwiftUI buttonStyle
        analogue (spec.md § Variants): surfaces the SwiftUI
        .toggleStyle(.button) "on" capsule as a standalone Button style. Kept
        out of the Styles demo-mirror array (which stays 1:1 with
        ButtonDemo.swift) and exercised in its own section instead, so the
        variant has real coverage. */}
    <StoryBlock
      title="Translucent"
      details="The translucent ButtonVariant — a tint-accent capsule mixed toward transparent so the engine glass refracts through it. No SwiftUI buttonStyle analogue; see spec.md."
    >
      <Row gap="var(--lq-space-16)">
        <Stack gap="var(--lq-space-8)" align="center">
          <Button loadingLabel="Loading" {...args} aria-label="Button" variant="translucent">
            Button
          </Button>
          <Caption>translucent</Caption>
        </Stack>
      </Row>
    </StoryBlock>

    {/* As Child — the Shape-A disabled contract (charter §3, P0.B4) on a
        merged anchor: the glass surface lands on the consumer's <a>, disabled
        is hard-suppressed (aria-disabled, data-disabled, preventDefault — no
        navigation, no glass pop) while the root STAYS focusable. Exercised by
        the button.e2e.spec.ts asChild-disabled pairing (baseline +
        functional assert). */}
    <StoryBlock
      title="As Child"
      details="A glass Button merged onto an anchor via asChild, disabled — Shape A hard-suppression: aria-disabled, no navigation, no click pop; stays focusable."
    >
      <Row gap="var(--lq-space-16)">
        <Stack gap="var(--lq-space-8)" align="center">
          <Button aria-label="Open settings" asChild disabled variant="glass">
            <a href="#navigated">Open settings</a>
          </Button>
          <Caption>asChild disabled</Caption>
        </Stack>
      </Row>
    </StoryBlock>

    {/* Icons — leading / trailing / icon-only slots. The glyph inherits the
        label colour (currentColor) via PressableSurface, so it always matches
        its text. The third button is icon-only (no children) and takes its
        accessible name from aria-label. */}
    <StoryBlock
      title="Icons"
      details="Leading, trailing, and icon-only slots — glyph inherits label colour via currentColor through PressableContent."
    >
      <Row gap="var(--lq-space-16)">
        <Stack gap="var(--lq-space-8)" align="center">
          <Button aria-label="Confirm" variant="bordered" leadingIcon={<Icon name="checkmark" />}>
            Confirm
          </Button>
          <Caption>leading</Caption>
        </Stack>
        <Stack gap="var(--lq-space-8)" align="center">
          <Button aria-label="Sort" variant="bordered" trailingIcon={<Icon name="chevron-up-down" />}>
            Sort
          </Button>
          <Caption>trailing</Caption>
        </Stack>
        <Stack gap="var(--lq-space-8)" align="center">
          <Button variant="bordered" leadingIcon={<Icon name="list-bullet" />} aria-label="List" />
          <Caption>icon-only</Caption>
        </Stack>
      </Row>
    </StoryBlock>
  </Stack>
)

export const Default: Story = { render: renderPage }

export const NativeAnchor: Story = {
  render: () => (
    <Button aria-label="Open example" as="a" href="#example" variant="bordered">
      Open example
    </Button>
  ),
}

/** A focused interaction fixture; existing visual stories remain unchanged. */
function CallbackObservationExample() {
  const [events, setEvents] = useState<string[]>([])
  const [disabled, setDisabled] = useState(false)
  const [loading, setLoading] = useState(false)
  const [cancelClick, setCancelClick] = useState(false)
  const observe = (event: string) => setEvents((previous) => [...previous, event])
  const callbacks = {
    disabled,
    loading,
    onPress: (pressed: boolean) => observe(`press:${pressed}`),
    onHover: (hovered: boolean) => observe(`hover:${hovered}`),
    onClick: (event: import("react").MouseEvent<HTMLElement>) => {
      observe("click")
      if (cancelClick) event.preventDefault()
    },
  }
  return (
    <StoryBlock
      title="Callback observations"
      details="Observe held and hover state independently of native click activation."
    >
      <Row>
        <Button loadingLabel="Loading" {...callbacks} aria-label="Probe button" variant="glass">
          Probe button
        </Button>
        <Button
          loadingLabel="Loading"
          {...callbacks}
          aria-label="Probe anchor"
          variant="glass"
          as="a"
          href="#destination"
        >
          Probe anchor
        </Button>
        <Button loadingLabel="Loading" {...callbacks} aria-label="Probe child" variant="glass" asChild>
          <a href="#destination">Probe child</a>
        </Button>
      </Row>
      <label>
        <input type="checkbox" checked={disabled} onChange={(event) => setDisabled(event.target.checked)} />
        Disable probe
      </label>
      <label>
        <input type="checkbox" checked={loading} onChange={(event) => setLoading(event.target.checked)} />
        Load probe
      </label>
      <label>
        <input type="checkbox" checked={cancelClick} onChange={(event) => setCancelClick(event.target.checked)} />
        Cancel click
      </label>
      <button type="button" onClick={() => setEvents([])}>
        Clear observations
      </button>
      <output hidden data-testid="button-observations">
        {JSON.stringify(events)}
      </output>
    </StoryBlock>
  )
}

export const CallbackObservations: Story = { render: () => <CallbackObservationExample /> }
