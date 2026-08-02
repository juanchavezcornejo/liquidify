/**
 * item-children.test.tsx — the compound-children reader for collection-shaped
 * controls (children role: `items`, charter §8).
 *
 * The contract under test: marker children become item props in order,
 * everything else is filtered in EVERY environment (a shipped app degrades to
 * "that node is ignored" rather than crashing on a missing `value`) while the
 * complaint about it is dev-only.
 */
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { readItemChildren } from "./item-children"

interface ItemProps {
  readonly value: string
  readonly children?: ReactNode
}

const Item = (_props: ItemProps): null => null
const Other = (_props: { value: string }): null => null

const read = (children: ReactNode): readonly ItemProps[] => readItemChildren<ItemProps>(children, Item, "Tabs")

describe("readItemChildren", () => {
  let originalEnv: string | undefined

  beforeEach(() => {
    originalEnv = process.env.NODE_ENV
  })

  afterEach(() => {
    process.env.NODE_ENV = originalEnv
    vi.restoreAllMocks()
  })

  it("returns each marker child's props, in order, and complains about nothing", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})

    const items = read([<Item key="a" value="a" />, <Item key="b" value="b" />])

    expect(items.map((it) => it.value)).toEqual(["a", "b"])
    expect(error).not.toHaveBeenCalled()
  })

  it("carries the marker's children through — the item's own panel content", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})

    const items = read(
      <Item value="a">
        <p>panel</p>
      </Item>,
    )

    expect(items[0]?.children).toBeDefined()
  })

  it("filters a non-marker child and names the component in the dev error", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})

    const items = read([<Item key="a" value="a" />, <Other key="x" value="x" />])

    expect(items.map((it) => it.value)).toEqual(["a"])
    expect(error).toHaveBeenCalledTimes(1)
    expect(String(error.mock.calls[0]?.[0])).toContain("[Tabs]")
    expect(String(error.mock.calls[0]?.[0])).toContain("Tabs.Item")
  })

  it("filters stray text the same way", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})

    expect(read([<Item key="a" value="a" />, "stray"]).map((it) => it.value)).toEqual(["a"])
    expect(error).toHaveBeenCalledTimes(1)
  })

  it("ignores a false conditional without complaining — React drops it before we see it", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})

    expect(read([<Item key="a" value="a" />, false]).map((it) => it.value)).toEqual(["a"])
    expect(error).not.toHaveBeenCalled()
  })

  it("returns an empty list for no children at all", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(read(null)).toEqual([])
  })

  it("still filters in production, but silently — degrade, never crash", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    process.env.NODE_ENV = "production"

    const items = read([<Item key="a" value="a" />, <Other key="x" value="x" />])

    expect(items.map((it) => it.value)).toEqual(["a"])
    expect(error).not.toHaveBeenCalled()
  })
})
