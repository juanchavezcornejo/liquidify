/// <reference types="@testing-library/jest-dom" />
import { describe, expect, it } from "vitest"
import { ownDescriptionToken } from "./description-token"

describe("Popup description-token ownership", () => {
  it("keeps simultaneous owners stable through consumer edits and independent cleanup", async () => {
    const trigger = document.createElement("button")
    trigger.setAttribute("aria-describedby", "help help error")
    const releaseA = ownDescriptionToken(trigger, "tooltip-a")
    const releaseB = ownDescriptionToken(trigger, "tooltip-b")
    // A separate observer detects accidental repeated writes without relying
    // on order-sensitive polling (which an infinite microtask loop can starve).
    let writes = 0
    const observer = new MutationObserver(() => {
      writes++
    })
    observer.observe(trigger, { attributes: true, attributeFilter: ["aria-describedby"] })
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(trigger).toHaveAttribute("aria-describedby", "help error tooltip-a tooltip-b")
    expect(writes).toBe(0)
    trigger.setAttribute("aria-describedby", "new-help error")
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(trigger).toHaveAttribute("aria-describedby", "new-help error tooltip-a tooltip-b")
    expect(writes).toBeLessThanOrEqual(3)
    releaseA()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(trigger).toHaveAttribute("aria-describedby", "new-help error tooltip-b")
    releaseB()
    expect(trigger).toHaveAttribute("aria-describedby", "new-help error")
    observer.disconnect()
  })
  it("leaves no attribute when its last owned token is removed", () => {
    const trigger = document.createElement("button")
    const release = ownDescriptionToken(trigger, "tooltip")
    expect(trigger).toHaveAttribute("aria-describedby", "tooltip")
    release()
    expect(trigger).not.toHaveAttribute("aria-describedby")
  })
})
