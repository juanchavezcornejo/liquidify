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
        <Button aria-label="Undo" onClick={() => setLastAction("Undo")}>
          Undo
        </Button>
        <Button aria-label="Redo" onClick={() => setLastAction("Redo")}>
          Redo
        </Button>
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
              <Button aria-label="Copy" leadingIcon={<Icon name="copy" />}>
                Copy
              </Button>
              <Button aria-label="Delete">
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
                aria-label="Add"
                leadingIcon={
                  <Icon name="plus" glyph={<path fill="currentColor" d="M5 11h6V5h2v6h6v2h-6v6h-2v-6H5z" />} />
                }
              >
                Add
              </Button>
              <Button aria-label="More">More</Button>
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
              <Button aria-label="Add">Add</Button>
              <Button aria-label="More">More</Button>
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
                <Button aria-label="Share" leadingIcon={<Icon name="share" />}>
                  Share
                </Button>
                <Button aria-label="Copy" leadingIcon={<Icon name="copy" />}>
                  Copy
                </Button>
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
                <Button aria-label="Undo">Undo</Button>
                <Button aria-label="Redo">Redo</Button>
              </ControlGroup>
            ))}
          </Stack>
        </Block>
      </StoryBlock>
      <StoryBlock title="States" details="Group disabling, per-action disabling and inherited tint.">
        <Block>
          <Stack>
            <ControlGroup label="Disabled" disabled>
              <Button aria-label="Undo">Undo</Button>
              <Button aria-label="Redo">Redo</Button>
            </ControlGroup>
            <Button aria-label="Disabled Button reference" variant="glassProminent" disabled>
              Disabled Button reference
            </Button>
            <ControlGroup label="Unavailable action">
              <Button aria-label="Undo">Undo</Button>
              <Button aria-label="Redo" disabled>
                Redo
              </Button>
            </ControlGroup>
            <ControlGroup label="Tint" tint="indigo">
              <Button aria-label="Copy">Copy</Button>
              <Button aria-label="Paste">Paste</Button>
            </ControlGroup>
          </Stack>
        </Block>
      </StoryBlock>
    </Stack>
  ),
}

export const NarrowPlacement: Story = {
  args: { children: null, size: "large" },
  render: ({ children: _children, ...args }) => {
    const [lastAction, setLastAction] = useState("None")
    return (
      <Stack>
        <Caption>
          Each capsule stays horizontal. Split additional actions into named groups in a wrapping row so complete groups
          can move onto another line. Check the available width with translated labels and larger text.
        </Caption>
        <Row>
          <ControlGroup {...args} aria-label="History">
            <Button aria-label="Undo" onClick={() => setLastAction("Undo")}>
              Undo
            </Button>
            <Button aria-label="Redo" onClick={() => setLastAction("Redo")}>
              Redo
            </Button>
          </ControlGroup>
          <ControlGroup {...args} aria-label="Clipboard">
            <Button aria-label="Copy" onClick={() => setLastAction("Copy")}>
              Copy
            </Button>
            <Button aria-label="Paste" onClick={() => setLastAction("Paste")}>
              Paste
            </Button>
          </ControlGroup>
        </Row>
        <Text>Last action: {lastAction}</Text>
      </Stack>
    )
  },
}
