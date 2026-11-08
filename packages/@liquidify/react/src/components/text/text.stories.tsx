import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import {
  Text,
  type TextColor,
  type TextLineHeight,
  type TextStyle,
  type TextTracking,
  type TextTransform,
  type TextWeight,
  type TextWrap,
} from "./text"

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
    color: { control: "inline-radio", options: ["primary", "secondary", "tertiary", "quaternary", "inherit"] },
    tint: { control: "select", options: LIQUID_COLORS },
    italic: { control: "boolean" },
    lineHeight: { control: "inline-radio", options: ["tight", "standard", "relaxed", "loose"] },
    tracking: { control: "inline-radio", options: ["tight", "standard", "wide"] },
    transform: { control: "inline-radio", options: ["uppercase", "lowercase", "capitalize"] },
    wrap: { control: "inline-radio", options: ["nowrap", "balance", "pretty", "breakWord"] },
    as: {
      control: "select",
      options: ["span", "div", "p", "b", "strong", "i", "em", "pre", "code", "sup", "sub"],
    },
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

const COLORS: readonly TextColor[] = ["primary", "secondary", "tertiary", "quaternary", "inherit"]
const LEADINGS: readonly TextLineHeight[] = ["tight", "standard", "relaxed", "loose"]
const TRACKINGS: readonly TextTracking[] = ["tight", "standard", "wide"]
const TRANSFORMS: readonly TextTransform[] = ["uppercase", "lowercase", "capitalize"]
const WRAPS: readonly TextWrap[] = ["nowrap", "balance", "pretty", "breakWord"]

const PARAGRAPH =
  "Liquid Glass renders text on Apple's Dynamic Type ramp, so every line stays legible across light and dark."
const LONG_TOKEN = "supercalifragilisticexpialidocious—pneumonoultramicroscopicsilicovolcanoconiosis"

export const Default: Story = {
  render: () => (
    // No wrapper styling: layout + prose come only from the sanctioned story-kit
    // primitives (ADR-0020); Text renders 1:1 with the engine tokens.
    <Stack>
      <StoryBlock
        title="Styles"
        details="The eleven Apple Font.TextStyle ramps (largeTitle … caption2), the nine Font.Weight steps, italic, and text case."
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
          <Row gap="var(--lq-space-16)">
            <Text italic>Italic body text</Text>
            {TRANSFORMS.map((transform) => (
              <Stack key={transform} gap="var(--lq-space-4)" align="center">
                <Text transform={transform}>Aa bc</Text>
                <Caption>{transform}</Caption>
              </Stack>
            ))}
          </Row>
        </Stack>
      </StoryBlock>

      <StoryBlock
        title="Palette"
        details="The four Apple label-colour roles — primary, secondary, tertiary, quaternary — plus inherit, the host-colour seam (ADR-0028)."
      >
        <Stack gap="var(--lq-space-8)">
          {COLORS.map((color) => (
            <Text key={color} color={color}>
              {color === "inherit"
                ? "inherit — takes the surrounding host's colour"
                : `${color} label — de-emphasis increases down the hierarchy.`}
            </Text>
          ))}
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
        title="Leading"
        details="The lineHeight scale (SwiftUI .lineSpacing) — overrides the variant's baked line-height."
      >
        <Row gap="var(--lq-space-16)">
          {LEADINGS.map((lineHeight) => (
            <Stack key={lineHeight} gap="var(--lq-space-4)">
              <Text as="p" variant="footnote" lineHeight={lineHeight}>
                {PARAGRAPH}
              </Text>
              <Caption>{lineHeight}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Tracking"
        details="The tracking scale (SwiftUI .tracking) — overrides the variant's baked letter-spacing."
      >
        <Stack gap="var(--lq-space-8)">
          {TRACKINGS.map((tracking) => (
            <Stack key={tracking} gap="var(--lq-space-4)">
              <Text variant="title2" tracking={tracking}>
                Tracking {tracking}
              </Text>
              <Caption>{tracking}</Caption>
            </Stack>
          ))}
        </Stack>
      </StoryBlock>

      <StoryBlock
        title="Content"
        details="Wrapping behaviours and all eleven polymorphic `as` elements with the right HTML semantics."
      >
        <Stack gap="var(--lq-space-12)">
          <Stack gap="var(--lq-space-8)">
            {WRAPS.map((wrap) => (
              <Stack key={wrap} gap="var(--lq-space-4)">
                <Text wrap={wrap}>{`${wrap}: ${LONG_TOKEN}`}</Text>
                <Caption>{wrap}</Caption>
              </Stack>
            ))}
          </Stack>
          <Text as="p">
            A paragraph rendered as a real <Text as="strong">&lt;strong&gt;</Text>, <Text as="b">&lt;b&gt;</Text>,{" "}
            <Text as="em">&lt;em&gt;</Text>, and <Text as="i">&lt;i&gt;</Text>, with inline{" "}
            <Text as="code">code()</Text>, x<Text as="sup">2</Text>, and H<Text as="sub">2</Text>O.
          </Text>
          <Text as="div">A block rendered as a real &lt;div&gt;.</Text>
          <Text as="pre">A block rendered as a real &lt;pre&gt;.</Text>
        </Stack>
      </StoryBlock>
    </Stack>
  ),
}

export const SemanticHeading: Story = {
  render: () => (
    <Text as="h2" variant="title" id="semantic-heading">
      Semantic heading
    </Text>
  ),
}

export const ComposedTypography: Story = {
  render: () => (
    <StoryBlock title="Content" details="Responsive recipes and monospaced native semantics share the Text primitive.">
      <Text as="h2" variant="headline" responsiveStyle="title" weight="semibold" lineHeight="standard">
        Responsive title
      </Text>
      <Text as="p">
        Inline{" "}
        <Text as="code" variant="inherit" fontDesign="monospaced" color="inherit">
          source()
        </Text>{" "}
        inherits the surrounding type size.
      </Text>
    </StoryBlock>
  ),
}
