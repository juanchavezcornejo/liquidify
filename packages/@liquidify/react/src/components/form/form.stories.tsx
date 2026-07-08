import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Stack, StoryBlock } from "../../story-kit"
import { LabeledContent } from "../labeled-content/labeled-content"
import { Picker } from "../picker/picker"
import { Slider } from "../slider/slider"
import { Text } from "../text/text"
import { Toggle } from "../toggle/toggle"
import { Form, Section } from "./form"

const THEME_ITEMS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "auto", label: "Automatic" },
]

/**
 * Form / Section gallery (`Presentational/Form`). Three StorySections, each a
 * different way to use the pair:
 * - `Layout` — a full settings screen: `Form` wrapping stacked `Section` cards.
 * - `Content` — the `Section` header/footer shape variants in isolation.
 * - `Rows` — the same screen hand-built from the composable `Form.Header` /
 *   `Form.Body` / `Form.Body.Row` / `Form.Footer` parts.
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
        'A settings screen: a Form wrapping stacked Section cards. Each Section groups related rows — LabeledContent, Picker, Toggle, Slider — under a title, with an optional footer note. pageBackground="hidden" lets the page backdrop show through the gaps between cards.'
      }
    >
      <Form pageBackground="hidden">
        <Section title="Profile">
          <LabeledContent label="Name" value="Ada Lovelace" />
          <Picker items={THEME_ITEMS} aria-label="Theme" defaultValue="auto" />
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
      <Stack gap="var(--lq-space-24)">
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
      </Stack>
    </StoryBlock>

    <StoryBlock
      title="Rows"
      details="Building rows by hand with the composable parts — Form.Header, Form.Body, Form.Body.Row, Form.Footer — instead of a Section. Each Form.Body.Row holds a leading label that grows and a trailing value or control that hugs the edge. A Form.Header before a body labels it; a Form.Footer after it adds a note."
    >
      <Form pageBackground="hidden">
        <Form.Header>Profile</Form.Header>
        <Form.Body>
          <Form.Body.Row>
            <Text>Name</Text>
            <Text color="secondary">Ada Lovelace</Text>
          </Form.Body.Row>
          <Form.Body.Row>
            <Text>Theme</Text>
            <Picker items={THEME_ITEMS} aria-label="Theme" defaultValue="auto" />
          </Form.Body.Row>
        </Form.Body>
        <Form.Header>Preferences</Form.Header>
        <Form.Body>
          <Form.Body.Row>
            <Text>Notifications</Text>
            <Toggle aria-label="Notifications" defaultChecked />
          </Form.Body.Row>
          <Form.Body.Row>
            <Text>Volume</Text>
            <Slider aria-label="Volume" defaultValue={0.6} />
          </Form.Body.Row>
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
