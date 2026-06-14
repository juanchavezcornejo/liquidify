import { render, renderHook } from "@testing-library/react"
import { createElement, type ReactNode } from "react"
import { describe, expect, it } from "vitest"
import { Backdrop, useBackdropContext } from "./Backdrop"
import { IncreaseContrast, useIncreaseContrastContext } from "./IncreaseContrast"
import { filterIdFor } from "./layers/l1-svg-filter"
import { Material, useMaterialContext } from "./Material"
import { useGlass } from "./useGlass"

/**
 * Provider surface (§24.4, D7, ADR-0013). `<Material>` scopes the default
 * material and owns the filter-host mount; `<Backdrop>` scopes backdrop
 * volatility. Providers set defaults only — an explicit prop always wins
 * (`prop ?? context ?? default`).
 */
const L1_FILTER_ID = filterIdFor("rect", "low")

describe("<Material> provider (D7)", () => {
  it("mounts the shared refraction filter exactly once", () => {
    const { container } = render(
      <Material>
        <span>content</span>
      </Material>,
    )
    expect(container.querySelectorAll(`filter#${L1_FILTER_ID}`)).toHaveLength(1)
  })

  it("does not mount a second filter when providers are nested", () => {
    const { container } = render(
      <Material>
        <Material default="clear">
          <span>deep</span>
        </Material>
      </Material>,
    )
    expect(container.querySelectorAll(`filter#${L1_FILTER_ID}`)).toHaveLength(1)
  })

  it("defaults the surface material for its subtree", () => {
    const wrapper = ({ children }: { children: ReactNode }) => createElement(Material, { default: "frosted" }, children)
    const { result } = renderHook(() => useGlass(), { wrapper })
    expect(result.current.props["data-glass-material"]).toBe("frosted")
  })

  it("lets an explicit material prop beat the provider default", () => {
    const wrapper = ({ children }: { children: ReactNode }) => createElement(Material, { default: "frosted" }, children)
    const { result } = renderHook(() => useGlass({ material: "clear" }), { wrapper })
    expect(result.current.props["data-glass-material"]).toBe("clear")
  })

  it("scopes a nested provider's default to its own subtree", () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(Material, { default: "frosted" }, createElement(Material, { default: "clear" }, children))
    const { result } = renderHook(() => useGlass(), { wrapper })
    expect(result.current.props["data-glass-material"]).toBe("clear")
  })

  it("falls back to regular with no provider at all", () => {
    const { result } = renderHook(() => useGlass())
    expect(result.current.props["data-glass-material"]).toBe("regular")
  })

  it("exposes the context to descendants", () => {
    const wrapper = ({ children }: { children: ReactNode }) => createElement(Material, { default: "clear" }, children)
    const { result } = renderHook(() => useMaterialContext(), { wrapper })
    expect(result.current?.defaultMaterial).toBe("clear")
    expect(result.current?.filterId).toBe(L1_FILTER_ID)
  })
})

describe("<Backdrop> provider (§24.6)", () => {
  it("defaults to low outside any provider", () => {
    const { result } = renderHook(() => useGlass())
    expect(result.current.props["data-glass-backdrop"]).toBe("low")
  })

  it("scopes the declared volatility to its subtree", () => {
    const wrapper = ({ children }: { children: ReactNode }) => createElement(Backdrop, { type: "high" }, children)
    const { result } = renderHook(() => useGlass(), { wrapper })
    expect(result.current.props["data-glass-backdrop"]).toBe("high")
  })

  it("a high backdrop opts surfaces into the high perf filter", () => {
    const wrapper = ({ children }: { children: ReactNode }) => createElement(Backdrop, { type: "high" }, children)
    const { result } = renderHook(() => useGlass(), { wrapper })
    expect(result.current.props["data-glass-perf"]).toBe("high")
  })

  it("an explicit perf prop beats the backdrop-derived budget", () => {
    const wrapper = ({ children }: { children: ReactNode }) => createElement(Backdrop, { type: "high" }, children)
    const { result } = renderHook(() => useGlass({ perf: "low" }), { wrapper })
    expect(result.current.props["data-glass-perf"]).toBe("low")
  })

  it("nests — the innermost scope wins", () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(Backdrop, { type: "high" }, createElement(Backdrop, { type: "static" }, children))
    const { result } = renderHook(() => useGlass(), { wrapper })
    expect(result.current.props["data-glass-backdrop"]).toBe("static")
  })

  it("renders no DOM of its own — a perf scope, not a background element", () => {
    const { container } = render(
      <Backdrop type="static">
        <span>content</span>
      </Backdrop>,
    )
    expect(container.firstElementChild?.tagName).toBe("SPAN")
  })

  it("exposes the context to descendants", () => {
    const wrapper = ({ children }: { children: ReactNode }) => createElement(Backdrop, { type: "static" }, children)
    const { result } = renderHook(() => useBackdropContext(), { wrapper })
    expect(result.current?.type).toBe("static")
  })
})

describe("<IncreaseContrast> provider (LQ-532)", () => {
  it("forces no contrast outside any provider", () => {
    const { result } = renderHook(() => useGlass())
    expect(result.current.props["data-glass-contrast"]).toBeUndefined()
    expect(result.current.props["data-glass-material"]).toBe("regular")
  })

  it("level=on stamps data-glass-contrast but leaves the material untouched (colour-only, ADR-0021)", () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(IncreaseContrast, { level: "on" }, children)
    const { result } = renderHook(() => useGlass({ material: "clear" }), { wrapper })
    expect(result.current.props["data-glass-contrast"]).toBe("on")
    // Increased contrast no longer forces frosted — the explicit material wins;
    // contrast only remaps colour tokens (in glass.css), never the engine.
    expect(result.current.props["data-glass-material"]).toBe("clear")
  })

  it("an explicit contrast prop beats the provider", () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(IncreaseContrast, { level: "on" }, children)
    const { result } = renderHook(() => useGlass({ contrast: "off" }), { wrapper })
    expect(result.current.props["data-glass-contrast"]).toBeUndefined()
  })

  it("nests — an inner off cancels an ancestor on", () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(IncreaseContrast, { level: "on" }, createElement(IncreaseContrast, { level: "off" }, children))
    const { result } = renderHook(() => useGlass(), { wrapper })
    expect(result.current.props["data-glass-contrast"]).toBeUndefined()
  })

  it("renders no DOM of its own — a context scope", () => {
    const { container } = render(
      <IncreaseContrast level="on">
        <span>content</span>
      </IncreaseContrast>,
    )
    expect(container.firstElementChild?.tagName).toBe("SPAN")
  })

  it("exposes the context to descendants", () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(IncreaseContrast, { level: "on" }, children)
    const { result } = renderHook(() => useIncreaseContrastContext(), { wrapper })
    expect(result.current?.level).toBe("on")
  })
})
