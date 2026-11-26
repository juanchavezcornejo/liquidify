/*
 * Unit suite for the shared useControllableState hook (audit 2026-07, §6.1).
 * (Plain block comment, not TSDoc: the option-shape snippet below carries
 * unescaped `{`/`>` characters that tsdoc_syntax would reject.)
 *
 * The controlled/uncontrolled state machine previously duplicated across the
 * component triads collapses into one primitive, consumed today by the
 * toggle / slider / disclosure-group triads (picker and sheet carry a
 * documented deferral — see the hook TSDoc):
 *
 *   const [state, setState] = useControllableState<T>({
 *     value,          // controlled prop; mode = value !== undefined, resolved every render
 *     defaultValue,   // seeds internal state once; later changes are ignored
 *     onChange,       // fires in BOTH modes, kept current, exactly once per request
 *     shouldNotify,   // (next, previous) => boolean — component no-op policy;
 *                     //   default suppresses Object.is-equal requests
 *     componentName,  // for the dev mode-switch warning
 *     propName,       // for the dev mode-switch warning
 *   })
 *
 * `setState` accepts a value or a functional updater (no stale-closure
 * toggles). A controlled value is never copied into internal state: requests
 * in controlled mode notify without mutating, and the rendered value follows
 * the prop synchronously (no stale painted frame). Switching modes warns in
 * dev (§8: unsupported).
 *
 * Ten-case matrix (§9) → suites below:
 *   1 uncontrolled seed .............. "uncontrolled"
 *   2 uncontrolled update ............ "uncontrolled"
 *   3 controlled request w/o mutation  "controlled"
 *   4 parent-driven update ........... "controlled"
 *   5 later default ignored .......... "uncontrolled"
 *   6 same-value policy .............. "no-op policy"
 *   7 no-op/cancel emits nothing ..... "no-op policy"
 *   8 mode-switch warning ............ "mode switching"
 *   9 StrictMode ..................... "StrictMode"
 *  10 SSR ............................ "SSR"
 *
 * The same ten cases are re-proven at COMPONENT level per consuming triad via
 * describeControlledStateContract (use-controllable-state.matrix.tsx) — the
 * component-test substrate behind the §14 `controlled_state_contract` gate
 * (the scripts/checks/ checker itself is deferred to the gates cluster).
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): make the setter read a captured `state` instead
 * of resolving functional updaters against the current value — the
 * "functional updates see the latest value" test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react"
import { type ReactElement, StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useControllableState } from "./use-controllable-state"

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

type Updater<T> = T | ((previous: T) => T)
type SetState<T> = (next: Updater<T>) => void

interface HarnessProps<T> {
  value?: T
  defaultValue?: T
  onChange?: (next: T) => void
  shouldNotify?: (next: T, previous: T) => boolean
  /** Invoked with the hook's setter on every click of the harness button. */
  onRequest?: (setState: SetState<T>) => void
}

/**
 * Minimal consumer: renders the resolved state as the button label and hands
 * the setter to the test on click, so each test scripts its own requests.
 */
const Harness = <T,>({ onRequest, ...options }: HarnessProps<T>): ReactElement => {
  const [state, setState] = useControllableState<T>({
    ...options,
    componentName: "Toggle",
    propName: "checked",
  })
  return (
    <button type="button" onClick={() => onRequest?.(setState)}>
      {String(state)}
    </button>
  )
}

const button = (): HTMLElement => screen.getByRole("button")

