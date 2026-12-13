import { afterEach, describe, expect, it, vi } from "vitest"
import type { MorphRegistration } from "./morph-context"
import { createMorphController } from "./morph-controller"
import { type MorphRect, morphPath } from "./morph-geometry"

const clock = vi.hoisted(() => ({ callbacks: new Set<(dt: number) => void>() }))
vi.mock("./index", async (original) => ({
  ...(await original<typeof import("./index")>()),
  getSharedScheduler: () => ({
    subscribe(cb: (dt: number) => void) {
      clock.callbacks.add(cb)
      return () => clock.callbacks.delete(cb)
    },
  }),
}))
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  clock.callbacks.clear()
})
const tick = () => {
  for (const cb of [...clock.callbacks]) cb(1 / 60)
}
const settle = () => {
  for (let n = 0; n < 300 && clock.callbacks.size; n++) tick()
}

function fixture(animated = true) {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  const root = document.createElement("div")
  const layer = document.createElement("div")
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path")
  const node = document.createElement("div")
  const content = document.createElement("div")
  node.append(content)
  root.append(layer, node)
  let rect: MorphRect = { x: 0, y: 0, width: 44, height: 44, radius: 22 }
  vi.spyOn(root, "getBoundingClientRect").mockImplementation(() => ({ x: 0, y: 0, width: 44, height: 44 }) as DOMRect)
  vi.spyOn(node, "getBoundingClientRect").mockImplementation(() => rect as DOMRect)
  vi.spyOn(window, "getComputedStyle").mockImplementation(
    () =>
      ({
        borderTopLeftRadius: `${rect.radius ?? 0}px`,
        borderTopRightRadius: `${rect.topRightRadius ?? rect.radius ?? 0}px`,
        borderBottomRightRadius: `${rect.bottomRightRadius ?? rect.radius ?? 0}px`,
        borderBottomLeftRadius: `${rect.bottomLeftRadius ?? rect.radius ?? 0}px`,
      }) as CSSStyleDeclaration,
  )
  const item: MorphRegistration = { id: "one", node, content, surface: node, present: true, complete: vi.fn() }
  const items = new Map([[item.id, item]])
  const controller = createMorphController(root, layer, path, items, () => ({ spacing: 0, animated }), vi.fn())
  controller.measure()
  return {
    controller,
    items,
    root,
    item,
    layer,
    path,
    setRect(next: MorphRect) {
      rect = next
    },
  }
}

