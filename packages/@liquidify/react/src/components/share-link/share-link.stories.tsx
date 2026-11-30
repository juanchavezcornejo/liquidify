import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import type { ButtonVariant } from "../button/button"
import { ShareLink } from "./share-link"

const meta = {
  title: "Controls/ShareLink",
  component: ShareLink,
  args: { "aria-label": "Share", item: "https://liquidify.dev", subject: "Liquidify" },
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
  },
} satisfies Meta<typeof ShareLink>

export default meta

type Story = StoryObj<typeof meta>

const VARIANTS: readonly ButtonVariant[] = [
  "automatic",
  "plain",
  "bordered",
  "borderedProminent",
  "borderless",
  "glass",
  "glassProminent",
  "translucent",
]

const SIZES = ["small", "regular", "large"] as const

const renderPage: Story["render"] = (args) => (
  <Stack>
    <StoryBlock
      title="Styles"
      details="ShareLink delegates its surface to Button — the same seven variants; automatic adapts to context, glass and glassProminent apply the Liquid Glass material."
    >
      <Row gap="var(--lq-space-16)">
        {VARIANTS.map((variant) => (
          <Stack key={variant} gap="var(--lq-space-8)" align="center">
            <ShareLink {...args} variant={variant} />
            <Caption>{variant}</Caption>
          </Stack>
        ))}
      </Row>
    </StoryBlock>

    {/* States — the enabled/disabled pair the per-state visual baselines
        (state_baselines gate, share-link.e2e.spec) capture. Each carries an
        explicit aria-label so it stays addressable on a page where every other
        sample also renders the default "Share" label. */}
    <StoryBlock
      title="States"
      details="The glass surface enabled and disabled — disabled dims the label and glyph and blocks both the press feedback and the share invocation."
    >
      <Row gap="var(--lq-space-16)">
        <Stack gap="var(--lq-space-8)" align="center">
          <ShareLink {...args} variant="glass" aria-label="Share enabled" />
          <Caption>enabled</Caption>
        </Stack>
        <Stack gap="var(--lq-space-8)" align="center">
          <ShareLink {...args} variant="glass" disabled aria-label="Share disabled" />
          <Caption>disabled</Caption>
        </Stack>
      </Row>
    </StoryBlock>

    <StoryBlock title="Sizes" details="Three controlSize steps — small, regular, large — on the bordered surface.">
      <Row gap="var(--lq-space-16)">
        {SIZES.map((size) => (
          <Stack key={size} gap="var(--lq-space-8)" align="center">
            <ShareLink {...args} variant="bordered" size={size} />
            <Caption>{size}</Caption>
          </Stack>
        ))}
      </Row>
    </StoryBlock>

    <StoryBlock title="Tint palette" details="The restricted accent palette on the prominent glass surface.">
      <Row gap="var(--lq-space-16)">
        {LIQUID_COLORS.map((tint) => (
          <Stack key={tint} gap="var(--lq-space-8)" align="center">
            <ShareLink {...args} variant="glassProminent" tint={tint} />
            <Caption>{tint}</Caption>
          </Stack>
        ))}
      </Row>
    </StoryBlock>

    {/* Translucent — the SwiftUI .toggleStyle(.button) "on" capsule as a
        ShareLink style: a tint-accent fill mixed toward transparent so the glass
        refracts through it, with a matching accent label. Shown across the full
        palette (the same tint set the prominent Tints section uses). */}
    <StoryBlock title="Translucent" details="The translucent tint capsule across the full accent palette.">
      <Row gap="var(--lq-space-16)">
        {LIQUID_COLORS.map((tint) => (
          <Stack key={tint} gap="var(--lq-space-8)" align="center">
            <ShareLink {...args} variant="translucent" tint={tint} />
            <Caption>{tint}</Caption>
          </Stack>
        ))}
      </Row>
    </StoryBlock>

    {/* Icons — mirrors the Button page's Icons section (leading / trailing /
        icon-only), adapted to the share glyph and share-relevant labels. The
        glyph inherits label colour (currentColor) via PressableSurface. The
        icon-only trigger takes its accessible name from aria-label. */}
    <StoryBlock
      title="Icons"
      details="Leading, trailing, and icon-only slots — the share glyph inherits label colour via currentColor through PressableContent."
    >
      <Row gap="var(--lq-space-16)">
        <Stack gap="var(--lq-space-8)" align="center">
          <ShareLink {...args} aria-label="Share" variant="bordered" leadingIcon={<Icon name="share" />}>
            Share
          </ShareLink>
          <Caption>leading</Caption>
        </Stack>
        <Stack gap="var(--lq-space-8)" align="center">
          <ShareLink {...args} aria-label="Send" variant="bordered" trailingIcon={<Icon name="share" />}>
            Send
          </ShareLink>
          <Caption>trailing</Caption>
        </Stack>
        <Stack gap="var(--lq-space-8)" align="center">
          <ShareLink {...args} variant="bordered" leadingIcon={<Icon name="share" />} aria-label="Share" />
          <Caption>icon-only</Caption>
        </Stack>
      </Row>
    </StoryBlock>
  </Stack>
)

// Default — the full ShareLink surface tour (SwiftUI ShareLink across axes),
// including the enabled/disabled pair the per-state visual baselines capture.
export const Default: Story = { render: renderPage }
