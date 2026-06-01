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
// error. The glass engine's WebGL probe calls it during tier negotiation, so
// stub it to return null — detection resolves deterministically to the
// standard tier without console noise. Tests exercising the WebGL-present
// path mock document.createElement directly and are unaffected.
if (typeof HTMLCanvasElement !== "undefined") {
  HTMLCanvasElement.prototype.getContext = () => null
}
