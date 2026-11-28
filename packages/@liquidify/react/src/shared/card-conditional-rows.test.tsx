/** Mutation-Probe: count raw Children.map indexes; empty children create phantom separators. */
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { type ReactNode, StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it } from "vitest"
import { Form, Section } from "../components/form/form"
import { GroupBox } from "../components/group-box/group-box"
import { Card } from "./card"

afterEach(cleanup)

const shells = {
  Card: (children: ReactNode) => <Card>{children}</Card>,
  Section: (children: ReactNode) => <Section title="Rows">{children}</Section>,
  "Form.Body": (children: ReactNode) => <Form.Body>{children}</Form.Body>,
}

for (const [name, shell] of Object.entries(shells)) {
  describe(`${name} conditional rows`, () => {
    it("draws one separator for two rows surrounded by empty children", () => {
      const { container } = render(
        shell([false, null, undefined, true, "", <p key="a">A</p>, null, false, <p key="b">B</p>, null]),
      )
      const card = container.querySelector(".lq-card")
      if (!card) throw new Error("Expected a rendered card")
      expect(card.querySelectorAll(".lq-divider")).toHaveLength(1)
      expect(card.firstElementChild).toHaveTextContent("A")
      expect(card.lastElementChild).toHaveTextContent("B")
    })

    it("renders no rules for entirely empty content", () => {
      const { container } = render(shell([null, undefined, false, true, ""]))
      expect(container.querySelector(".lq-card")).toBeEmptyDOMElement()
    })

    it("retains zero and nonempty text as row content", () => {
      const { container } = render(shell([null, 0, false, "Text", undefined]))
      const card = container.querySelector(".lq-card")
      if (!card) throw new Error("Expected a rendered card")
      expect(card.textContent).toBe("0Text")
      expect(card.querySelectorAll(".lq-divider")).toHaveLength(1)
    })

    it("preserves direct Fragment semantics", () => {
      const { container } = render(
        shell([
          <span key="a">A</span>,
          <span key="b">
            <>B</>
          </span>,
        ]),
      )
      expect(container.querySelectorAll(".lq-divider")).toHaveLength(1)
      cleanup()
      const view = render(
        shell(
          <>
            <span>A</span>
            <span>B</span>
          </>,
        ),
      )
      expect(view.container.querySelectorAll(".lq-divider")).toHaveLength(0)
    })

    it("omits empty-child rules during server rendering", () => {
      const markup = renderToString(shell([false, <p key="a">A</p>, null, <p key="b">B</p>, false]))
      expect(markup.match(/role="separator"/g)).toHaveLength(1)
    })

    for (const strict of [false, true]) {
      it(`preserves input nodes, drafts and focus as the first row toggles (${strict ? "StrictMode" : "ordinary"})`, () => {
        const view = (showFirst: boolean) => {
          const content = shell([
            showFirst && <input key="a" aria-label="First" defaultValue="a" />,
            null,
            <input key="b" aria-label="Retained" defaultValue="b" />,
            false,
          ])
          return strict ? <StrictMode>{content}</StrictMode> : content
        }
        const { rerender, container } = render(view(true))
        const retained = screen.getByRole("textbox", { name: "Retained" }) as HTMLInputElement
        fireEvent.change(retained, { target: { value: "kept draft" } })
        retained.focus()
        retained.setSelectionRange(1, 5)
        for (const showFirst of [false, true, false]) {
          rerender(view(showFirst))
          expect(screen.getByRole("textbox", { name: "Retained" })).toBe(retained)
          expect(retained).toHaveValue("kept draft")
          expect(retained).toHaveFocus()
          expect([retained.selectionStart, retained.selectionEnd]).toEqual([1, 5])
          expect(container.querySelectorAll(".lq-divider")).toHaveLength(showFirst ? 1 : 0)
        }
      })
    }
  })
}

it("leaves separator-free Card and GroupBox content unchanged", () => {
  const { container } = render(
    <>
      <Card separators={false}>
        {false}
        <p>A</p>
        {null}
        <p>B</p>
      </Card>
      <GroupBox label="Group">
        {false}
        <p>C</p>
        {null}
        <p>D</p>
      </GroupBox>
    </>,
  )
  expect(container.querySelectorAll(".lq-divider")).toHaveLength(0)
  expect(container).toHaveTextContent("ABGroupCD")
})
