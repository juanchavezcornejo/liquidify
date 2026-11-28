import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import type { ButtonVariant } from "../button/button"
import { Text } from "../text/text"
import { Link, type LinkNavigationProps } from "./link"

/**
 * A compass glyph standing in for "open in browser" — self-drawn (circle +
 * diamond needle), not a registered {@link IconName}. Deliberately routed
 * through Icon's `glyph` custom path rather than the registry: an actual
 * Safari-brand glyph is Apple-trademarked art the {@link ICON_GLYPHS} registry
 * cannot bundle (see the registry's LICENSING note in `icon.tsx`), which makes
 * this the canonical real-world case for the explicit custom/fallback path.
 */
// Stroked with explicit `currentColor` (not the `.lq-icon-wave` class) — ADR-0020
// bans `className` in catalog stories; the glyph still recolours with the Link's
// label the same way a registered `.lq-icon-wave` glyph would.
const compassGlyph = (
  <>
    <circle stroke="currentColor" fill="none" strokeWidth="2" cx="12" cy="12" r="9" />
    <path
      stroke="currentColor"
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="m14.5 9.5-2 5-5 2 2-5z"
    />
  </>
)

/**
 * Link gallery. Link always renders an `<a>`; its `variant` selects the surface
 * — `"inline"` (the default) is a Text-like inline link that flows inside a
 * `<Text>` run, and the glass variants render the composed Button's Liquid Glass
 * surface (the same containers ShareLink ships: Styles / Sizes / Tint palette /
 * Translucent / Icons). No in-story `<Theme>` wrapper — the dark scheme is the
 * Storybook global toggle (ADR-0020) — and no story styling beyond the
 * sanctioned `story-kit` primitives.
 */
const meta = {
  title: "Controls/Link",
  component: Link,
  args: { href: "https://developer.apple.com", "aria-label": "Link" },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "inline",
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
} satisfies Meta<typeof Link>

export default meta

type Story = StoryObj<typeof meta>

// The glass variants — the full ButtonVariant set (everything but "inline").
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

const renderPage: Story["render"] = (rawArgs) => {
  // Every gallery cell below supplies `href` (the meta-level default) — the
  // navigation arm. Storybook's inferred `args` type spans the full
  // discriminated `LinkProps` union; narrow it once here so the JSX spreads
  // below resolve against a single arm instead of confusing TS's union-prop
  // spread resolution.
  const args = rawArgs as LinkNavigationProps
  return (
    <Stack>
      {/* Inline — the default surface. A Link with variant="inline" renders a
        Text-like anchor that inherits the surrounding typography, so it drops
        into the middle of a <Text> run. This is the signature Link surface. */}
      <StoryBlock
        title="Inline"
        details="The default surface — an accent anchor that inherits the ambient typography and flows inside a <Text> run. tint recolours the link."
      >
        <Stack gap="var(--lq-space-8)">
          <Text>
            Read the{" "}
            <Link {...args} aria-label="documentation" variant="inline">
              documentation
            </Link>{" "}
            before you begin, then jump to the{" "}
            <Link {...args} aria-label="API reference" variant="inline" tint="pink">
              API reference
            </Link>{" "}
            or open it in a{" "}
            <Link {...args} aria-label="new tab" variant="inline" target="_blank" newTabLabel="(opens in new tab)">
              new tab
            </Link>
            .
          </Text>
        </Stack>
      </StoryBlock>

      {/* Styles — the glass variants, mirroring ShareLink's Styles container:
        automatic adapts to context; glass / glassProminent apply the Liquid
        Glass material. */}
      <StoryBlock
        title="Styles"
        details="The glass variants — Link delegates its surface to Button; automatic adapts to context, glass and glassProminent apply the Liquid Glass material."
      >
        <Row gap="var(--lq-space-16)">
          {VARIANTS.map((variant) => (
            <Stack key={variant} gap="var(--lq-space-8)" align="center">
              <Link {...args} aria-label="Visit" variant={variant}>
                Visit
              </Link>
              <Caption>{variant}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>

      <StoryBlock
        title="States & Content"
        details="The bordered surface disabled — aria-disabled, navigation + handlers suppressed."
      >
        <Link {...args} aria-label="Disabled" variant="bordered" disabled>
          Disabled
        </Link>
      </StoryBlock>

      <StoryBlock
        title="Sizes"
        details="Three controlSize steps — small, regular, large — on the bordered surface (glass variants only)."
      >
        <Row gap="var(--lq-space-16)">
          {SIZES.map((size) => (
            <Stack key={size} gap="var(--lq-space-8)" align="center">
              <Link {...args} aria-label="Visit" variant="bordered" size={size}>
                Visit
              </Link>
              <Caption>{size}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>

      <StoryBlock title="Tint palette" details="The restricted accent palette on the prominent glass surface.">
        <Row gap="var(--lq-space-16)">
          {LIQUID_COLORS.map((tint) => (
            <Stack key={tint} gap="var(--lq-space-8)" align="center">
              <Link {...args} aria-label="Visit" variant="glassProminent" tint={tint}>
                Visit
              </Link>
              <Caption>{tint}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>

      {/* Translucent — the tint-accent capsule mixed toward transparent so the
        glass refracts through it, across the full accent palette. */}
      <StoryBlock title="Translucent" details="The translucent tint capsule across the full accent palette.">
        <Row gap="var(--lq-space-16)">
          {LIQUID_COLORS.map((tint) => (
            <Stack key={tint} gap="var(--lq-space-8)" align="center">
              <Link {...args} aria-label="Visit" variant="translucent" tint={tint}>
                Visit
              </Link>
              <Caption>{tint}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>

      {/* Icons — leading / trailing / icon-only, on the glass surface. The glyph
        inherits label colour via currentColor through PressableContent; the
        icon-only trigger takes its accessible name from aria-label. */}
      <StoryBlock
        title="Icons"
        details="Leading, trailing, and icon-only slots on the glass surface — the glyph inherits label colour via currentColor through PressableContent."
      >
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <Link
              {...args}
              aria-label="Docs"
              variant="bordered"
              leadingIcon={<Icon glyph={compassGlyph} name="safari" />}
            >
              Docs
            </Link>
            <Caption>leading</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Link
              {...args}
              aria-label="Open"
              variant="bordered"
              trailingIcon={<Icon glyph={compassGlyph} name="safari" />}
            >
              Open
            </Link>
            <Caption>trailing</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Link
              {...args}
              variant="bordered"
              leadingIcon={<Icon glyph={compassGlyph} name="safari" />}
              aria-label="Open Safari"
            />
            <Caption>icon-only</Caption>
          </Stack>
        </Row>
      </StoryBlock>
    </Stack>
  )
}

// Default — the full Link surface tour (inline + glass variants across axes).
export const Default: Story = { render: renderPage }

export const InlineAction: Story = {
  render: () => (
    <Link aria-label="Inline action" as="button" onClick={() => {}}>
      Inline action
    </Link>
  ),
}
