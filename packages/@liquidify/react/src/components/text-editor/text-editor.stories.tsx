"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Block, Caption, Grid, Stack, StoryBlock } from "../../story-kit"
import { TextEditor } from "./text-editor"

const meta = {
  title: "Controls/TextEditor",
  component: TextEditor,
  args: { "aria-label": "Notes" },
  argTypes: {
    value: { control: "text" },
    defaultValue: { control: "text" },
    disabled: { control: "boolean" },
    sizing: { control: "select", options: ["fixed", "relative", "content"] },
    resizable: { control: "select", options: ["none", "vertical"] },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof TextEditor>

export default meta

type Story = StoryObj<typeof meta>

// Enough lines to overflow a three-row region, so the difference between the
// three sizing modes is visible at rest rather than only while typing.
const LONG_TEXT = [
  "The wind bends and the grass yields.",
  "Water finds the lowest ground.",
  "Stone stays until the river disagrees.",
  "Nothing here is in a hurry.",
  "The valley keeps its own time.",
].join("\n")

// A controlled, live example — owns its own text state so `value` +
// `onChange` drive the editor from real typing, not a fixed defaultValue
// snapshot.
const LiveTextEditor = () => {
  const [text, setText] = useState("Edit me…")
  return (
    <Stack gap="var(--lq-space-8)">
      <TextEditor aria-label="Controlled notes" value={text} onChange={setText} />
      <Caption>{text.length} characters</Caption>
    </Stack>
  )
}

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders TextEditors 1:1 with the engine;
    // layout and prose come only from sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <StoryBlock
        title="States & Content"
        details="Enabled (editable) and disabled editors, mirroring the demo's two DemoSections."
      >
        <Block>
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <TextEditor aria-label="Editable" defaultValue={"The wind bends and\nthe grass yields."} />
              <Caption>editable</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextEditor aria-label="Disabled" disabled defaultValue="Disabled content" />
              <Caption>disabled</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="All 13 system tints on the caret and selection accent — each editor seeded with 'Aa' to show the accent colour."
      >
        <Block>
          <Grid cols={2} gap="var(--lq-space-8)" colSize="1fr">
            {LIQUID_COLORS.map((tint) => (
              <Stack key={tint} gap="var(--lq-space-8)">
                <TextEditor aria-label={`${tint} tint`} tint={tint} defaultValue="Aa" lineLimit={{ min: 2, max: 2 }} />
                <Caption>{tint}</Caption>
              </Stack>
            ))}
          </Grid>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Rows"
        details="The sizing axis over a shared lineLimit of 3…6 rows: fixed pins the region and scrolls, relative grows to the max then scrolls, content grows uncapped. The last editor opts into the web-only vertical resize handle."
      >
        <Block>
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <TextEditor aria-label="Fixed" sizing="fixed" lineLimit={{ min: 3, max: 6 }} defaultValue={LONG_TEXT} />
              <Caption>fixed — pinned at 3 rows, content scrolls</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextEditor
                aria-label="Relative"
                sizing="relative"
                lineLimit={{ min: 3, max: 6 }}
                defaultValue={LONG_TEXT}
              />
              <Caption>relative — grows 3 → 6 rows, then scrolls</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextEditor
                aria-label="Content"
                sizing="content"
                lineLimit={{ min: 3, max: 6 }}
                defaultValue={LONG_TEXT}
              />
              <Caption>content — grows to fit every line, uncapped</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextEditor
                aria-label="Resizable"
                sizing="fixed"
                resizable="vertical"
                lineLimit={{ min: 3, max: 6 }}
                defaultValue={LONG_TEXT}
              />
              <Caption>resizable="vertical" — drag the handle to grow the region</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, controlled editor — value + onChange round-trip through parent state; the caption mirrors the committed character count."
      >
        <Block>
          <LiveTextEditor />
        </Block>
      </StoryBlock>
    </Stack>
  ),
}
