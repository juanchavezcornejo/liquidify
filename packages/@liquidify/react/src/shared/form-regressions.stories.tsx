"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { type ReactElement, StrictMode, useEffect, useRef, useState } from "react"
import { Form } from "../components/form/form"

const DraftRow = ({ id }: { readonly id: string }): ReactElement => {
  const [value, setValue] = useState(id)
  return (
    <div data-row-id={id}>
      <input aria-label={`Draft ${id}`} value={value} onChange={(event) => setValue(event.target.value)} />
      <input aria-label={`Uncontrolled ${id}`} defaultValue={id} />
    </div>
  )
}

export function FormRegressionFixture({
  variant = "body",
  strict = false,
}: {
  readonly variant?: "body" | "section" | "native"
  readonly strict?: boolean
}): ReactElement {
  const [ids, setIds] = useState(["a", "b", "c"])
  const [revision, setRevision] = useState(0)
  const sectionRef = useRef<HTMLDivElement>(null)
  const [refTarget, setRefTarget] = useState("")
  useEffect(() => {
    if (variant === "section") {
      setRefTarget(`${sectionRef.current?.className}:${sectionRef.current?.getAttribute("role")}`)
    }
  }, [variant])
  const rows = ids.map((id) => <DraftRow key={id} id={id} />)
  const content =
    variant === "native" ? (
      <div data-testid="native-rows">{rows}</div>
    ) : (
      <Form>
        {variant === "body" ? (
          <Form.Body>{rows}</Form.Body>
        ) : (
          <Form.Section title="Profile" footer="Drafts stay with their rows." ref={sectionRef}>
            {rows}
          </Form.Section>
        )}
      </Form>
    )
  return (
    <main data-testid="form-regressions">
      {strict ? <StrictMode>{content}</StrictMode> : content}
      <button
        type="button"
        onClick={() =>
          setIds((current) => {
            const [first, second, ...rest] = current
            return first === undefined || second === undefined ? current : [second, first, ...rest]
          })
        }
      >
        Reorder
      </button>
      <button type="button" onClick={() => setIds((current) => ["x", ...current])}>
        Prepend
      </button>
      <button type="button" onClick={() => setIds((current) => current.slice(1))}>
        Remove first
      </button>
      <button type="button" onClick={() => setRevision((current) => current + 1)}>
        Rerender
      </button>
      <output data-testid="revision">{revision}</output>
      <output data-testid="section-ref">{refTarget}</output>
    </main>
  )
}

const meta = {
  title: "Internal/Form regressions",
  component: FormRegressionFixture,
  excludeStories: ["FormRegressionFixture"],
} satisfies Meta<typeof FormRegressionFixture>
export default meta
type Story = StoryObj<typeof meta>
export const Body: Story = {}
export const Section: Story = { args: { variant: "section" } }
export const Native: Story = { args: { variant: "native" } }
export const StrictBody: Story = { args: { strict: true } }
export const StrictSection: Story = { args: { variant: "section", strict: true } }

function ConditionalRowsFixture({ variant }: { readonly variant: "section" | "body" | "native" }): ReactElement {
  const [showFirst, setShowFirst] = useState(false)
  const rows = [
    showFirst && <DraftRow key="a" id="a" />,
    null,
    <DraftRow key="b" id="b" />,
    false,
    <DraftRow key="c" id="c" />,
    null,
  ]
  return (
    <main data-testid="conditional-rows">
      {variant === "native" ? (
        <div data-testid="native-rows">{rows}</div>
      ) : variant === "body" ? (
        <Form.Body>{rows}</Form.Body>
      ) : (
        <Form.Section title="Conditional rows">{rows}</Form.Section>
      )}
      <button type="button" onClick={() => setShowFirst((current) => !current)}>
        Toggle first row
      </button>
    </main>
  )
}

export const ConditionalSection: Story = { render: () => <ConditionalRowsFixture variant="section" /> }
export const ConditionalBody: Story = { render: () => <ConditionalRowsFixture variant="body" /> }
export const ConditionalNative: Story = { render: () => <ConditionalRowsFixture variant="native" /> }
