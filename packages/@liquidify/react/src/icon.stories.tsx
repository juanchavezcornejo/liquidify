import type { Meta, StoryObj } from "@storybook/react"
import type { ComponentType } from "react"
import { ICON_NAMES, Icon, type IconProps } from "./icon"
import { LIQUID_COLORS } from "./liquid-component-props"
import { Caption, Grid, Row, Stack, StoryBlock } from "./story-kit"

// `Icon` is generic (its call signature is keyed off the literal `name` value
// to enforce the registered-name/`glyph` XOR at compile time — see icon.tsx).
// Storybook's `Meta<T>` needs a concrete, non-generic component type to infer
// `args`/`argTypes` against; cast through the documented `IconProps` union
// for the story's typing only — the runtime component below is still `Icon`.
const IconForStory = Icon as unknown as ComponentType<IconProps>

const meta = {
  title: "Presentational/Icon",
  component: IconForStory,
  args: { name: "volume" },
  argTypes: {
    name: { control: "select", options: ICON_NAMES },
    tint: { control: "select", options: LIQUID_COLORS },
    "aria-label": { control: "text" },
  },
} satisfies Meta<typeof IconForStory>

export default meta

type Story = StoryObj<typeof meta>

/**
 * The Icon surface on one page — the full glyph set, the tint axis, and the
 * explicit custom-glyph path.
 *
 * - **Gallery** — every registered glyph, filled dynamically from
 *   {@link ICON_NAMES} so a newly-registered glyph appears here with no edit to
 *   this story. Each cell captions the `name` you pass to `<Icon name="…" />`.
 * - **Tints** — the SwiftUI `.tint(_:)` analogue; `currentColor` fill means one
 *   glyph recolours across the whole restricted {@link LIQUID_COLORS} palette.
 * - **Custom glyph** — a non-registered glyph via the explicit `glyph?: ReactNode`
 *   prop (audit §7): `name` is now strict, so anything outside {@link ICON_NAMES}
 *   routes through `glyph` instead of the old any-string fallback.
 */
export const Default: Story = {
  render: () => (
    <Stack>
      <StoryBlock
        title="Every registered glyph"
        details="Self-drawn / permissively-licensed glyphs — no Apple SF Symbol paths. `name` is a strict, registered IconName."
      >
        <Grid cols={5}>
          {ICON_NAMES.map((name) => (
            <Stack key={name} gap="var(--lq-space-8)" align="center">
              <Icon name={name} />
              <Caption>{name}</Caption>
            </Stack>
          ))}
        </Grid>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="The same glyph resolved through every LiquidColor via data-tint; the default (untinted) glyph uses label-primary."
      >
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <Icon name="gear" />
            <Caption>default</Caption>
          </Stack>
          {LIQUID_COLORS.map((tint) => (
            <Stack key={tint} gap="var(--lq-space-8)" align="center">
              <Icon name="gear" tint={tint} />
              <Caption>{tint}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Custom glyph"
        details="A non-registered glyph via the explicit glyph prop — bring-your-own SVG inner content, mutually exclusive with a registered name."
      >
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <Icon
              glyph={
                <path
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 2 4 6v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10V6z"
                />
              }
              name="brand-shield"
            />
            <Caption>glyph="brand-shield"</Caption>
          </Stack>
        </Row>
      </StoryBlock>
    </Stack>
  ),
}

/** Canonical glyph sizes without consumer CSS. */
export const Sizes = {
  render: () => (
    <>
      {(["mini", "small", "regular", "large", "xlarge"] as const).map((size) => (
        <Icon key={size} name="volume" size={size} />
      ))}
    </>
  ),
}
