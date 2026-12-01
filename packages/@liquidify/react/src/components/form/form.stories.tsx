"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { type ReactElement, useState } from "react"
import { Form, Section } from "../../families/form"
import { Stack, StoryBlock } from "../../story-kit"
import { LabeledContent } from "../labeled-content/labeled-content"
import { Picker } from "../picker/picker"
import { Slider } from "../slider/slider"
import { Toggle } from "../toggle/toggle"

const THEME_ITEMS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "auto", label: "Automatic" },
]

function ThemePicker() {
  const [value, setValue] = useState("auto")
  const label = THEME_ITEMS.find((item) => item.value === value)?.label ?? value
  return <Picker items={THEME_ITEMS} aria-label={`Theme: ${label}`} value={value} onChange={setValue} />
}

/**
 * Form / Section gallery (`Presentational/Form`). Three StorySections, each a
 * different way to use the pair:
 * - `Layout` — a full settings screen: `Form` wrapping stacked `Section` cards.
 * - `Content` — the `Section` header/footer shape variants in isolation.
 * - `Rows` — the same screen hand-built from the composable `Form.Header` /
 *   `Form.Body` / `Form.Footer` parts, each row a `LabeledContent`.
 *
 * A no-props wrapper component, because both `FormProps.children` and
 * `SectionProps.children` are required — the page is a fixed composition, not a
 * single args-driven instance. Dark scheme is the Storybook global toggle
 * (ADR-0020); no story styling beyond the `story-kit` primitives.
 */
const FormGallery = (): ReactElement => (
  <Stack>
    <StoryBlock
      title="Layout"
      details={
        "A settings screen: a Form wrapping stacked Section cards. Each Section groups related rows — LabeledContent, Picker, Toggle, Slider — under a title, with an optional footer note. Form's root is always transparent, so the page backdrop shows through the gaps between cards."
      }
    >
      <Form>
        <Section title="Profile">
          <LabeledContent label="Name" value="Ada Lovelace" />
          <ThemePicker />
        </Section>
        <Section header="Preferences" footer="Applies to this device only.">
          <Toggle aria-label="Notifications" defaultChecked />
          <Slider aria-label="Volume" defaultValue={0.6} />
        </Section>
      </Form>
    </StoryBlock>

    <StoryBlock
      title="Content"
      details="The Section header/footer shapes, chosen by which props you pass: title alone (a titled card), header + footer (a title plus a footnote), or neither (a bare, unlabelled card). Rows inside a card are separated automatically."
    >
      <Form>
        <Section title="Profile">
          <LabeledContent label="Name" value="Ada Lovelace" />
          <LabeledContent label="Role" value="Engineer" />
        </Section>
        <Section header="Sync" footer="Applies to this device only.">
          <Toggle aria-label="Sync over cellular" defaultChecked />
        </Section>
        <Section>
          <LabeledContent label="Version" value="2.6.0" />
        </Section>
      </Form>
    </StoryBlock>

    <StoryBlock
      title="Rows"
      details="Building rows by hand with the composable parts — Form.Header, Form.Body, Form.Footer — instead of a Section. Each row is a LabeledContent: a leading label that grows and a trailing value or control that hugs the edge (align='center' seats a control). A Form.Header before a body labels it; a Form.Footer after it adds a note."
    >
      <Form>
        <Form.Header>Profile</Form.Header>
        <Form.Body>
          <LabeledContent label="Name" value="Ada Lovelace" />
          <LabeledContent label="Theme" align="center">
            <ThemePicker />
          </LabeledContent>
        </Form.Body>
        <Form.Header>Preferences</Form.Header>
        <Form.Body>
          <LabeledContent label="Notifications" align="center">
            <Toggle aria-label="Notifications" defaultChecked />
          </LabeledContent>
          <LabeledContent label="Volume" align="center">
            <Slider aria-label="Volume" defaultValue={0.6} />
          </LabeledContent>
        </Form.Body>
        <Form.Footer>Applies to this device only.</Form.Footer>
      </Form>
    </StoryBlock>
  </Stack>
)

const meta = {
  title: "Presentational/Form",
  component: FormGallery,
} satisfies Meta<typeof FormGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
