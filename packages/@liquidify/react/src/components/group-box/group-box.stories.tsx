import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Icon } from "../../icon"
import { Stack, StoryBlock } from "../../story-kit"
import { Label } from "../label/label"
import { LabeledContent } from "../labeled-content/labeled-content"
import { ProgressIndicator } from "../progress-indicator/progress-indicator"
import { Toggle } from "../toggle/toggle"
import { GroupBox } from "./group-box"

/**
 * GroupBox gallery — the catalog page across its three demo-app sections
 * (spec ## Anatomy).
 *
 * A no-props wrapper (mirroring EmptyState's gallery pattern) sidesteps
 * Storybook's `args` typing, since `GroupBoxProps.children` is required — a
 * fixed, per-section composition rather than a single args-driven instance.
 * No in-story provider wrappers — the dark scheme is the Storybook global
 * toggle (ADR-0020) — and no story styling beyond the sanctioned `story-kit`
 * primitives.
 */
const GroupBoxGallery = (): ReactElement => (
  <Stack>
    <StoryBlock
      title="Content"
      details={
        'The "Labeled" section verbatim: GroupBox("Account") wrapping two LabeledContent rows (Name … Ada Lovelace, Plan … Pro).'
      }
    >
      <GroupBox label="Account">
        <Stack gap="var(--lq-space-12)">
          <LabeledContent label="Name" value="Ada Lovelace" />
          <LabeledContent label="Plan" value="Pro" />
        </Stack>
      </GroupBox>
    </StoryBlock>

    <StoryBlock
      title="Icons"
      details={
        'The "Label with icon" section: a <Label> (doc.text glyph + "Terms") composed as the GroupBox label, wrapping a LabeledContent agree-to-terms row. labelProps carries GroupBox\'s headline/semibold/secondary heading typography — an element label bypasses GroupBox\'s own TextLabel styling, so Label owns it.'
      }
    >
      <GroupBox
        label={
          <Label
            title="Terms"
            icon={<Icon name="doc.text" />}
            labelProps={{ variant: "headline", weight: "semibold", color: "secondary" }}
          />
        }
      >
        <LabeledContent label="I agree to the terms" align="center">
          <Toggle aria-label="I agree to the terms" />
        </LabeledContent>
      </GroupBox>
    </StoryBlock>

    <StoryBlock
      title="Layout"
      details={
        'The "Nested" section: an outer GroupBox("Storage") wrapping a label-less inner GroupBox hosting a ProgressIndicator, demonstrating the two-tier elevation fill.'
      }
    >
      <GroupBox label="Storage">
        <GroupBox>
          <ProgressIndicator variant="linear" value={0.62} aria-label="Storage used" />
        </GroupBox>
      </GroupBox>
    </StoryBlock>
  </Stack>
)

const meta = {
  title: "Presentational/GroupBox",
  component: GroupBoxGallery,
} satisfies Meta<typeof GroupBoxGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
