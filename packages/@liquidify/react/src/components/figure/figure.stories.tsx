"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Block, Stack, StoryBlock } from "../../story-kit"
import { Figure } from "./figure"

const meta = { title: "Composed/Figure", component: Figure } satisfies Meta<typeof Figure>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="Content" details="Compose semantic content with native attributes and library presentation.">
      <Figure caption="A supplied diagram">
        <svg viewBox="0 0 400 100" role="img" aria-label="Blue rectangle">
          <rect width="400" height="100" fill="lightblue" />
        </svg>
      </Figure>
    </StoryBlock>
  ),
}

function CaptionRegression() {
  const [rich, setRich] = useState(false)
  const [count, setCount] = useState(0)
  return (
    <StoryBlock title="Content" details="Long captions, overrides and caller-owned child state.">
      <Block>
        <Stack>
          <button type="button" onClick={() => setRich(!rich)}>
            Change caption
          </button>
          <Figure id="figure-long" caption={"W".repeat(180)}>
            <svg viewBox="0 0 400 100" role="img" aria-label="Blue rectangle">
              <rect width="400" height="100" fill="lightblue" />
            </svg>
          </Figure>
          <Figure id="figure-rtl" dir="rtl" lang="ar" caption={"تقرير_2026_".repeat(30)}>
            محتوى
          </Figure>
          <Figure id="figure-nowrap" caption={"W".repeat(180)} captionProps={{ wrap: "nowrap" }}>
            Explicit no-wrap
          </Figure>
          <Figure id="figure-state" caption={rich ? <em>Rich caption</em> : "Plain caption"}>
            <button type="button" onClick={() => setCount(count + 1)}>
              Count {count}
            </button>
          </Figure>
        </Stack>
      </Block>
    </StoryBlock>
  )
}

export const CaptionContracts: StoryObj<typeof meta> = { render: () => <CaptionRegression /> }
