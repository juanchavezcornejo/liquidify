import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { type ReactNode, StrictMode, useState } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TextEditor, type TextEditorProps } from "../components/text-editor/text-editor"
import { TextField } from "../components/text-field/text-field"

type Props = Pick<TextEditorProps, "value" | "defaultValue" | "onChange" | "name" | "disabled" | "readOnly">
const surfaces: [string, (props: Props) => ReactNode][] = [
  ["TextEditor", (props) => <TextEditor aria-label="Notes" {...props} />],
  ["TextField", (props) => <TextField aria-label="Notes" {...props} />],
  ["multiline TextField", (props) => <TextField aria-label="Notes" multiline {...props} />],
]
const input = () => screen.getByRole("textbox", { name: "Notes" }) as HTMLInputElement | HTMLTextAreaElement
const formIn = (container: HTMLElement, selector = "form"): HTMLFormElement => {
  const form = container.querySelector<HTMLFormElement>(selector)
  if (form === null) throw new Error(`Missing fixture form: ${selector}`)
  return form
}
const settle = () => act(() => vi.runOnlyPendingTimers())
beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe.each(surfaces)("%s native reset", (_name, surface) => {
  it.each(["seed", ""])("silently restores mount seed %j via reset button and FormData", (seed) => {
    const changed = vi.fn()
    const { container } = render(
      <form>
        {surface({ name: "notes", defaultValue: seed, onChange: changed })}
        <button type="reset">Reset</button>
      </form>,
    )
    fireEvent.change(input(), { target: { value: "edited" } })
    fireEvent.click(screen.getByRole("button", { name: "Reset" }))
    settle()
    expect(input()).toHaveValue(seed)
    expect(new FormData(formIn(container)).get("notes")).toBe(seed)
    expect(changed).toHaveBeenCalledExactlyOnceWith("edited")
  })

  it("ignores later defaultValue props and stays reset after an unrelated rerender", () => {
    const view = (seed: string) => <form>{surface({ defaultValue: seed })}</form>
    const { container, rerender } = render(view("first"))
    fireEvent.change(input(), { target: { value: "edited" } })
    rerender(view("later"))
    act(() => formIn(container).reset())
    settle()
    expect(input()).toHaveValue("first")
    rerender(view("again"))
    expect(input()).toHaveValue("first")
  })

  it("lets a later React ancestor handler cancel reset", () => {
    const { container } = render(
      <div onReset={(event) => event.preventDefault()}>
        <form>{surface({ defaultValue: "seed" })}</form>
      </div>,
    )
    fireEvent.change(input(), { target: { value: "keep" } })
    act(() => formIn(container).reset())
    settle()
    expect(input()).toHaveValue("keep")
  })

  it.each([false, true])("keeps controlled ownership when parent accepts reset: %s", (accept) => {
    const changed = vi.fn()
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Owner() {
      const [value, setValue] = useState("owner")
      return (
        <form
          onReset={() => {
            if (accept) setValue("reset by owner")
          }}
        >
          {surface({ value, onChange: changed })}
        </form>
      )
    }
    const { container } = render(<Owner />)
    act(() => formIn(container).reset())
    settle()
    expect(input()).toHaveValue(accept ? "reset by owner" : "owner")
    expect(changed).not.toHaveBeenCalled()
  })

  it("resolves the actual owner after native reassociation and skips unrelated forms", () => {
    const { container } = render(
      <>
        <form id="first">{surface({ defaultValue: "seed" })}</form>
        <form id="second" />
      </>,
    )
    fireEvent.change(input(), { target: { value: "edited" } })
    input().setAttribute("form", "second")
    act(() => formIn(container, "#first").reset())
    settle()
    expect(input()).toHaveValue("edited")
    act(() => formIn(container, "#second").reset())
    settle()
    expect(input()).toHaveValue("seed")
  })

  it("does not apply a pending reset after form ownership changes", () => {
    const { container } = render(
      <>
        <form id="first">{surface({ defaultValue: "seed" })}</form>
        <form id="second" />
      </>,
    )
    fireEvent.change(input(), { target: { value: "edited" } })
    act(() => formIn(container, "#first").reset())
    input().setAttribute("form", "second")
    settle()
    expect(input()).toHaveValue("edited")
  })

  it.each(["disabled", "readOnly"] as const)("resets a %s surface without treating reset as an edit", (restriction) => {
    const { container, rerender } = render(<form>{surface({ defaultValue: "seed" })}</form>)
    fireEvent.change(input(), { target: { value: "edited" } })
    const changed = vi.fn()
    rerender(<form>{surface({ defaultValue: "seed", [restriction]: true, onChange: changed })}</form>)
    act(() => formIn(container).reset())
    settle()
    expect(input()).toHaveValue("seed")
    expect(changed).not.toHaveBeenCalled()
  })

  it("cleans pending timers on active unmount under StrictMode", () => {
    const { container, unmount } = render(
      <StrictMode>
        <form>{surface({ defaultValue: "seed" })}</form>
      </StrictMode>,
    )
    fireEvent.change(input(), { target: { value: "edited" } })
    input().focus()
    const baselineTimers = vi.getTimerCount()
    act(() => formIn(container).reset())
    unmount()
    expect(vi.getTimerCount()).toBe(baselineTimers)
    settle()
  })
})

it("ignores pending reset when TextField replaces input with textarea", () => {
  const view = (multiline: boolean) => (
    <form>
      {multiline ? (
        <TextField aria-label="Notes" multiline defaultValue="seed" />
      ) : (
        <TextField aria-label="Notes" defaultValue="seed" />
      )}
    </form>
  )
  const { container, rerender } = render(view(false))
  fireEvent.change(input(), { target: { value: "edited" } })
  act(() => formIn(container).reset())
  rerender(view(true))
  settle()
  expect(input().tagName).toBe("TEXTAREA")
  expect(input()).toHaveValue("edited")
})
