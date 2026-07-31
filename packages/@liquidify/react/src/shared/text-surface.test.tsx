import { act, cleanup, fireEvent, render } from "@testing-library/react"
import { createRef, type Ref } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { type TextSurfaceProps, useTextSurface } from "./text-surface"

afterEach(cleanup)

/**
 * A minimal consumer of the surface — the shape both TextField and TextEditor
 * reduce to once their chrome is stripped away.
 */
const Harness = ({
  onClear,
  ...props
}: TextSurfaceProps<HTMLTextAreaElement> & { readonly onClear?: (clear: () => void) => void }) => {
  const surface = useTextSurface<HTMLTextAreaElement>({
    ...props,
    componentName: "Harness",
    inputClassName: "lq-harness-input",
  })
  onClear?.(() => {
    surface.setValue("")
    surface.elementRef.current?.focus()
  })
  return <textarea {...surface.nativeProps} />
}

const area = (container: HTMLElement): HTMLTextAreaElement => container.querySelector("textarea") as HTMLTextAreaElement

describe("useTextSurface — controlled triad", () => {
  it("seeds from defaultValue and self-updates while uncontrolled", () => {
    const onChange = vi.fn()
    const { container } = render(<Harness defaultValue="seed" onChange={onChange} />)
    const el = area(container)
    expect(el.value).toBe("seed")
    fireEvent.change(el, { target: { value: "typed" } })
    expect(el.value).toBe("typed")
    expect(onChange).toHaveBeenCalledExactlyOnceWith("typed")
  })

  it("stays pinned to `value` while controlled and reports the request", () => {
    const onChange = vi.fn()
    const { container } = render(<Harness value="fixed" onChange={onChange} />)
    const el = area(container)
    fireEvent.change(el, { target: { value: "typed" } })
    expect(el.value).toBe("fixed")
    expect(onChange).toHaveBeenCalledExactlyOnceWith("typed")
  })

  it("defaults the uncontrolled seed to the empty string", () => {
    const { container } = render(<Harness />)
    expect(area(container).value).toBe("")
  })
})

describe("useTextSurface — suppression", () => {
  it("hard-suppresses onChange while disabled, not merely via the native attribute", () => {
    const onChange = vi.fn()
    const { container } = render(<Harness defaultValue="a" disabled onChange={onChange} />)
    fireEvent.change(area(container), { target: { value: "b" } })
    expect(onChange).not.toHaveBeenCalled()
    expect(area(container).value).toBe("a")
  })

  it("hard-suppresses onChange while readOnly", () => {
    const onChange = vi.fn()
    const { container } = render(<Harness defaultValue="a" readOnly onChange={onChange} />)
    fireEvent.change(area(container), { target: { value: "b" } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("drops onFocus / onBlur entirely while disabled", () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const { container } = render(<Harness disabled onFocus={onFocus} onBlur={onBlur} />)
    const el = area(container)
    fireEvent.focus(el)
    fireEvent.blur(el)
    expect(onFocus).not.toHaveBeenCalled()
    expect(onBlur).not.toHaveBeenCalled()
  })

  it("forwards onFocus / onBlur while enabled", () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const { container } = render(<Harness onFocus={onFocus} onBlur={onBlur} />)
    const el = area(container)
    fireEvent.focus(el)
    fireEvent.blur(el)
    expect(onFocus).toHaveBeenCalledOnce()
    expect(onBlur).toHaveBeenCalledOnce()
  })
})

describe("useTextSurface — aria-invalid precedence", () => {
  it("maps the `invalid` shorthand to aria-invalid=true", () => {
    const { container } = render(<Harness invalid />)
    expect(area(container).getAttribute("aria-invalid")).toBe("true")
  })

  it("omits aria-invalid when neither is supplied", () => {
    const { container } = render(<Harness />)
    expect(area(container).hasAttribute("aria-invalid")).toBe(false)
  })

  it("lets an explicit richer aria-invalid win over the shorthand", () => {
    const { container } = render(<Harness invalid aria-invalid="spelling" />)
    expect(area(container).getAttribute("aria-invalid")).toBe("spelling")
  })

  it("lets an explicit aria-invalid={false} win over invalid", () => {
    const { container } = render(<Harness invalid aria-invalid={false} />)
    expect(area(container).getAttribute("aria-invalid")).toBe("false")
  })
})

describe("useTextSurface — identity and native props", () => {
  it("generates a stable id when none is supplied", () => {
    const { container, rerender } = render(<Harness />)
    const first = area(container).id
    expect(first).not.toBe("")
    rerender(<Harness />)
    expect(area(container).id).toBe(first)
  })

  it("uses an explicit id verbatim", () => {
    const { container } = render(<Harness id="notes" />)
    expect(area(container).id).toBe("notes")
  })

  it("mirrors `required` onto the native and aria attributes", () => {
    const { container } = render(<Harness required />)
    const el = area(container)
    expect(el.required).toBe(true)
    expect(el.getAttribute("aria-required")).toBe("true")
  })

  it("forwards the native form passthroughs", () => {
    const { container } = render(
      <Harness name="notes" placeholder="Write…" autoComplete="off" inputMode="text" maxLength={10} minLength={2} />,
    )
    const el = area(container)
    expect(el.name).toBe("notes")
    expect(el.placeholder).toBe("Write…")
    expect(el.getAttribute("autocomplete")).toBe("off")
    expect(el.getAttribute("inputmode")).toBe("text")
    expect(el.maxLength).toBe(10)
    expect(el.minLength).toBe(2)
  })

  it("applies the caller's input class", () => {
    const { container } = render(<Harness />)
    expect(area(container).className).toBe("lq-harness-input")
  })
})

describe("useTextSurface — ref", () => {
  it("reaches the consumer's object ref and the internal handle alike", () => {
    const ref = createRef<HTMLTextAreaElement>()
    let clear: (() => void) | undefined
    const { container } = render(
      <Harness
        ref={ref}
        defaultValue="text"
        onClear={(fn) => {
          clear = fn
        }}
      />,
    )
    expect(ref.current).toBe(area(container))
    act(() => {
      clear?.()
    })
    expect(area(container).value).toBe("")
    expect(document.activeElement).toBe(area(container))
  })

  it("nulls a callback ref on unmount", () => {
    const seen: (HTMLTextAreaElement | null)[] = []
    const ref: Ref<HTMLTextAreaElement> = (node) => {
      seen.push(node)
    }
    const { unmount } = render(<Harness ref={ref} />)
    unmount()
    expect(seen.at(-1)).toBeNull()
  })
})
