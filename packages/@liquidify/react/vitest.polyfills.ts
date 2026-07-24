// Runs as the FIRST setup file, before any module (notably react-dom, pulled in
// by @testing-library/react in vitest.setup.ts) is imported. Ordering matters:
// react-dom feature-detects `AnimationEvent`/`TransitionEvent` when its event
// plugins register at import time, and jsdom (as of v29) no longer exposes those
// constructors. If react-dom loads first, it never wires `onAnimationEnd` /
// `onTransitionEnd`, so exit-animation unmount paths (Overlay, Popup,
// DisclosureGroup drop their close flag on the panel's animationend) can't be
// driven under test — and @testing-library's `fireEvent.animationEnd` also needs
// the constructor to build a real, bubbling event. Restoring minimal spec-shaped
// constructors here, before react-dom is imported, wires both. Real browsers ship
// them, so this only patches the jsdom test environment.

if (typeof globalThis.AnimationEvent === "undefined") {
  class AnimationEventPolyfill extends Event {
    readonly animationName: string
    readonly elapsedTime: number
    readonly pseudoElement: string
    constructor(type: string, init: AnimationEventInit = {}) {
      super(type, init)
      this.animationName = init.animationName ?? ""
      this.elapsedTime = init.elapsedTime ?? 0
      this.pseudoElement = init.pseudoElement ?? ""
    }
  }
  globalThis.AnimationEvent = AnimationEventPolyfill as unknown as typeof AnimationEvent
}

if (typeof globalThis.TransitionEvent === "undefined") {
  class TransitionEventPolyfill extends Event {
    readonly propertyName: string
    readonly elapsedTime: number
    readonly pseudoElement: string
    constructor(type: string, init: TransitionEventInit = {}) {
      super(type, init)
      this.propertyName = init.propertyName ?? ""
      this.elapsedTime = init.elapsedTime ?? 0
      this.pseudoElement = init.pseudoElement ?? ""
    }
  }
  globalThis.TransitionEvent = TransitionEventPolyfill as unknown as typeof TransitionEvent
}

// jsdom (v29) does not implement the WHATWG `reportError` global. Real browsers
// ship it — it is ShareLink's documented no-`onError` fallback, surfacing a
// rejected native share to the global error-reporting path instead of leaking a
// non-deterministic unhandled promise rejection. Route the jsdom fallback to
// console.error so the call site can stay unconditional.
if (typeof globalThis.reportError === "undefined") {
  globalThis.reportError = (error: unknown): void => {
    console.error(error)
  }
}
