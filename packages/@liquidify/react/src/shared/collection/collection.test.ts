/**
 * collection.test.ts — the shared collection-identity contract (audit §6.5,
 * decided §16.6): every public collection item carries a consumer-supplied,
 * stable `id`; duplicate ids are dev-validated with a tested production
 * fallback; active/selected identity is re-resolved after reorder, removal,
 * or disable, and a missing controlled value never echoes the raw internal
 * key back to the DOM/AT.
 *
 * Written FIRST (red) — `../collection` does not exist yet. Alert,
 * ActionSheet, ContextMenu, Picker, and SegmentedControl are all meant to
 * apply this contract once, from here (§16.6).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { type CollectionItem, resolveActiveId, resolveCollection } from "./collection"

const items = (specs: ReadonlyArray<{ id: string; disabled?: boolean }>): CollectionItem[] =>
  specs.map((s) => ({ id: s.id, disabled: s.disabled }))

describe("resolveCollection — the id contract", () => {
  let originalEnv: string | undefined

  beforeEach(() => {
    originalEnv = process.env.NODE_ENV
  })

  afterEach(() => {
    process.env.NODE_ENV = originalEnv
    vi.restoreAllMocks()
  })

  it("passes unique-id collections through unchanged and warns about nothing", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const list = items([{ id: "a" }, { id: "b" }, { id: "c" }])

    const resolved = resolveCollection(list, "Alert")

    expect(resolved.map((it) => it.id)).toEqual(["a", "b", "c"])
    expect(error).not.toHaveBeenCalled()
  })

  it("permits duplicate VISIBLE LABELS — the contract keys by id, not by role+label", () => {
    // Distinct ids, identical labels: no error, both rows survive. Labels are
    // not part of the CollectionItem identity contract at all.
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const list = [
      { id: "row-1", label: "Delete" },
      { id: "row-2", label: "Delete" },
    ]

    const resolved = resolveCollection(list, "ActionSheet")

    expect(resolved).toHaveLength(2)
    expect(error).not.toHaveBeenCalled()
  })

  it("dev-validates duplicate ids: warns, naming the component and the offending id", () => {
    process.env.NODE_ENV = "development"
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const list = items([{ id: "dup" }, { id: "b" }, { id: "dup" }])

    resolveCollection(list, "ContextMenu")

    expect(error).toHaveBeenCalled()
    const messages = error.mock.calls.map((call) => call.join(" ")).join("\n")
    expect(messages).toContain("ContextMenu")
    expect(messages).toContain("dup")
  })

  it("does not warn in production for duplicate ids", () => {
    process.env.NODE_ENV = "production"
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const list = items([{ id: "dup" }, { id: "dup" }])

    resolveCollection(list, "Picker")

    expect(error).not.toHaveBeenCalled()
  })

  it("production fallback: duplicate ids are deduped, first occurrence wins, tested explicitly", () => {
    process.env.NODE_ENV = "production"
    vi.spyOn(console, "error").mockImplementation(() => {})
    const first = { id: "dup", disabled: false }
    const second = { id: "dup", disabled: true }
    const list = [first, { id: "b" }, second]

    const resolved = resolveCollection(list, "SegmentedControl")

    expect(resolved.map((it) => it.id)).toEqual(["dup", "b"])
    // First occurrence wins — the surviving "dup" row is `first`, not `second`.
    expect(resolved.find((it) => it.id === "dup")).toBe(first)
  })

  it("the same dedupe fallback applies in dev too, alongside the warning", () => {
    process.env.NODE_ENV = "development"
    vi.spyOn(console, "error").mockImplementation(() => {})
    const list = items([{ id: "dup" }, { id: "dup" }, { id: "dup" }])

    const resolved = resolveCollection(list, "Alert")

    expect(resolved).toHaveLength(1)
  })

  it("an empty collection resolves to an empty collection without warning", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})

    const resolved = resolveCollection([], "Alert")

    expect(resolved).toEqual([])
    expect(error).not.toHaveBeenCalled()
  })
})

describe("resolveActiveId — reconciliation after mutation", () => {
  it("returns undefined for an empty collection regardless of the requested id", () => {
    expect(resolveActiveId([], "anything")).toBeUndefined()
    expect(resolveActiveId([], undefined)).toBeUndefined()
  })

  it("returns undefined when no active id is supplied", () => {
    const list = items([{ id: "a" }, { id: "b" }])
    expect(resolveActiveId(list, undefined)).toBeUndefined()
  })

  it("one item, enabled, matching id: resolves to that id", () => {
    const list = items([{ id: "only" }])
    expect(resolveActiveId(list, "only")).toBe("only")
  })

  it("one item, disabled, matching id: resolves to undefined (all-disabled case)", () => {
    const list = items([{ id: "only", disabled: true }])
    expect(resolveActiveId(list, "only")).toBeUndefined()
  })

  it("all items disabled: resolves to undefined no matter which id was active", () => {
    const list = items([
      { id: "a", disabled: true },
      { id: "b", disabled: true },
      { id: "c", disabled: true },
    ])
    expect(resolveActiveId(list, "b")).toBeUndefined()
  })

  it("reorder: the same id is still resolved after items change position", () => {
    const before = items([{ id: "a" }, { id: "b" }, { id: "c" }])
    const after = items([{ id: "c" }, { id: "a" }, { id: "b" }])

    expect(resolveActiveId(before, "b")).toBe("b")
    expect(resolveActiveId(after, "b")).toBe("b")
  })

  it("removal: the active item is gone — resolves to undefined, never the stale id", () => {
    const before = items([{ id: "a" }, { id: "b" }, { id: "c" }])
    const after = before.filter((it) => it.id !== "b")

    expect(resolveActiveId(before, "b")).toBe("b")
    expect(resolveActiveId(after, "b")).toBeUndefined()
  })

  it("disable: the active item becomes disabled — re-resolves forward to the next enabled item", () => {
    const list = items([{ id: "a" }, { id: "b", disabled: true }, { id: "c" }])
    expect(resolveActiveId(list, "b")).toBe("c")
  })

  it("disable with no enabled item ahead: re-resolves backward to the nearest enabled item", () => {
    const list = items([{ id: "a" }, { id: "b", disabled: true }, { id: "c", disabled: true }])
    expect(resolveActiveId(list, "b")).toBe("a")
  })

  it("missing controlled value: an id absent from items never surfaces as the resolved id", () => {
    const list = items([{ id: "a" }, { id: "b" }])
    const resolved = resolveActiveId(list, "ghost-internal-key")

    expect(resolved).not.toBe("ghost-internal-key")
    expect(resolved).toBeUndefined()
  })

  it("rapid input: repeated reconciliation calls across a mutation burst stay stable", () => {
    let list = items([{ id: "a" }, { id: "b" }, { id: "c" }])
    let active: string | undefined = "b"

    active = resolveActiveId(list, active)
    expect(active).toBe("b")

    list = list.map((it) => (it.id === "b" ? { ...it, disabled: true } : it))
    active = resolveActiveId(list, active)
    expect(active).toBe("c")

    list = list.filter((it) => it.id !== "c")
    active = resolveActiveId(list, active)
    expect(active).toBeUndefined()
  })
})
