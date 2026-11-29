import { render, renderHook } from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, it } from "vitest"
import { type LiquidTokenOverrides, LiquidTokenProvider, useLiquidTokenContext } from "./LiquidTokenProvider"

/**
 * `<LiquidTokenProvider>` — cascade-scoped `--lq-*` token override provider (A21).
 * Writes accepted overrides as custom properties on its own `display: contents`
 * root so descendants inherit via the cascade; nestable with inner-wins merge.
 */
describe("<LiquidTokenProvider>", () => {
  it("retains scoped normal colors for contrast reset without exposing private aliases in context", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <LiquidTokenProvider tokens={{ "--lq-color-label-secondary-light": "rgb(12, 34, 56)" }}>
        {children}
      </LiquidTokenProvider>
    )
    const { result } = renderHook(() => useLiquidTokenContext(), { wrapper })
    expect(result.current?.tokens).toEqual({ "--lq-color-label-secondary-light": "rgb(12, 34, 56)" })
    const { container } = render(wrapper({ children: <span>content</span> }))
    const scope = container.querySelector("[data-lq-tokens]") as HTMLElement
    expect(scope.style.getPropertyValue("--lq-contrast-base-label-secondary-light")).toBe("rgb(12, 34, 56)")
  })
  it("writes an accepted override as a custom property on its own root", () => {
    const { container } = render(
      <LiquidTokenProvider tokens={{ "--lq-color-accent": "rgb(1, 2, 3)" }}>
        <span>content</span>
      </LiquidTokenProvider>,
    )
    const root = container.querySelector("[data-lq-tokens]") as HTMLElement
    expect(root.style.getPropertyValue("--lq-color-accent")).toBe("rgb(1, 2, 3)")
  })

  it("introduces no layout box (display: contents)", () => {
    const { container } = render(
      <LiquidTokenProvider tokens={{ "--lq-radius-8": "2rem" }}>
        <span>x</span>
      </LiquidTokenProvider>,
    )
    expect((container.querySelector("[data-lq-tokens]") as HTMLElement).style.display).toBe("contents")
  })

  it("drops a key that is not a --lq-* token (runtime guard)", () => {
    const { container } = render(
      <LiquidTokenProvider tokens={{ color: "red", "--lq-color-accent": "rebeccapurple" } as LiquidTokenOverrides}>
        <span>x</span>
      </LiquidTokenProvider>,
    )
    const root = container.querySelector("[data-lq-tokens]") as HTMLElement
    expect(root.style.getPropertyValue("--lq-color-accent")).toBe("rebeccapurple")
    expect(root.style.getPropertyValue("color")).toBe("")
  })

  it("nests — inner override wins, parent keys inherited via the merged context", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <LiquidTokenProvider tokens={{ "--lq-color-accent": "red", "--lq-radius-8": "2rem" }}>
        <LiquidTokenProvider tokens={{ "--lq-color-accent": "blue" }}>{children}</LiquidTokenProvider>
      </LiquidTokenProvider>
    )
    const { result } = renderHook(() => useLiquidTokenContext(), { wrapper })
    expect(result.current?.tokens).toEqual({ "--lq-color-accent": "blue", "--lq-radius-8": "2rem" })
  })

  it("an inner provider writes ONLY its own keys to its root (cascade inherits the rest)", () => {
    const { container } = render(
      <LiquidTokenProvider tokens={{ "--lq-color-accent": "red", "--lq-radius-8": "2rem" }}>
        <LiquidTokenProvider tokens={{ "--lq-color-accent": "blue" }}>
          <span>x</span>
        </LiquidTokenProvider>
      </LiquidTokenProvider>,
    )
    const roots = container.querySelectorAll("[data-lq-tokens]")
    const inner = roots[roots.length - 1] as HTMLElement
    expect(inner.style.getPropertyValue("--lq-color-accent")).toBe("blue")
    expect(inner.style.getPropertyValue("--lq-radius-8")).toBe("")
  })

  it("yields null context outside any provider", () => {
    const { result } = renderHook(() => useLiquidTokenContext())
    expect(result.current).toBeNull()
  })
})
