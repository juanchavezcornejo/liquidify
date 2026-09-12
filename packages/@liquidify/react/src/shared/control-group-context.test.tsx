import { expect, it, vi } from "vitest"
import { ControlGroupContext } from "./control-group-context"

it("preserves context identity when independent bundles evaluate the module again", async () => {
  vi.resetModules()
  const independent = await import("./control-group-context")
  expect(independent.ControlGroupContext).toBe(ControlGroupContext)
})
