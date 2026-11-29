// Mutation-Probe: remove reset reconciliation or the serialized row bounds;
// the native-reset and renderToString assertions must fail respectively.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { StrictMode, useState } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TextEditor } from "../components/text-editor/text-editor"
import { TextField, type TextFieldProps } from "../components/text-field/text-field"

type Kind = "input" | "textarea" | "editor"
type ValueProps = Pick<TextFieldProps, "defaultValue" | "value" | "onChange" | "disabled" | "readOnly">
const Field = ({ kind, ...props }: ValueProps & { readonly kind: Kind }) =>
  kind === "editor" ? (
    <TextEditor aria-label="Draft" {...props} />
  ) : kind === "textarea" ? (
    <TextField aria-label="Draft" multiline {...props} />
  ) : (
    <TextField aria-label="Draft" {...props} />
  )
const reset = async (form: HTMLFormElement) => {
  await act(async () => {
    form.reset()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe.each<Kind>(["input", "textarea", "editor"])("%s native reset", (kind) => {
  it("silently restores the mount seed, not a later default prop", async () => {
    const onChange = vi.fn()
    const view = render(
      <form>
        <Field kind={kind} defaultValue="seed" onChange={onChange} />
      </form>,
    )
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "edited" } })
    view.rerender(
      <form>
        <Field kind={kind} defaultValue="later" onChange={onChange} />
      </form>,
    )
    onChange.mockClear()
    await reset(view.container.querySelector("form") as HTMLFormElement)
    expect(screen.getByRole("textbox")).toHaveValue("seed")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("waits for ancestor cancellation and leaves edits intact", async () => {
    const view = render(
      <div onReset={(event) => event.preventDefault()}>
        <form>
          <Field kind={kind} defaultValue="seed" />
        </form>
      </div>,
    )
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "edited" } })
    await reset(view.container.querySelector("form") as HTMLFormElement)
    expect(screen.getByRole("textbox")).toHaveValue("edited")
  })

  it.each([false, true])("leaves controlled reset ownership with the parent (accept=%s)", async (accept) => {
    const onChange = vi.fn()
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Owner = () => {
      const [value, setValue] = useState("edited")
      return (
        <form
          onReset={() => {
            if (accept) setValue("seed")
          }}
        >
          <Field kind={kind} value={value} onChange={onChange} />
        </form>
      )
    }
    const view = render(<Owner />)
    await reset(view.container.querySelector("form") as HTMLFormElement)
    expect(screen.getByRole("textbox")).toHaveValue(accept ? "seed" : "edited")
    expect(onChange).not.toHaveBeenCalled()
  })

  it.each(["disabled", "readOnly"] as const)("resets the seed even while %s", async (mode) => {
    const view = render(
      <form>
        <Field kind={kind} defaultValue="seed" />
      </form>,
    )
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "edited" } })
    view.rerender(
      <form>
        <Field kind={kind} defaultValue="seed" {...{ [mode]: true }} />
      </form>,
    )
    await reset(view.container.querySelector("form") as HTMLFormElement)
    expect(screen.getByRole("textbox")).toHaveValue("seed")
  })

  it("uses the current native form owner without changing public props", async () => {
    const view = render(
      <>
        <form id="first">
          <Field kind={kind} defaultValue="seed" />
        </form>
        <form id="second" />
      </>,
    )
    const element = screen.getByRole("textbox")
    fireEvent.change(element, { target: { value: "edited" } })
    element.setAttribute("form", "second")
    await reset(view.container.querySelector("#first") as HTMLFormElement)
    expect(element).toHaveValue("edited")
    await reset(view.container.querySelector("#second") as HTMLFormElement)
    expect(element).toHaveValue("seed")
  })

  it("does not apply queued reset work after reassociation", async () => {
    const view = render(
      <>
        <form id="first">
          <Field kind={kind} defaultValue="seed" />
        </form>
        <form id="second" />
      </>,
    )
    const element = screen.getByRole("textbox")
    fireEvent.change(element, { target: { value: "edited" } })
    await act(async () => {
      const form = view.container.querySelector("#first") as HTMLFormElement
      form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }))
      element.setAttribute("form", "second")
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(element).toHaveValue("edited")
  })

  it("balances capture listeners under StrictMode and rejects queued work after unmount", async () => {
    const add = vi.spyOn(document, "addEventListener")
    const remove = vi.spyOn(document, "removeEventListener")
    const onChange = vi.fn()
    const view = render(
      <StrictMode>
        <form>
          <Field kind={kind} defaultValue="seed" onChange={onChange} />
        </form>
      </StrictMode>,
    )
    const form = view.container.querySelector("form") as HTMLFormElement
    const schedule = vi.spyOn(window, "setTimeout")
    const cancel = vi.spyOn(window, "clearTimeout")
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "edited" } })
    onChange.mockClear()
    await act(async () => {
      form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }))
      const timer = schedule.mock.results.at(-1)?.value
      expect(timer).toBeDefined()
      view.unmount()
      expect(cancel).toHaveBeenCalledWith(timer)
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    const registrations = add.mock.calls.filter(([type, , capture]) => type === "reset" && capture === true)
    expect(registrations.length).toBeGreaterThan(0)
    for (const [, listener] of registrations) expect(remove).toHaveBeenCalledWith("reset", listener, true)
    expect(onChange).not.toHaveBeenCalled()
  })
})

