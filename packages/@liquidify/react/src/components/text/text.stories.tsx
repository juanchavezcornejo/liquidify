import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { Text, type TextStyle, type TextWeight } from "./text"

const meta = {
  title: "Presentational/Text",
  component: Text,
  args: { children: "The quick brown fox" },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "largeTitle",
        "title",
        "title2",
        "title3",
        "headline",
        "subheadline",
        "body",
        "callout",
        "footnote",
        "caption",
        "caption2",
      ],
    },
    weight: {
      control: "select",
      options: ["ultraLight", "thin", "light", "regular", "medium", "semibold", "bold", "heavy", "black"],
    },
    color: { control: "inline-radio", options: ["primary", "secondary"] },
    tint: { control: "select", options: LIQUID_COLORS },
    italic: { control: "boolean" },
    as: { control: "select", options: ["span", "p", "strong", "em", "code"] },
  },
} satisfies Meta<typeof Text>

export default meta

type Story = StoryObj<typeof meta>

const RAMP: readonly TextStyle[] = [
  "largeTitle",
  "title",
  "title2",
  "title3",
  "headline",
  "subheadline",
  "body",
  "callout",
  "footnote",
  "caption",
  "caption2",
]

const WEIGHTS: readonly TextWeight[] = [
  "ultraLight",
  "thin",
  "light",
  "regular",
  "medium",
  "semibold",
  "bold",
  "heavy",
  "black",
]

export const Default: Story = {
  render: () => (
    // No wrapper styling: layout + prose come only from the sanctioned story-kit
    // primitives (ADR-0020); Text renders 1:1 with the engine tokens.
    <Stack>
      <StoryBlock
        title="Styles"
        details="The eleven Apple Font.TextStyle ramps (largeTitle … caption2), then the nine Font.Weight steps at body size."
      >
        <Stack gap="var(--lq-space-12)">
          <Stack gap="var(--lq-space-8)">
            {RAMP.map((variant) => (
              <Text key={variant} variant={variant}>
                {variant}
              </Text>
            ))}
          </Stack>
          <Row gap="var(--lq-space-16)">
            {WEIGHTS.map((weight) => (
              <Stack key={weight} gap="var(--lq-space-4)" align="center">
                <Text weight={weight}>Aa</Text>
                <Caption>{weight}</Caption>
              </Stack>
            ))}
          </Row>
        </Stack>
      </StoryBlock>

      <StoryBlock
        title="Palette"
        details="The two semantic label roles — primary (default) and secondary (de-emphasised)."
      >
        <Stack gap="var(--lq-space-8)">
          <Text color="primary">Primary label — the resting text colour.</Text>
          <Text color="secondary">Secondary label — de-emphasised supporting text.</Text>
        </Stack>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="Body text across the thirteen system-colour tints — the SwiftUI .foregroundStyle(Color.<hue>) analogue."
      >
        <Row gap="var(--lq-space-12)" justify="center">
          {LIQUID_COLORS.map((tint) => (
            <Stack key={tint} gap="var(--lq-space-4)" align="center">
              <Text tint={tint} weight="semibold">
                Aa
              </Text>
              <Caption>{tint}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Content"
        details="Polymorphic `as` carries the right HTML semantics; `italic` slants the type."
      >
        <Stack gap="var(--lq-space-8)">
          <Text as="p">
            A paragraph rendered as a real <Text as="strong">&lt;strong&gt;</Text> and <Text as="em">&lt;em&gt;</Text>{" "}
            with inline <Text as="code">code()</Text>.
          </Text>
          <Text italic>Italic body text.</Text>
        </Stack>
      </StoryBlock>
    </Stack>
  ),
}
