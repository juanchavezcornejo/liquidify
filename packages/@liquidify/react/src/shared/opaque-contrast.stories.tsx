"use client"

import { IncreaseContrast, LiquidTokenProvider } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Form, Section } from "../components/form/form"
import { GroupBox } from "../components/group-box/group-box"
import { Text } from "../components/text/text"
import { Stack } from "../story-kit"

function OpaqueContrastFixture() {
  const [level, setLevel] = useState<"auto" | "on" | "off">("auto")
  return (
    <Stack>
      <button type="button" onClick={() => setLevel("on")}>
        Force HC
      </button>
      <button type="button" onClick={() => setLevel("off")}>
        Use normal colors
      </button>
      <button type="button" onClick={() => setLevel("auto")}>
        Follow OS
      </button>
      <GroupBox label="Normal sibling">Unaffected sibling</GroupBox>
      <IncreaseContrast level={level}>
        <GroupBox label="Account">
          <label>
            Draft
            <input defaultValue="retained draft" />
          </label>
          <IncreaseContrast level="off">
            <GroupBox label="Local normal">
              <IncreaseContrast level="on">
                <GroupBox label="Local HC">Nested on</GroupBox>
              </IncreaseContrast>
            </GroupBox>
          </IncreaseContrast>
          <IncreaseContrast level="auto">
            <GroupBox label="Local auto">Follow OS</GroupBox>
          </IncreaseContrast>
        </GroupBox>
        <GroupBox label="Primary override" labelProps={{ color: "primary", weight: "bold" }}>
          Caller typography
        </GroupBox>
        <GroupBox label={<Text color="secondary">Composite secondary</Text>}>Node label</GroupBox>
        <Form>
          <Section title="Section heading">
            <Text color="secondary">Section content</Text>
          </Section>
        </Form>
        <Form>
          <Form.Header>Form heading</Form.Header>
          <Form.Body>
            <Text color="secondary">Form body</Text>
          </Form.Body>
        </Form>
      </IncreaseContrast>
      <LiquidTokenProvider
        tokens={{
          "--lq-color-label-secondary-light": "rgb(48, 80, 112)",
          "--lq-color-label-secondary-ic-light": "rgb(16, 32, 48)",
        }}
      >
        <IncreaseContrast level="on">
          <GroupBox label="Custom HC">
            <IncreaseContrast level="off">
              <GroupBox label="Custom normal">Scoped reset</GroupBox>
            </IncreaseContrast>
          </GroupBox>
        </IncreaseContrast>
      </LiquidTokenProvider>
    </Stack>
  )
}

const meta = { title: "Internal/Opaque contrast", component: OpaqueContrastFixture, tags: ["internal"] } satisfies Meta<
  typeof OpaqueContrastFixture
>
export default meta
export const Scopes: StoryObj<typeof meta> = {}