describe("morph controller", () => {
  it("interpolates independent corners and reverses from the current geometry", () => {
    const { controller, path, setRect } = fixture()
    const start = path.getAttribute("d")
    const target = {
      x: 80,
      y: 40,
      width: 180,
      height: 120,
      radius: 0,
      topRightRadius: 8,
      bottomRightRadius: 16,
      bottomLeftRadius: 24,
    }
    setRect(target)
    controller.measure()
    tick()
    const midway = path.getAttribute("d")
    expect(midway).not.toBe(start)
    expect(midway).not.toBe(morphPath([target], 0))
    setRect({ x: 0, y: 0, width: 44, height: 44, radius: 22 })
    controller.measure()
    expect(path.getAttribute("d")).toBe(midway)
    settle()
    expect(path.getAttribute("d")).toBe(start)
    expect(clock.callbacks.size).toBe(0)
    controller.destroy()
  })
  it("keeps the same spring trajectory at 30, 60 and 120 Hz", () => {
    const paths = [30, 60, 120].map((rate) => {
      const { controller, path, setRect } = fixture()
      setRect({ x: 120, y: 0, width: 44, height: 44, radius: 22 })
      controller.measure()
      for (let frame = 0; frame < rate / 5; frame++) {
        for (const cb of clock.callbacks) cb(1 / rate)
      }
      const geometry = path.getAttribute("d")
      controller.destroy()
      return geometry
    })
    expect(paths[0]).toBe(paths[1])
    expect(paths[1]).toBe(paths[2])
  })
  it("expands decorative bounds beyond the host without clipping live content", () => {
    const { controller, path, layer, setRect, item } = fixture()
    setRect({ x: -100, y: -80, width: 200, height: 140, radius: 16 })
    controller.measure()
    settle()
    expect(layer.style.left).toBe("-100px")
    expect(layer.style.top).toBe("-80px")
    expect(layer.style.width).toBe("200px")
    expect(path.getAttribute("transform")).toBe("translate(100 80)")
    expect(item.content.style.clipPath).toBe("")
    controller.destroy()
    expect(item.node.hasAttribute("data-glass-morph-surface")).toBe(false)
  })
  it("splits from a full source surface and merges back without shrinking to a point", () => {
    const { controller, items, root, path, item } = fixture()
    const node = document.createElement("div")
    const content = document.createElement("div")
    node.append(content)
    root.append(node)
    vi.spyOn(node, "getBoundingClientRect").mockReturnValue({ x: 100, y: 0, width: 44, height: 44 } as DOMRect)
    const child: MorphRegistration = {
      id: "child",
      node,
      content,
      surface: node,
      present: true,
      sourceId: item.id,
      complete: vi.fn(),
    }
    items.set(child.id, child)
    controller.measure()
    // At the split boundary both silhouettes occupy the complete source.
    expect(path.getAttribute("d")?.match(/Z/g)).toHaveLength(2)
    expect(content.style.opacity).toBe("0")
    tick()
    expect(content.style.opacity).toBe("0")
    for (let frame = 0; frame < 4; frame++) tick()
    expect(Number(content.style.opacity)).toBeGreaterThan(0)
    expect(Number(content.style.opacity)).toBeLessThan(1)
    settle()
    expect(content.style.opacity).toBe("")
    child.present = false
    controller.measure()
    for (let frame = 0; frame < 5; frame++) tick()
    expect(Number(content.style.opacity)).toBeGreaterThan(0)
    expect(Number(content.style.opacity)).toBeLessThan(1)
    // Height stays constant through fusion, instead of becoming a tiny blob.
    for (let frame = 0; frame < 30; frame++) {
      const radii = [...(path.getAttribute("d") ?? "").matchAll(/a([\d.]+),/g)].map((match) => Number(match[1]))
      expect(radii.length).toBeGreaterThanOrEqual(4)
      expect(radii.every((radius) => radius === 22)).toBe(true)
      tick()
    }
    settle()
    expect(child.complete).toHaveBeenCalledOnce()
    expect(path.getAttribute("d")?.match(/Z/g)).toHaveLength(1)
    controller.destroy()
  })
  it("crossfades replacement content without blank frames, including a reversal", () => {
    const { controller, root, items, item } = fixture()
    const node = document.createElement("div")
    const content = document.createElement("div")
    node.append(content)
    root.append(node)
    vi.spyOn(node, "getBoundingClientRect").mockReturnValue({ x: 80, y: 0, width: 44, height: 44 } as DOMRect)
    const child = { id: "child", node, content, surface: node, present: true, sourceId: item.id, complete: vi.fn() }
    items.set(child.id, child)
    item.present = false
    controller.measure()
    const opacity = (element: HTMLElement) => Number(element.style.opacity || "1")
    for (let frame = 0; frame < 24; frame++) {
      if (frame === 6) {
        child.present = false
        item.present = true
        controller.measure()
      }
      tick()
      expect(opacity(item.content) + opacity(content)).toBeCloseTo(1, 4)
    }
    settle()
    expect(item.complete).not.toHaveBeenCalled()
    controller.destroy()
  })
  it("clears a skipped exit before a deferred commit and can immediately re-enter", () => {
    const { controller, item } = fixture(false)
    item.present = false
    controller.measure()
    expect(item.content.style.opacity).toBe("0")
    item.present = true
    controller.measure()
    expect(item.node.style.position).toBe("")
    expect(item.content.style.opacity).toBe("")
    controller.destroy()
  })
  it("keeps exits out of flow until the renderer hides them, then restores layout styles", () => {
    const { controller, item } = fixture()
    item.node.style.width = "75%"
    item.node.style.position = "relative"
    item.present = false
    controller.measure()
    expect(item.node.style.position).toBe("absolute")
    expect(item.complete).not.toHaveBeenCalled()
    settle()
    expect(item.complete).toHaveBeenCalledOnce()
    // React may commit the hidden attribute after this animation frame.
    expect(item.node.style.position).toBe("absolute")
    item.node.hidden = true
    controller.measure()
    expect(item.node.style.width).toBe("75%")
    expect(item.node.style.position).toBe("relative")
    expect(clock.callbacks.size).toBe(0)
    controller.destroy()
  })
})

it("unobserves removed surfaces before measuring the remaining collection", () => {
  const unobserve = vi.fn()
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve = unobserve
      disconnect() {}
    },
  )
  const { controller, items, item } = fixture()
  items.delete(item.id)
  controller.measure()
  expect(unobserve).toHaveBeenCalledWith(item.node)
  controller.destroy()
})
