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

// jsdom cannot perform cross-document navigation. A click on an `<a href>` that
// is not prevented schedules `navigate()` on a 0 ms timer (jsdom
// HTMLHyperlinkElementUtils#_followAHyperlink), which logs a
// "Not implemented: navigation to another Document" jsdomError. That timer
// fires AFTER the triggering test has completed; on some Node versions the
// async error escalates to a fatal uncaught exception that kills the Vitest
// worker before it can report — observed on CI (Node 24), where the whole
// react suite dies at the first such click. Link/ShareLink tests click real
// anchors on purpose (to prove navigation is NOT swallowed), so the noise is
// unavoidable at the test level. Suppress the default navigation action at the
// document's bubble phase instead: it runs AFTER component and consumer
// handlers have already observed the un-prevented event, so it changes only the
// post-dispatch navigation jsdom cannot do anyway — never what a handler sees.
if (typeof document !== "undefined") {
  document.addEventListener("click", (event) => {
    const target = event.target
    if (target instanceof Element && target.closest("a[href]")) {
      event.preventDefault()
    }
  })
}