describe("useControllableState — silent native reset", () => {
  it("restores the original seed without notifying or consulting request policy", () => {
    const change = vi.fn(),
      policy = vi.fn(() => true)
    const { result, rerender } = renderHook(
      ({ seed }) =>
        useControllableState({
          defaultValue: seed,
          onChange: change,
          shouldNotify: policy,
          componentName: "ColorPicker",
          propName: "value",
        }),
      { initialProps: { seed: "initial" } },
    )
    const reset = result.current[2]
    act(() => result.current[1]("edited"))
    rerender({ seed: "later" })
    act(() => reset())
    expect(result.current[0]).toBe("initial")
    expect(result.current[2]).toBe(reset)
    expect(change).toHaveBeenCalledExactlyOnceWith("edited")
    expect(policy).toHaveBeenCalledTimes(1)
    act(() => result.current[1]((previous) => `${previous} next`))
    expect(result.current[0]).toBe("initial next")
  })
  it("does not change or notify a controlled owner", () => {
    const change = vi.fn()
    const { result, rerender } = renderHook(
      ({ value }) =>
        useControllableState({
          value,
          defaultValue: "seed",
          onChange: change,
          componentName: "ColorPicker",
          propName: "value",
        }),
      { initialProps: { value: "parent" } },
    )
    const reset = result.current[2]
    rerender({ value: "new parent" })
    act(() => reset())
    expect(result.current[0]).toBe("new parent")
    expect(change).not.toHaveBeenCalled()
  })
})

describe("useControllableState — uncontrolled", () => {
  it("seeds internal state from defaultValue", () => {
    render(<Harness defaultValue="a" />)
    expect(button()).toHaveTextContent("a")
  })

  it("a request mutates internal state and fires onChange exactly once with the next value", () => {
    const onChange = vi.fn()
    render(<Harness defaultValue="a" onChange={onChange} onRequest={(set) => set("b")} />)

    fireEvent.click(button())

    expect(button()).toHaveTextContent("b")
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith("b")
  })

  it("functional updates see the latest value (no stale-closure toggles)", () => {
    const onChange = vi.fn()
    render(
      <Harness<number>
        defaultValue={0}
        onChange={onChange}
        onRequest={(set) => {
          // Two updater-form requests in one event: the second must observe
          // the first's result, not the value captured at render time.
          set((previous) => previous + 1)
          set((previous) => previous + 1)
        }}
      />,
    )

    fireEvent.click(button())

    expect(button()).toHaveTextContent("2")
    // A stale-closure implementation reports 1 twice and never reaches 2.
    expect(onChange).toHaveBeenLastCalledWith(2)
  })

  it("ignores later defaultValue changes (seeds once)", () => {
    const { rerender } = render(<Harness defaultValue="a" />)
    expect(button()).toHaveTextContent("a")

    rerender(<Harness defaultValue="z" />)

    expect(button()).toHaveTextContent("a")
  })
})

describe("useControllableState — controlled", () => {
  it("a request fires onChange but never mutates the rendered value (no copy into internal state)", () => {
    const onChange = vi.fn()
    render(<Harness value="a" defaultValue="x" onChange={onChange} onRequest={(set) => set("b")} />)
    expect(button()).toHaveTextContent("a")

    fireEvent.click(button())

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith("b")
    // The parent has not accepted the request: the view must still show the prop.
    expect(button()).toHaveTextContent("a")
  })

  it("a parent-driven value change updates the view synchronously without calling onChange", () => {
    const onChange = vi.fn()
    const { rerender } = render(<Harness value="a" onChange={onChange} />)

    rerender(<Harness value="b" onChange={onChange} />)

    // No effect-deferred sync: the frame produced by this render already shows "b".
    expect(button()).toHaveTextContent("b")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("resolves functional updaters against the current controlled value", () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Harness<number> value={1} onChange={onChange} onRequest={(set) => set((previous) => previous + 1)} />,
    )
    rerender(<Harness<number> value={5} onChange={onChange} onRequest={(set) => set((previous) => previous + 1)} />)

    fireEvent.click(button())

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(6)
  })

  it("keeps onChange current: a swapped-in callback receives the next request", () => {
    const stale = vi.fn()
    const current = vi.fn()
    const { rerender } = render(<Harness value="a" onChange={stale} onRequest={(set) => set("b")} />)
    rerender(<Harness value="a" onChange={current} onRequest={(set) => set("b")} />)

    fireEvent.click(button())

    expect(stale).not.toHaveBeenCalled()
    expect(current).toHaveBeenCalledTimes(1)
    expect(current).toHaveBeenCalledWith("b")
  })
})

