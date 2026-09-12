"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Block, Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { Text } from "../text/text"
import { ControlGroup, type ControlGroupProps } from "./control-group"

const meta = {
  title: "Controls/ControlGroup",
  component: ControlGroup,
  argTypes: {
    size: { control: "select", options: ["small", "regular", "large"] },
    disabled: { control: "boolean" },
    separators: { control: "boolean" },
    prominent: { control: "boolean" },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof ControlGroup>

export default meta
type Story = StoryObj<typeof meta>

const HistoryActions = (props: Omit<ControlGroupProps, "children">) => {
  const [lastAction, setLastAction] = useState("None")
  return (
    <Stack>
      <ControlGroup {...props} aria-label="History">
        <Button onPress={() => setLastAction("Undo")}>Undo</Button>
        <Button onPress={() => setLastAction("Redo")}>Redo</Button>
      </ControlGroup>
      <Text>Last action: {lastAction}</Text>
    </Stack>
  )
}

export const Default: Story = {
  args: { children: null, prominent: false, separators: true, disabled: false, size: "regular" },
  render: ({ children: _children, ...args }) => (
    <Stack>
      <StoryBlock title="Content" details="Independent actions in a single capsule, with native keyboard navigation.">
        <Block>
          <HistoryActions {...args} />
        </Block>
      </StoryBlock>
      <StoryBlock title="Icons" details="Icon-only actions and icons alongside text use existing Button composition.">
        <Block>
          <Stack>
            <ControlGroup aria-label="Zoom">
              <Button
                aria-label="Zoom out"
                leadingIcon={<Icon name="minus" glyph={<path fill="currentColor" d="M5 11h14v2H5z" />} />}
              />
              <Button
                aria-label="Zoom in"
                leadingIcon={
                  <Icon name="plus" glyph={<path fill="currentColor" d="M5 11h6V5h2v6h6v2h-6v6h-2v-6H5z" />} />
                }
              />
            </ControlGroup>
            <ControlGroup aria-label="Clipboard" separators={false}>
              <Button leadingIcon={<Icon name="copy" />}>Copy</Button>
              <Button>
                <Icon name="trash" />
                Delete
              </Button>
            </ControlGroup>
          </Stack>
        </Block>
      </StoryBlock>
      <StoryBlock
        title="Styles"
        details="Prominent shared pills use Button tint and enlargement. Separators are optional."
      >
        <Block>
          <Stack>
            <ControlGroup aria-label="Prominent actions" prominent tint="indigo">
              <Button
                leadingIcon={
                  <Icon name="plus" glyph={<path fill="currentColor" d="M5 11h6V5h2v6h6v2h-6v6h-2v-6H5z" />} />
                }
              >
                Add
              </Button>
              <Button>More</Button>
            </ControlGroup>
            <ControlGroup aria-label="Prominent without separators" prominent separators={false} tint="indigo">
              <Button
                aria-label="Decrease"
                leadingIcon={<Icon name="minus" glyph={<path fill="currentColor" d="M5 11h14v2H5z" />} />}
              />
              <Button
                aria-label="Increase"
                leadingIcon={
                  <Icon name="plus" glyph={<path fill="currentColor" d="M5 11h6V5h2v6h6v2h-6v6h-2v-6H5z" />} />
                }
              />
            </ControlGroup>
            <ControlGroup aria-label="Prominent disabled" prominent disabled>
              <Button>Add</Button>
              <Button>More</Button>
            </ControlGroup>
          </Stack>
        </Block>
      </StoryBlock>
      <StoryBlock
        title="Tint palette"
        details="Button’s full system tint palette, with matching keyboard focus outlines."
      >
        <Row gap="var(--lq-space-8)">
          {LIQUID_COLORS.map((tint) => (
            <Stack key={tint} gap="var(--lq-space-8)" align="center">
              <ControlGroup aria-label={`${tint} actions`} prominent tint={tint}>
                <Button leadingIcon={<Icon name="share" />}>Share</Button>
                <Button leadingIcon={<Icon name="copy" />}>Copy</Button>
              </ControlGroup>
              <Caption>{tint}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>
      <StoryBlock title="Sizes" details="Shared Button sizes: small, regular and large.">
        <Block>
          <Stack>
            {(["small", "regular", "large"] as const).map((size) => (
              <ControlGroup key={size} size={size} label={size}>
                <Button>Undo</Button>
                <Button>Redo</Button>
              </ControlGroup>
            ))}
          </Stack>
        </Block>
      </StoryBlock>
      <StoryBlock title="States" details="Group disabling, per-action disabling and inherited tint.">
        <Block>
          <Stack>
            <ControlGroup label="Disabled" disabled>
              <Button>Undo</Button>
              <Button>Redo</Button>
            </ControlGroup>
            <Button variant="glassProminent" disabled>
              Disabled Button reference
            </Button>
            <ControlGroup label="Unavailable action">
              <Button>Undo</Button>
              <Button disabled>Redo</Button>
            </ControlGroup>
            <ControlGroup label="Tint" tint="indigo">
              <Button>Copy</Button>
              <Button>Paste</Button>
            </ControlGroup>
          </Stack>
        </Block>
      </StoryBlock>
    </Stack>
  ),
}
