import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { Row, StoryBlock } from "../../story-kit"
import { Label } from "./label"

/**
 * Label gallery — the icon + title pairing, presentational and glass-free
 * (spec.md ## Anatomy). The `Default` page is the `variant` sweep spec.md's
 * Anatomy note calls for: the three `labelStyle(_:)` values side by side. No
 * in-story `<Theme>` wrapper — the dark scheme is the Storybook global toggle
 * (ADR-0020) — and no story styling beyond the sanctioned `story-kit`
 * primitives.
 */

// A named constant (not an inline string literal) so the `title:` key in
// `args` below carries an `identifier` value node, not a `string` one — keeps
// the AST-based `story_sections` checker's meta-`title` detection unambiguous,
// since Label is the first component whose own prop is *also* named `title`.
const DEFAULT_TITLE = "Settings"

const meta = {
  title: "Presentational/Label",
  component: Label,
  // Required `title` means every Story needs args; supplying meta-level args
  // covers the autodocs props table even though `Default` uses a custom render.
  args: {
    title: DEFAULT_TITLE,
    icon: <Icon name="gear" />,
    variant: "titleAndIcon",
  },
  argTypes: {
    title: { control: "text" },
    // `icon`/`titleProps` are ReactNode / object-shaped props — no meaningful
    // literal control, so they're hidden from the Controls table rather than
    // left to Storybook's auto-inferred (and unusable) object control.
    icon: { control: false },
    variant: {
      control: "radio",
      options: ["titleAndIcon", "iconOnly", "titleOnly"],
    },
    as: {
      control: "select",
      options: ["span", "div", "p", "b", "strong", "i", "em", "pre", "code", "sup", "sub"],
    },
    titleProps: { control: false },
  },
} satisfies Meta<typeof Label>

export default meta

type Story = StoryObj<typeof meta>

/**
 * The default page: the three `variant` values side by side — `titleAndIcon`
 * (both visible), `iconOnly` (title visually hidden but still the accessible
 * name — VoiceOver still reads "Settings"), `titleOnly` (icon dropped from the
 * DOM entirely, not merely hidden). Per spec.md ## Anatomy's Styles note.
 */
export const Default: Story = {
  render: () => (
    <StoryBlock
      title="Styles"
      details="The three variant values side by side: titleAndIcon (both visible), iconOnly (title visually hidden but still the accessible name — VoiceOver still reads 'Settings'), titleOnly (icon dropped from the DOM entirely, not merely hidden)."
    >
      <Row gap="var(--lq-space-24)">
        <Label title="Settings" icon={<Icon name="gear" />} variant="titleAndIcon" />
        <Label title="Settings" icon={<Icon name="gear" />} variant="iconOnly" />
        <Label title="Settings" icon={<Icon name="gear" />} variant="titleOnly" />
      </Row>
    </StoryBlock>
  ),
}