it("uses the replacement input/textarea node when the TextField branch changes", async () => {
  const view = render(
    <form>
      <Field kind="input" defaultValue="seed" />
    </form>,
  )
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "edited" } })
  view.rerender(
    <form>
      <Field kind="textarea" defaultValue="seed" />
    </form>,
  )
  await reset(view.container.querySelector("form") as HTMLFormElement)
  expect(screen.getByRole("textbox").tagName).toBe("TEXTAREA")
  expect(screen.getByRole("textbox")).toHaveValue("seed")
})

it("does not fire clear or submit notifications for reset", async () => {
  const change = vi.fn(),
    clear = vi.fn(),
    submit = vi.fn()
  const view = render(
    <form>
      <TextField
        aria-label="Draft"
        defaultValue="seed"
        clearable
        clearLabel="Clear"
        onChange={change}
        onClear={clear}
        onSubmit={submit}
      />
    </form>,
  )
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "edited" } })
  change.mockClear()
  await reset(view.container.querySelector("form") as HTMLFormElement)
  expect(screen.getByRole("textbox")).toHaveValue("seed")
  expect(change).not.toHaveBeenCalled()
  expect(clear).not.toHaveBeenCalled()
  expect(submit).not.toHaveBeenCalled()
})

describe("server-serialized row bounds", () => {
  it.each(["fixed", "relative", "content"] as const)("serializes both controls' normalized bounds for %s", (sizing) => {
    const field = renderToString(
      <TextField multiline aria-label="Draft" sizing={sizing} minLines={2.9} maxLines={4.8} />,
    )
    const editor = renderToString(<TextEditor aria-label="Document" sizing={sizing} minLines={2.9} maxLines={4.8} />)
    expect(field).toContain("--lq-text-field-rows-min:2;--lq-text-field-rows-max:4")
    expect(editor).toContain("--lq-text-editor-rows-min:2;--lq-text-editor-rows-max:4")
  })

  it("does not serialize absent/nonfinite bounds or multiline styles on single-line input", () => {
    const field = renderToString(<TextField multiline aria-label="Draft" minLines={Number.NaN} maxLines={Infinity} />)
    const single = renderToString(<TextField aria-label="Name" />)
    expect(field).not.toContain("--lq-text-field-rows-")
    expect(single).not.toContain("--lq-text-field-rows-")
  })

  it("updates/removes row properties and clears them when switching to single-line", () => {
    const view = render(<TextField multiline aria-label="Draft" minLines={2} maxLines={4} />)
    const root = view.container.querySelector(".lq-text-field") as HTMLElement
    view.rerender(<TextField multiline aria-label="Draft" minLines={3} />)
    expect(root.style.getPropertyValue("--lq-text-field-rows-min")).toBe("3")
    expect(root.style.getPropertyValue("--lq-text-field-rows-max")).toBe("")
    view.rerender(<TextField aria-label="Draft" />)
    expect(root.style.getPropertyValue("--lq-text-field-rows-min")).toBe("")
  })
})
