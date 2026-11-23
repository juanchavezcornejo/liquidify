import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const colors = JSON.parse(readFileSync(resolve(__dirname, "raw/ios/color.json"), "utf8")).color
const alpha = (name: string): number => Number(colors[name].$value.match(/,\s*([\d.]+)\)$/)[1])

describe("selection coat composition", () => {
  it("preserves quaternary-label alpha at the shared 40% coat opacity", () => {
    expect(alpha("selection-coat-dark") * 0.4).toBeCloseTo(alpha("label-quaternary-dark"))
    expect(alpha("selection-coat-ic-dark") * 0.4).toBeCloseTo(alpha("label-quaternary-ic-dark"))
  })
})
