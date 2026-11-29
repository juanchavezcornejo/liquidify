import "@testing-library/jest-dom/vitest"
import { act, fireEvent, render, renderHook } from "@testing-library/react"
import { createElement, type ReactNode, StrictMode, useEffect, useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { Theme, useThemeContext } from "./Theme"

/**
 * `<Theme>` scheme provider (§06, D7, ADR-0011). Lives in `@liquidify/glass`
 * because the scheme governs the whole engine. Scopes light/dark/system for
 * its subtree via `color-scheme` (which the engine's `light-dark()` token
 * pairs resolve against) without introducing layout — the wrapper is
 * `display: contents`.
 */
describe("<Theme> provider", () => {
  it("defaults to light", () => {
    const { container } = render(
      <Theme>
        <span>content</span>
      </Theme>,
    )
    const scope = container.querySelector("[data-lq-theme]") as HTMLElement
    expect(scope.getAttribute("data-lq-theme")).toBe("light")
    expect(scope.style.colorScheme).toBe("light")
  })

  it("scopes dark to its subtree", () => {
    const { container } = render(
      <Theme type="dark">
        <span>content</span>
      </Theme>,
    )
    const scope = container.querySelector("[data-lq-theme]") as HTMLElement
    expect(scope.style.colorScheme).toBe("dark")
  })

  it("system resolves to the user's scheme (color-scheme: light dark)", () => {
    const { container } = render(
      <Theme type="system">
        <span>content</span>
      </Theme>,
    )
    const scope = container.querySelector("[data-lq-theme]") as HTMLElement
    expect(scope.style.colorScheme).toBe("light dark")
  })

  it("introduces no layout box (display: contents)", () => {
    const { container } = render(
      <Theme>
        <span>content</span>
      </Theme>,
    )
    const scope = container.querySelector("[data-lq-theme]") as HTMLElement
    expect(scope.style.display).toBe("contents")
  })

  it("nests — the innermost scheme wins for its subtree", () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(Theme, { type: "dark" }, createElement(Theme, { type: "light" }, children))
    const { result } = renderHook(() => useThemeContext(), { wrapper })
    expect(result.current?.type).toBe("light")
  })

  it("yields null context outside any provider", () => {
    const { result } = renderHook(() => useThemeContext())
    expect(result.current).toBeNull()
  })

  it("keeps the declared system context while CSS resolves the appearance", () => {
    const { result } = renderHook(() => useThemeContext(), {
      wrapper: ({ children }) => <Theme type="system">{children}</Theme>,
    })
    expect(result.current).toEqual({ type: "system" })
  })

  it("preserves keyed child drafts, selection and focus when scopes update and reorder", () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Draft({ id }: { id: string }) {
      const [value, setValue] = useState(id)
      return <input aria-label={id} value={value} onChange={(event) => setValue(event.target.value)} />
    }
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Scopes({ reverse, dark }: { reverse: boolean; dark: boolean }) {
      return (reverse ? ["second", "first"] : ["first", "second"]).map((id) => (
        <Theme key={id} type={dark ? "dark" : "light"}>
          <Draft id={id} />
        </Theme>
      ))
    }
    const view = render(<Scopes reverse={false} dark={false} />)
    const input = view.getByRole("textbox", { name: "first" }) as HTMLInputElement
    fireEvent.change(input, { target: { value: "retained draft" } })
    input.focus()
    input.setSelectionRange(2, 7)
    view.rerender(<Scopes reverse dark />)
    expect(view.getByRole("textbox", { name: "first" })).toBe(input)
    expect(input).toHaveValue("retained draft")
    expect(input).toHaveFocus()
    expect([input.selectionStart, input.selectionEnd]).toEqual([2, 7])
  })

  it("delivers the current nearest scheme to asynchronously arriving descendants", async () => {
    let reveal: (() => void) | undefined
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Read() {
      return <output>{useThemeContext()?.type}</output>
    }
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Later() {
      const [visible, setVisible] = useState(false)
      useEffect(() => {
        reveal = () => setVisible(true)
        return () => {
          reveal = undefined
        }
      }, [])
      return visible ? <Read /> : null
    }
    const view = render(
      <Theme type="light">
        <Later />
      </Theme>,
    )
    view.rerender(
      <Theme type="dark">
        <Later />
      </Theme>,
    )
    await act(async () => {
      await Promise.resolve()
      reveal?.()
    })
    expect(view.getByRole("status")).toHaveTextContent("dark")
  })

  it("balances child effects under development StrictMode and resets only after unmount", () => {
    const setup = vi.fn(),
      cleanup = vi.fn()
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Child() {
      useEffect(() => {
        setup()
        return cleanup
      }, [])
      return <input aria-label="Strict draft" defaultValue="seed" />
    }
    const content = (type: "light" | "dark") => (
      <StrictMode>
        <Theme type={type}>
          <Child />
        </Theme>
      </StrictMode>
    )
    const view = render(content("light"))
    expect(setup).toHaveBeenCalledTimes(2)
    expect(cleanup).toHaveBeenCalledTimes(1)
    const input = view.getByRole("textbox")
    fireEvent.change(input, { target: { value: "draft" } })
    view.rerender(content("dark"))
    expect(view.getByRole("textbox")).toBe(input)
    expect(input).toHaveValue("draft")
    expect(setup).toHaveBeenCalledTimes(2)
    view.unmount()
    expect(cleanup).toHaveBeenCalledTimes(2)
    const remount = render(content("dark"))
    expect(remount.getByRole("textbox")).toHaveValue("seed")
  })
})
