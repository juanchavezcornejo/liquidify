/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { StrictMode, useState } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Alert } from "../components/alert/alert"
import { TextField } from "../components/text-field/text-field"

afterEach(() => {
  cleanup()
  document.documentElement.removeAttribute("dir")
  vi.restoreAllMocks()
})

// Mutation-Probe: remove Overlay's composing-Escape guard; the draft is unmounted and close fires.
describe("Alert composition dismissal", () => {
  for (const field of ["native", "TextField"] as const) {
    for (const controlled of [false, true]) {
      for (const fallback of [false, true]) {
        it(`${field}, ${controlled ? "controlled" : "uncontrolled"}, ${fallback ? "229" : "isComposing"} retains the draft`, () => {
          const onOpenChange = vi.fn()
          // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
          const Fixture = () => {
            const [value, setValue] = useState("seed")
            const valueProps = controlled ? { value, onChange: setValue } : { defaultValue: "seed" }
            return (
              <Alert
                title="Rename"
                defaultOpen
                onOpenChange={onOpenChange}
                actions={[{ id: "cancel", label: "Cancel" }]}
              >
                {field === "TextField" ? (
                  <TextField aria-label="Draft" {...valueProps} />
                ) : (
                  <input
                    aria-label="Draft"
                    {...(controlled
                      ? {
                          value,
                          onChange: (event: React.ChangeEvent<HTMLInputElement>) => setValue(event.target.value),
                        }
                      : { defaultValue: "seed" })}
                  />
                )}
                <output>{value}</output>
              </Alert>
            )
          }
          render(
            <StrictMode>
              <Fixture />
            </StrictMode>,
          )
          const input = screen.getByRole("textbox", { name: "Draft" })
          fireEvent.change(input, { target: { value: "候補 draft" } })
          fireEvent.compositionStart(input)
          const event = new KeyboardEvent("keydown", {
            key: "Escape",
            bubbles: true,
            cancelable: true,
            isComposing: !fallback,
            keyCode: fallback ? 229 : 27,
          })
          fireEvent(input, event)
          expect(event.defaultPrevented).toBe(false)
          expect(onOpenChange).not.toHaveBeenCalled()
          expect(screen.getByRole("textbox", { name: "Draft" })).toBe(input)
          expect(input).toHaveValue("候補 draft")
          if (controlled) expect(screen.getByText("候補 draft", { selector: "output" })).toBeInTheDocument()
          fireEvent.compositionEnd(input)
          // Use the dialog action as the ordinary dismissal origin: TextField owns its own Escape shortcut.
          const ordinary = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
          fireEvent(screen.getByRole("button", { name: "Cancel" }), ordinary)
          expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
        })
      }
    }
  }
})

// Mutation-Probe: omit the owner-direction subscription; changing dir leaves the portal's old direction.
describe("Alert portal direction", () => {
  it("follows the nearest owner and live overrides without replacing its input", async () => {
    document.documentElement.dir = "rtl"
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Fixture = ({ outer, inner }: { outer: "ltr" | "rtl"; inner?: "ltr" | "rtl" }) => (
      <div dir={outer}>
        <section dir={inner}>
          <Alert title="اتجاه" defaultOpen actions={[{ id: "ok", label: "OK" }]}>
            <input aria-label="Draft" defaultValue="seed" />
          </Alert>
        </section>
      </div>
    )
    const view = render(
      <StrictMode>
        <Fixture outer="ltr" inner="rtl" />
      </StrictMode>,
    )
    const card = screen.getByRole("dialog")
    const root = card.closest(".lq-overlay")
    const input = screen.getByRole("textbox")
    fireEvent.change(input, { target: { value: "draft" } })
    expect(root).toHaveAttribute("dir", "rtl")
    view.rerender(
      <StrictMode>
        <Fixture outer="rtl" inner="ltr" />
      </StrictMode>,
    )
    await waitFor(() => expect(root).toHaveAttribute("dir", "ltr"))
    view.rerender(
      <StrictMode>
        <Fixture outer="rtl" />
      </StrictMode>,
    )
    await waitFor(() => expect(root).toHaveAttribute("dir", "rtl"))
    expect(screen.getByRole("textbox")).toBe(input)
    expect(input).toHaveValue("draft")
  })

  it("disconnects its ancestor observer on active unmount", () => {
    const observe = vi.spyOn(MutationObserver.prototype, "observe")
    const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect")
    const view = render(<Alert title="Open" defaultOpen actions={[{ id: "ok", label: "OK" }]} />)
    const index = observe.mock.calls.findIndex(([, options]) => options?.attributeFilter?.includes("dir"))
    expect(index).toBeGreaterThanOrEqual(0)
    const observer = observe.mock.contexts[index]
    view.unmount()
    expect(disconnect.mock.contexts).toContain(observer)
    expect(document.querySelector("[data-lq-overlay-owner]")).toBeNull()
  })

  it("keeps closed server markup empty and open content inline", () => {
    const props = { title: "Server", actions: [{ id: "ok", label: "OK" }] }
    expect(renderToString(<Alert {...props} />)).toBe("")
    const html = renderToString(<Alert {...props} defaultOpen />)
    expect(html).toContain('role="dialog"')
    expect(html).not.toContain("data-lq-overlay-owner")
  })
})
