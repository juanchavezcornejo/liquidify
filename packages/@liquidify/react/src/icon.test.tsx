/**
 * Unit suite for the Icon primitive (LQ-711 / Phase-3 audit §7).
 *
 * Icon is the minimal presentational glyph the Slider `bounds` variant flanks
 * its track with. `name` is a strict, registered {@link IconName} — no
 * `(string & {})` widening — and an explicit `glyph?: ReactNode` prop carries
 * bring-your-own custom/fallback glyph content, discriminated with `name`.
 * Decorative by default (`aria-hidden`). Coverage target (ADR-0002): 100% line.
 *
 * n/a — by construction, not exercised below: controlled/uncontrolled matrix
 * (Icon has no value/controlled state), collection identity (not a
 * collection), callback truth (no callbacks), effect/teardown (pure render —
 * no listeners/timers/observers). Icon is a stateless presentational glyph.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render } from "@testing-library/react"
import { type ComponentProps, createRef } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { ICON_CANONICAL_NAMES, ICON_NAMES, Icon, type IconName, type IconProps } from "./icon"

afterEach(cleanup)

describe("Icon", () => {
  it("renders the ellipsis as three filled dots without an enclosing circle", () => {
    const { container } = render(<Icon name="ellipsis" />)
    expect(container.querySelectorAll("circle.lq-icon-glyph")).toHaveLength(3)
    expect(container.querySelector(".lq-icon-wave")).not.toBeInTheDocument()
  })
  it("renders the authored SVG for a registered name", () => {
    const { container } = render(<Icon name="volume" />)
    const svg = container.querySelector("svg")
    expect(svg).toBeInTheDocument()
    expect(svg).toHaveAttribute("data-icon", "volume")
    expect(svg?.querySelector(".lq-icon-glyph")).toBeInTheDocument()
  })

  it("renders artwork for every registered name and reserves the fallback for unknown names", () => {
    const unknown = [
      "unregistered-test-name",
      "constructor",
      "__proto__",
      "toString",
    ] as readonly string[] as readonly IconName[]
    const { container } = render([...ICON_NAMES, ...unknown].map((name) => <Icon key={name} name={name} />))
    const icons = [...container.querySelectorAll("svg")]
    expect(new Set(ICON_NAMES).size).toBe(ICON_NAMES.length)
    expect(icons.map((icon) => icon.dataset.icon)).toEqual([...ICON_NAMES, ...unknown])
    const fallback = icons.at(-1)?.innerHTML
    expect(fallback).toContain('<rect class="lq-icon-glyph"')
    for (const icon of icons.slice(0, ICON_NAMES.length)) {
      expect(icon.querySelector("path, rect, circle, ellipse, line, polygon, polyline"), icon.dataset.icon).toBeTruthy()
      // A path with empty geometry still satisfies the element selector but draws nothing.
      for (const path of icon.querySelectorAll("path")) {
        expect(path.getAttribute("d")?.trim(), icon.dataset.icon).toMatch(/^[Mm]\s*[-+.\d]/)
      }
      expect(icon.innerHTML, icon.dataset.icon).not.toBe(fallback)
    }
    for (const icon of icons.slice(ICON_NAMES.length)) expect(icon.innerHTML).toBe(fallback)
  })

  it("lists only the canonical names and keeps the grid variants distinct", () => {
    expect(ICON_NAMES).toBe(ICON_CANONICAL_NAMES)
    expect(ICON_NAMES).toHaveLength(256)
    for (const name of ICON_NAMES) expect(name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)

    const { container } = render(
      <>
        <Icon name="square-grid-2x2" />
        <Icon name="square-grid-2x2-outline" />
      </>,
    )
    const [filled, outline] = container.querySelectorAll("svg")
    expect(filled).toBeDefined()
    expect(outline).toBeDefined()
    expect(filled?.innerHTML).not.toBe(outline?.innerHTML)
  })

  it("uses the requested artwork independently of the surrounding direction", () => {
    const rtl = render(
      <div dir="rtl">
        <Icon name="arrow-back" />
        <Icon name="arrow-back-rtl" />
        <Icon name="list-number-rtl" />
      </div>,
    )
    expect(rtl.container.querySelector('[data-icon="arrow-back"] g')).toBeNull()
    expect(rtl.container.querySelector('[data-icon="arrow-back-rtl"] g')).toHaveAttribute(
      "transform",
      "translate(24 0) scale(-1 1)",
    )
    expect(rtl.container.querySelector('[data-icon="list-number-rtl"] g')).toHaveAttribute(
      "transform",
      "translate(13 0)",
    )
  })

  it("carries the lq-icon class and no literal 'undefined'", () => {
    const { container } = render(<Icon name="volume-high" />)
    const svg = container.querySelector("svg")
    expect(svg).toHaveClass("lq-icon")
    expect(svg?.getAttribute("class")?.split(/\s+/)).not.toContain("undefined")
  })

  it.each([
    "xmark",
    "testtube",
    "route",
    "module-map",
    "shippingbox",
    "slider-horizontal-3",
    "sparkles",
    "clock-arrow-circlepath",
    "person-2",
    "signpost-right",
    "square-stack-3d-down-right",
    "checkmark-circle",
    "arrow-down-right-and-arrow-up-left",
    "arrow-right-circle",
    "play-circle",
    "square-grid-2x2-outline",
    "paintbrush",
    "rectangle-split-2x1",
    "point-topleft-down-to-point-bottomright-curvepath",
    "puzzlepiece",
    "circle-hexagongrid",
    "bolt-horizontal-circle",
    "checklist",
    "square-on-square",
    "scope",
    "textformat",
    "hand-tap",
    "square-stack-3d-up",
    "book-closed",
    "checkmark-seal",
    "gauge-with-dots-needle-50percent",
    "arrow-triangle-merge",
    "rectangle-3-group",
    "drop",
    "arrow-triangle-2-circlepath",
    "rectangle-portrait-on-rectangle-portrait",
    "globe",
    "arrow-up-right-square",
    "link",
    "square-3-layers-3d",
    "shippingbox-and-arrow-up",
    "tag",
    "doc-on-doc",
    "chart-bar",
    "curlybraces-square",
    "server-rack",
    "text-bubble",
    "info-circle",
    "link-badge",
    "hammer",
    "arrow-triangle-pull",
    "person-badge-checkmark",
    "exclamationmark-triangle",
    "calendar",
    "circles-row",
    "slider-horizontal-1",
    "plus-minus",
    "folder-tabs",
    "text-t",
    "text-editor",
    "password-field",
    "toggle",
    "thought-bubble",
    "shield",
  ] as const)("renders the registered %s glyph", (name) => {
    const { container } = render(<Icon name={name} />)
    expect(container.querySelector("svg")).toHaveAttribute("data-icon", name)
    expect(container.querySelector(".lq-icon-wave")).toBeInTheDocument()
  })

  it("is decorative by default (aria-hidden='true')", () => {
    const { container } = render(<Icon name="volume" />)
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
  })

  it("forwards a consumer className", () => {
    const { container } = render(<Icon name="volume" className="custom-x" />)
    const classes = container.querySelector("svg")?.getAttribute("class")?.split(/\s+/)
    expect(classes).toContain("lq-icon")
    expect(classes).toContain("custom-x")
  })

  it("applies the tint via data-tint", () => {
    const { container } = render(<Icon name="volume" tint="blue" />)
    expect(container.querySelector("svg")).toHaveAttribute("data-tint", "blue")
  })

  it("rejects an unregistered name at the type level (audit §7 — strict IconName)", () => {
    // @ts-expect-error — "totally-unknown-glyph" is not a registered IconName and no `glyph` was supplied
    const { container } = render(<Icon name="totally-unknown-glyph" />)
    // Runtime still doesn't crash for an untyped JS caller (defensive fallback).
    expect(container.querySelector("svg")).toBeInTheDocument()
  })

  it("renders the supplied glyph on the explicit custom path, not the placeholder", () => {
    const { container } = render(<Icon glyph={<path data-testid="custom-path" />} />)
    const svg = container.querySelector("svg")
    expect(svg).toBeInTheDocument()
    expect(svg?.querySelector("[data-testid='custom-path']")).toBeInTheDocument()
    expect(svg?.querySelector(".lq-icon-glyph")).not.toBeInTheDocument()
    expect(svg).toHaveAttribute("data-icon", "custom")
  })

  it("carries an explicit custom name onto data-icon alongside a custom glyph", () => {
    const { container } = render(<Icon glyph={<path />} name="brand-logo" />)
    expect(container.querySelector("svg")).toHaveAttribute("data-icon", "brand-logo")
  })

  it("rejects combining a registered name with a custom glyph (audit §7 — mutually exclusive)", () => {
    // @ts-expect-error — `glyph` is `never` on the registered-name arm
    const { container } = render(<Icon name="volume" glyph={<path />} />)
    expect(container.querySelector("svg")).toBeInTheDocument()
  })

  it("forwards a ref to the rendered <svg>, identical to the rendered .lq-icon node", () => {
    const ref = createRef<SVGSVGElement>()
    const { container } = render(<Icon name="volume" ref={ref} />)
    expect(ref.current).toBeInstanceOf(SVGSVGElement)
    expect(ref.current).toBe(container.querySelector(".lq-icon"))
  })

  it("rejects the removed dead props at the type level (A12)", () => {
    // @ts-expect-error — `material` is not an Icon prop (A12 dropped PresentationalProps)
    expect(() => render(<Icon name="volume" material="clear" />)).not.toThrow()
    // @ts-expect-error — `perf` is not an Icon prop
    expect(() => render(<Icon name="volume" perf="high" />)).not.toThrow()
    // @ts-expect-error — `asChild` is not an Icon prop
    expect(() => render(<Icon name="volume" asChild />)).not.toThrow()
  })

  it.each(["mini", "small", "regular", "large", "xlarge"] as const)(
    "supports token size %s for registered and custom icons",
    (size) => {
      const { container } = render(
        <>
          <Icon name="volume" size={size} />
          <Icon glyph={<path />} size={size} />
        </>,
      )
      for (const icon of container.querySelectorAll("svg")) {
        expect(icon).toHaveAttribute("data-size", size)
        expect(icon).not.toHaveAttribute("style")
      }
    },
  )

  it("preserves contextual sizing when size is omitted", () => {
    const { container } = render(<Icon name="volume" />)
    expect(container.querySelector("svg")).not.toHaveAttribute("data-size")
  })

  it("rejects children at the type level (charter §8 — children role: none)", () => {
    // @ts-expect-error — Icon takes no children; custom glyphs use `glyph`, never `children`
    expect(() => render(<Icon name="volume">nope</Icon>)).not.toThrow()
  })

  it("is not a glass surface (no data-glass-* on the svg)", () => {
    const { container } = render(<Icon name="volume" />)
    const svg = container.querySelector("svg")
    expect(svg).not.toHaveAttribute("data-glass-material")
    expect(svg).not.toHaveAttribute("data-glass-perf")
  })
})

/** Compile-only: public props wrappers must work without weakening literal validation. */
const Wrapped = (forwarded: IconProps) => <Icon {...forwarded} />
const Extracted = (forwarded: ComponentProps<typeof Icon>) => <Icon {...forwarded} />

