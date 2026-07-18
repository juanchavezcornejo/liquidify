/**
 * Unit suite for {@link ariaDataProps} — the shared `aria-*` / `data-*`
 * passthrough filter every curated component forwards onto its root.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): in passthrough.ts drop the `key.startsWith("data-")`
 * arm of the filter and the "keeps data-* entries" case goes red (data
 * attributes are dropped alongside the unknown props).
 */

import { describe, expect, it } from "vitest"
import { ariaDataProps } from "./passthrough"

describe("ariaDataProps", () => {
  it("keeps aria-* entries", () => {
    expect(ariaDataProps({ "aria-expanded": true, "aria-haspopup": "dialog", "aria-controls": "x" })).toEqual({
      "aria-expanded": true,
      "aria-haspopup": "dialog",
      "aria-controls": "x",
    })
  })

  it("keeps data-* entries", () => {
    expect(ariaDataProps({ "data-state": "open", "data-foo": 1 })).toEqual({
      "data-state": "open",
      "data-foo": 1,
    })
  })

  it("drops every prop that is neither aria-* nor data-*", () => {
    expect(ariaDataProps({ className: "x", onClick: () => {}, title: "t", ariacamel: 1, dataFoo: 2 })).toEqual({})
  })

  it("returns an empty object for empty rest", () => {
    expect(ariaDataProps({})).toEqual({})
  })

  it("preserves falsy aria-*/data-* values verbatim (never coerces or filters them)", () => {
    expect(ariaDataProps({ "aria-expanded": false, "data-state": "" })).toEqual({
      "aria-expanded": false,
      "data-state": "",
    })
  })
})
