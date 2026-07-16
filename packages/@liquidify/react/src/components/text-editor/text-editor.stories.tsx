import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Block, Caption, Grid, Stack, StoryBlock } from "../../story-kit"
// TEMPORARY (Phase-5 staging): the TextEditor CSS lives in the staging file
// `src/styles/phase5/text-editor.css` (outside the forbidden shared
// `styles.css` aggregate and the GENERATED `styles/components/` dir). Importing
// it here lets Storybook + the e2e harness render the real surface without
// touching a shared file. The serial lander merges the staging rules into
// `styles.css` and removes both the file AND this import.
import "../../styles/phase5/text-editor.css"
import { TextEditor } from "./text-editor"

const meta = {
  title: "Controls/TextEditor",
  component: TextEditor,
  args: { "aria-label": "Notes" },
  argTypes: {
    value: { control: "text" },
    defaultValue: { control: "text" },
    disabled: { control: "boolean" },
    rows: { control: "number" },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof TextEditor>

export default meta

type Story = StoryObj<typeof meta>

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
                <TextEditor aria-label={`${tint} tint`} tint={tint} defaultValue="Aa" rows={2} />
                <Caption>{tint}</Caption>
              </Stack>
            ))}
          </Grid>
        </Block>
      </StoryBlock>
    </Stack>
  ),
}