function iconForwardingTypeContracts(props: IconProps, registeredName: IconName, unionName: "volume" | "copy") {
  const ref = createRef<SVGSVGElement>()
  ;<Wrapped {...props} />
  ;<Extracted {...props} />
  ;<Icon {...props} ref={ref} />
  ;<Icon name={registeredName} ref={ref} />
  ;<Icon name={unionName} />
  ;<Icon glyph={<path />} name="local-brand" ref={ref} />
  const registered = { name: "volume" as const, ref }
  const custom = { name: "local-brand" as const, glyph: <path />, ref }
  ;<Icon {...registered} />
  ;<Icon {...custom} />
  // @ts-expect-error Registered-name unions cannot carry a custom glyph.
  ;<Icon name={unionName} glyph={<path />} />
  // @ts-expect-error A registered-name variable cannot carry a custom glyph.
  ;<Icon name={registeredName} glyph={<path />} />
  // @ts-expect-error Object spreads preserve registered-name exclusivity.
  ;<Icon {...registered} glyph={<path />} />
  // @ts-expect-error Unknown names still require an explicit custom glyph.
  ;<Icon name="local-brand" />
  // @ts-expect-error SVG ref type remains concrete.
  ;<Icon name="volume" ref={createRef<HTMLButtonElement>()} />
}

it("keeps forwarded IconProps and compiler-extracted props supported", () => {
  expect(iconForwardingTypeContracts).toBeTypeOf("function")
})
