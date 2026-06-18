"use client"

/**
 * Storybook stories for the Popover overlay primitive.
 *
 * The Popover primitive is the shared substrate for Menu, Picker, and Pop-up
 * Button. These stories exercise the three key axes:
 *   1. Default — minimal usage showing open/close behaviour
 *   2. Playground — all controlled props wired to Storybook Controls
 *   3. Disabled — trigger disabled, no panel spawned
 *
 * No inline style or className on story wrappers — layout from story-kit
 * primitives only (ADR-0020).
 */
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Caption, Row, SectionCard, Stack, StorySection } from "../story-kit"
import { Popover } from "./overlay"

const meta = {
  title: "Presentational/Popover",
  component: Popover,
  args: {
    /* children is required but controlled by individual story renderers */
    children: null,
  },
  argTypes: {
    open: { control: "boolean" },
    defaultOpen: { control: "boolean" },
    modal: { control: "boolean" },
  },
} satisfies Meta<typeof Popover>

export default meta

type Story = StoryObj<typeof meta>

/**
 * Default — minimal Popover with a trigger and a simple item list.
 * Click "Actions" to open the glass panel; click outside or press Escape to
 * dismiss.
 */
export const Default: Story = {
  render: () => (
    <Stack>
      <SectionCard>
        <StorySection title="States & Content">
          <Row gap="var(--lq-space-16)">
            <Caption>Uncontrolled (defaultOpen=false)</Caption>
            <Popover>
              <Popover.Trigger aria-label="Open actions menu">Actions</Popover.Trigger>
              <Popover.Content aria-label="Actions menu">
                <Stack gap="var(--lq-space-8)">
                  <button type="button">Copy</button>
                  <button type="button">Paste</button>
                  <button type="button">Delete</button>
                </Stack>
              </Popover.Content>
            </Popover>
          </Row>
          <Row gap="var(--lq-space-16)">
            <Caption>Open by default (defaultOpen=true)</Caption>
            <Popover defaultOpen>
              <Popover.Trigger aria-label="Open share menu">Share</Popover.Trigger>
              <Popover.Content aria-label="Share menu">
                <Stack gap="var(--lq-space-8)">
                  <button type="button">AirDrop</button>
                  <button type="button">Messages</button>
                </Stack>
              </Popover.Content>
            </Popover>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Styles">
          <Row gap="var(--lq-space-16)">
            <Caption>Frosted material</Caption>
            <Popover defaultOpen>
              <Popover.Trigger aria-label="Open frosted panel">Frosted</Popover.Trigger>
              <Popover.Content aria-label="Frosted panel" material="frosted">
                <button type="button">Frosted item</button>
              </Popover.Content>
            </Popover>
          </Row>
          <Row gap="var(--lq-space-16)">
            <Caption>Regular material (default)</Caption>
            <Popover defaultOpen>
              <Popover.Trigger aria-label="Open regular panel">Regular</Popover.Trigger>
              <Popover.Content aria-label="Regular panel" material="regular">
                <button type="button">Regular item</button>
              </Popover.Content>
            </Popover>
          </Row>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}

/**
 * Playground — all props exposed via Storybook Controls. Use the Controls
 * panel to toggle open, modal, and other options.
 */
export const Playground: Story = {
  render: (args) => (
    <Popover {...args}>
      <Popover.Trigger aria-label="Playground trigger">Playground</Popover.Trigger>
      <Popover.Content aria-label="Playground panel">
        <Stack gap="var(--lq-space-8)">
          <button type="button">Option A</button>
          <button type="button">Option B</button>
          <button type="button">Option C</button>
        </Stack>
      </Popover.Content>
    </Popover>
  ),
}

/**
 * Disabled — the trigger is disabled; clicking it produces no panel. Matches
 * the verify behaviour from the understand.md brief
 * (menu/sim-brief.md lines 60-66).
 */
export const Disabled: Story = {
  render: () => (
    <Stack>
      <SectionCard>
        <StorySection title="States & Content">
          <Row gap="var(--lq-space-16)">
            <Caption>Disabled trigger — no panel on click</Caption>
            <Popover>
              <Popover.Trigger disabled aria-label="Disabled menu">
                Disabled
              </Popover.Trigger>
              <Popover.Content aria-label="Should not appear">
                <button type="button">Hidden item</button>
              </Popover.Content>
            </Popover>
          </Row>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}

/**
 * Controlled — open state owned by the parent; useful for consumers that need
 * to drive the open state programmatically (e.g. a split-button primary action
 * that opens only from the disclosure chevron).
 */
export const Controlled: Story = {
  render: () => {
    const [open, setOpen] = useState(false)
    return (
      <Stack>
        <SectionCard>
          <StorySection title="States & Content">
            <Row gap="var(--lq-space-16)">
              <Caption>Controlled (open={String(open)})</Caption>
              <Popover open={open} onOpenChange={setOpen}>
                <Popover.Trigger aria-label="Controlled menu">Controlled</Popover.Trigger>
                <Popover.Content aria-label="Controlled panel">
                  <Stack gap="var(--lq-space-8)">
                    <button type="button" onClick={() => setOpen(false)}>
                      Close me
                    </button>
                  </Stack>
                </Popover.Content>
              </Popover>
            </Row>
          </StorySection>
        </SectionCard>
      </Stack>
    )
  },
}
