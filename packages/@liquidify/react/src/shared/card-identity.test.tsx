/**
 * Mutation-Probe: return the first Card row without its Fragment; moving a
 * keyed row across index zero resets its draft and replaces the input node.
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { type ReactElement, type ReactNode, StrictMode, useState } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { Form } from "../components/form/form"
import { Card } from "./card"

afterEach(cleanup)

const DraftRow = ({ id }: { readonly id: string }): ReactElement => {
  const [draft, setDraft] = useState(id)
  return (
    <div data-row-id={id}>
      <input aria-label={`Draft ${id}`} value={draft} onChange={(event) => setDraft(event.target.value)} />
      <input aria-label={`Uncontrolled ${id}`} defaultValue={id} />
    </div>
  )
}

const shells = {
  native: (rows: ReactNode) => <div>{rows}</div>,
  card: (rows: ReactNode) => <Card>{rows}</Card>,
  "card without separators": (rows: ReactNode) => <Card separators={false}>{rows}</Card>,
  "Form.Body": (rows: ReactNode) => (
    <Form>
      <Form.Body>{rows}</Form.Body>
    </Form>
  ),
  "Form.Section": (rows: ReactNode) => (
    <Form>
      <Form.Section title="Profile">{rows}</Form.Section>
    </Form>
  ),
}
const scenarios = [
  { name: "reorder", initial: ["a", "b", "c"], next: ["b", "a", "c"], focus: "a" },
  { name: "prepend", initial: ["a", "b", "c"], next: ["x", "a", "b", "c"], focus: "a" },
  { name: "remove first", initial: ["a", "b", "c"], next: ["b", "c"], focus: "b" },
  { name: "ordinary rerender", initial: ["a", "b", "c"], next: ["a", "b", "c"], focus: "a" },
] as const

for (const strict of [false, true]) {
  describe(`keyed Card consumers (${strict ? "StrictMode" : "ordinary"})`, () => {
    for (const [name, shell] of Object.entries(shells)) {
      for (const scenario of scenarios) {
        it(`${name}: ${scenario.name} preserves drafts, nodes, focus and selection`, () => {
          const view = (ids: readonly string[]) => {
            const tree = shell(ids.map((id) => <DraftRow key={id} id={id} />))
            return strict ? <StrictMode>{tree}</StrictMode> : tree
          }
          const { rerender, container } = render(view(scenario.initial))
          const originals = new Map<string, { draft: HTMLInputElement; uncontrolled: HTMLInputElement }>(
            scenario.initial.map((id) => {
              const draft = screen.getByRole("textbox", { name: `Draft ${id}` }) as HTMLInputElement
              const uncontrolled = screen.getByRole("textbox", {
                name: `Uncontrolled ${id}`,
              }) as HTMLInputElement
              fireEvent.change(draft, { target: { value: `typed ${id} draft` } })
              fireEvent.change(uncontrolled, { target: { value: `native ${id} draft` } })
              return [id, { draft, uncontrolled }] as const
            }),
          )
          const focusedRow = originals.get(scenario.focus)
          if (!focusedRow) throw new Error("Missing focused fixture row")
          const focused = focusedRow.draft
          focused.focus()
          focused.setSelectionRange(2, 7)
          rerender(view(scenario.next))
          for (const id of scenario.next) {
            const original = originals.get(id)
            if (!original) continue
            expect(screen.getByRole("textbox", { name: `Draft ${id}` })).toBe(original.draft)
            expect(original.draft).toHaveValue(`typed ${id} draft`)
            expect(screen.getByRole("textbox", { name: `Uncontrolled ${id}` })).toBe(original.uncontrolled)
            expect(original.uncontrolled).toHaveValue(`native ${id} draft`)
          }
          expect(focused).toHaveFocus()
          expect([focused.selectionStart, focused.selectionEnd]).toEqual([2, 7])
          const separators = name === "native" || name === "card without separators" ? 0 : scenario.next.length - 1
          expect(container.querySelectorAll(".lq-divider")).toHaveLength(separators)
          const card = container.querySelector(".lq-card")
          if (card) {
            expect(card.firstElementChild).toHaveAttribute("data-row-id", scenario.next[0])
            expect(card.lastElementChild).toHaveAttribute("data-row-id", scenario.next.at(-1))
          }
        })
      }
    }
  })
}

it("Form root preserves keyed Body drafts and header associations on group reorder", () => {
  const view = (ids: readonly string[]) => (
    <StrictMode>
      <Form>
        {ids.flatMap((id) => [
          <Form.Header key={`${id}-header`}>{id}</Form.Header>,
          <Form.Body key={`${id}-body`}>
            <DraftRow id={id} />
          </Form.Body>,
        ])}
      </Form>
    </StrictMode>
  )
  const { rerender, container } = render(view(["a", "b"]))
  const draft = screen.getByRole("textbox", { name: "Draft a" })
  fireEvent.change(draft, { target: { value: "group draft" } })
  rerender(view(["b", "a"]))
  expect(screen.getByRole("textbox", { name: "Draft a" })).toBe(draft)
  expect(draft).toHaveValue("group draft")
  for (const body of container.querySelectorAll(".lq-form-body")) {
    const headerId = body.getAttribute("aria-labelledby")
    if (!headerId) throw new Error("Missing Body header association")
    const header = document.getElementById(headerId)
    expect(header?.textContent).toBe(body.querySelector("[data-row-id]")?.getAttribute("data-row-id"))
  }
})
