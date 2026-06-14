import { render, renderHook } from "@testing-library/react"
import { createElement, type ReactNode } from "react"
import { describe, expect, it } from "vitest"
import { Theme, useThemeContext } from "./Theme"

/**
 * `<Theme>` scheme provider (§24.4, D7, ADR-0013). Lives in `@liquidify/glass`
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
})
