"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { type ReactElement, StrictMode, useState } from "react"
import { LabeledContent } from "../components/labeled-content/labeled-content"

const LONG_VALUE = `https://example.com/${"identifier".repeat(12)}`

function Draft({ id }: { readonly id: string }): ReactElement {
  const [value, setValue] = useState(id)
  return <input aria-label={`Draft ${id}`} value={value} onChange={(event) => setValue(event.target.value)} />
}

export function LabeledContentRegressionFixture(): ReactElement {
  const [ids, setIds] = useState(["a", "b"])
  const [revision, setRevision] = useState(0)
  const [shown, setShown] = useState(true)
  const [submits, setSubmits] = useState(0)
  return (
    <StrictMode>
      <main data-testid="labeled-content-reflow" style={{ padding: "1rem" }}>
        <section data-testid="default-rows">
          <LabeledContent label="Version" value="2.6.0" />
          <LabeledContent label="Server" value={LONG_VALUE} />
          <LabeledContent label={"Descriptor".repeat(15)} value="Ready" />
          <LabeledContent
            label="Lange übersetzte Bezeichnung für die Speicherkapazität"
            value="Verfügbarer Speicherplatz auf diesem Computer"
          />
          <LabeledContent label={<span>Rich value</span>}>
            <a href="https://example.com">{LONG_VALUE}</a>
          </LabeledContent>
          <LabeledContent label={<span>Rich label</span>}>
            <time dateTime="2026-07-07">7 Jul 2026</time>
          </LabeledContent>
          <div dir="rtl">
            <LabeledContent label="الإصدار" value="2.6.0" />
            <LabeledContent label="الخادم" value={LONG_VALUE} />
            <div dir="ltr">
              <LabeledContent label="Nested" value="LTR" />
            </div>
          </div>
        </section>
        <section data-testid="wrap-overrides">
          <LabeledContent label="No wrap" value="Several words" valueProps={{ wrap: "nowrap" }} />
          <LabeledContent label="Break words" value={LONG_VALUE} valueProps={{ wrap: "breakWord" }} />
          <LabeledContent label="Balanced" value="Several words" valueProps={{ wrap: "balance" }} />
          <LabeledContent label="Pretty" value="Several words" valueProps={{ wrap: "pretty" }} />
        </section>
        <button type="button" onClick={() => setIds((current) => [...current].reverse())}>
          Reorder
        </button>
        <button type="button" onClick={() => setRevision((current) => current + 1)}>
          Rerender
        </button>
        <button type="button" onClick={() => setShown((current) => !current)}>
          Toggle rows
        </button>
        <output data-testid="revision">{revision}</output>
        <section data-testid="draft-rows">
          {shown &&
            ids.map((id) => (
              <div key={id} data-draft={id}>
                <LabeledContent label={`Editor ${id}`} align={revision % 2 ? "center" : "baseline"}>
                  <Draft id={id} />
                </LabeledContent>
              </div>
            ))}
        </section>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setSubmits((current) => current + 1)
          }}
        >
          <LabeledContent label="Form draft" align="center">
            <input aria-label="Form draft" name="draft" defaultValue="original" />
          </LabeledContent>
          <button type="submit">Submit</button>
          <button type="reset">Reset</button>
        </form>
        <output data-testid="submits">{submits}</output>
      </main>
    </StrictMode>
  )
}

const meta = { title: "Internal/LabeledContent reflow", component: LabeledContentRegressionFixture } satisfies Meta<
  typeof LabeledContentRegressionFixture
>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
