import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Icon } from "../../icon"
import { Stack, StoryBlock } from "../../story-kit"
import { Label } from "../label/label"
import { LabeledContent } from "../labeled-content/labeled-content"
import { Toggle } from "../toggle/toggle"
import { Panel } from "./panel"

/**
 * Panel gallery — the catalog page across its three locked StorySections
 * (spec ## Anatomy).
 *
 * A no-props wrapper (mirroring GroupBox's gallery pattern) sidesteps
 * Storybook's `args` typing, since `PanelProps.children` is required — a
 * fixed, per-section composition rather than a single args-driven instance.
 * No in-story provider wrappers — the dark scheme is the Storybook global
 * toggle (ADR-0020) — and no story styling beyond the sanctioned `story-kit`
 * primitives.
 *
 * The `Styles` section is the load-bearing one: it puts the three `material`
 * tiers side by side so the glass axis — the whole reason Panel ships apart
 * from the opaque GroupBox — is visible in one frame.
 */
const PanelGallery = (): ReactElement => (
  <Stack>
    <StoryBlock
      title="Content"
      details="The canonical string-title glass card: Panel('Account') at the default material, wrapping two LabeledContent rows (Name … Ada Lovelace, Plan … Pro)."
    >
      <Panel label="Account">
        <Stack gap="var(--lq-space-12)">
          <LabeledContent label="Name" value="Ada Lovelace" />
          <LabeledContent label="Plan" value="Pro" />
        </Stack>
      </Panel>
    </StoryBlock>

    <StoryBlock
      title="Icons"
      details={
        "The node-label shape: a <Label> (doc.text glyph + \"Terms\") composed as the Panel label, wrapping a LabeledContent agree-to-terms row. labelProps carries Panel's headline/semibold/secondary heading typography — an element label bypasses Panel's own TextLabel styling, so Label owns it."
      }
    >
      <Panel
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
      </Panel>
    </StoryBlock>

    <StoryBlock
      title="Styles"
      details="The same panel across the three material values (frosted · regular · clear), so the glass-material axis is visible side by side — the axis that distinguishes Panel from the opaque GroupBox."
    >
      <Stack gap="var(--lq-space-16)">
        <Panel label="Frosted" material="frosted">
          <LabeledContent label="Blur" value="Heaviest" />
        </Panel>
        <Panel label="Regular" material="regular">
          <LabeledContent label="Blur" value="Standard" />
        </Panel>
        <Panel label="Clear" material="clear">
          <LabeledContent label="Blur" value="Lightest" />
        </Panel>
      </Stack>
    </StoryBlock>
  </Stack>
)

const meta = {
  title: "Presentational/Panel",
  component: PanelGallery,
} satisfies Meta<typeof PanelGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
