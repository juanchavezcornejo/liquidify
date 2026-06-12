import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"
import "@testing-library/jest-dom/vitest"

// Vitest runs without global injection, so RTL's auto-cleanup hook never
// registers — unmount each render between tests so the jsdom document does
// not accumulate across cases in the same file.
afterEach(() => {
  cleanup()
})

// jsdom has no canvas backend; calling getContext logs a "Not implemented"
// error. Stub it to return null so any stray canvas use resolves
// deterministically without console noise (the engine itself is CSS/SVG only,
// ADR-0011).
if (typeof HTMLCanvasElement !== "undefined") {
  HTMLCanvasElement.prototype.getContext = () => null
}