describe("useControllableState — no-op policy", () => {
  it("requesting the current value emits nothing by default (uncontrolled)", () => {
    const onChange = vi.fn()
    render(<Harness defaultValue="a" onChange={onChange} onRequest={(set) => set("a")} />)

    fireEvent.click(button())

    expect(onChange).not.toHaveBeenCalled()
    expect(button()).toHaveTextContent("a")
  })

  it("requesting the current value emits nothing by default (controlled)", () => {
    const onChange = vi.fn()
    render(<Harness value="a" onChange={onChange} onRequest={(set) => set("a")} />)

    fireEvent.click(button())

    expect(onChange).not.toHaveBeenCalled()
  })

  it("shouldNotify returning false suppresses onChange for an otherwise-new value (cancel/no-op)", () => {
    const onChange = vi.fn()
    render(<Harness defaultValue="a" onChange={onChange} shouldNotify={() => false} onRequest={(set) => set("b")} />)

    fireEvent.click(button())

    expect(onChange).not.toHaveBeenCalled()
  })

  it("shouldNotify returning true permits a same-value notification, exactly once, with (next, previous)", () => {
    const onChange = vi.fn()
    const shouldNotify = vi.fn(() => true)
    render(<Harness defaultValue="a" onChange={onChange} shouldNotify={shouldNotify} onRequest={(set) => set("a")} />)

    fireEvent.click(button())

    expect(shouldNotify).toHaveBeenCalledWith("a", "a")
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith("a")
  })
})

describe("useControllableState — mode switching", () => {
  it("warns in dev when an uncontrolled hook becomes controlled, naming the component and prop", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(<Harness defaultValue="a" />)
    expect(error).not.toHaveBeenCalled()

    rerender(<Harness value="b" defaultValue="a" />)

    const messages = error.mock.calls.map((call) => call.join(" ")).join("\n")
    expect(messages).toMatch(/uncontrolled/i)
    expect(messages).toMatch(/controlled/i)
    expect(messages).toContain("Toggle")
    expect(messages).toContain("checked")
  })

  it("warns in dev when a controlled hook becomes uncontrolled", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(<Harness value="a" />)
    expect(error).not.toHaveBeenCalled()

    rerender(<Harness />)

    const messages = error.mock.calls.map((call) => call.join(" ")).join("\n")
    expect(messages).toMatch(/controlled/i)
    expect(messages).toContain("Toggle")
    expect(messages).toContain("checked")
  })

  it("does not warn while the mode stays stable across rerenders", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(<Harness value="a" />)
    rerender(<Harness value="b" />)
    rerender(<Harness value="c" />)
    expect(error).not.toHaveBeenCalled()
  })
})

describe("useControllableState — StrictMode", () => {
  it("seeds once and notifies exactly once per request under double-invoked renders", () => {
    const onChange = vi.fn()
    render(
      <StrictMode>
        <Harness defaultValue="a" onChange={onChange} onRequest={(set) => set("b")} />
      </StrictMode>,
    )
    expect(button()).toHaveTextContent("a")

    fireEvent.click(button())

    expect(button()).toHaveTextContent("b")
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith("b")
  })

  it("controlled requests notify exactly once under StrictMode without mutating", () => {
    const onChange = vi.fn()
    render(
      <StrictMode>
        <Harness value="a" onChange={onChange} onRequest={(set) => set("b")} />
      </StrictMode>,
    )

    fireEvent.click(button())

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(button()).toHaveTextContent("a")
  })
})

describe("useControllableState — SSR", () => {
  it("renders the defaultValue seed via renderToString without warnings", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const html = renderToString(<Harness defaultValue="a" />)
    expect(html).toContain("a")
    expect(error).not.toHaveBeenCalled()
  })

  it("renders the controlled value via renderToString without warnings", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const html = renderToString(<Harness value="b" defaultValue="a" />)
    expect(html).toContain("b")
    expect(error).not.toHaveBeenCalled()
  })
})
