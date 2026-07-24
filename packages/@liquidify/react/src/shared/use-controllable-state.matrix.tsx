/*
 * Shared COMPONENT-level controlled/uncontrolled contract matrix (audit
 * 2026-07 §9; §14 gate table row `controlled_state_contract` — "component
 * test: shared controlled/uncontrolled matrix per triad").
 * (Plain block comment, not TSDoc: the triad-prop snippet below carries
 * unescaped `{`/`>` characters that tsdoc_syntax would reject.)
 *
 * The hook-level suite (use-controllable-state.test.tsx) proves the state
 * machine itself; this harness re-proves the same ten-case contract through
 * each consuming component's REAL DOM surface — public triad prop names,
 * gesture wiring, seed transforms (e.g. Slider quantising its defaultValue),
 * and the componentName/propName plumbing behind the dev mode-switch warning
 * — so a component cannot silently mis-wire the machine it delegates to.
 *
 * Each consuming triad's unit suite calls `describeControlledStateContract`
 * once with a small adapter:
 *
 *   describeControlledStateContract<boolean>({
 *     componentName: "Toggle",   // asserted inside the mode-switch warning
 *     propName: "checked",       // asserted inside the mode-switch warning
 *     initial: false,            // seed value for the matrix
 *     other: true,               // a distinct value (parent-driven / later-default cases)
 *     expectedRequest: true,     // what `requestChange` asks for, starting from `initial`
 *     element: (triad) => <Toggle aria-label="Wi-Fi" checked={triad.value} … />,
 *     readValue: () => …,        // resolved state read back off the rendered DOM
 *     requestChange: () => …,    // a user gesture requesting a change away from `initial`
 *     ssrMarker: (v) => …,       // substring proving `v` inside renderToString output
 *     silentInteractions: […],   // gestures that must emit nothing (§9 cases 6–7)
 *   })
 *
 * Ten-case matrix (§9) → its below:
 *   1 uncontrolled seed .............. case 1
 *   2 uncontrolled update ............ case 2
 *   3 controlled request w/o mutation  case 3
 *   4 parent-driven update ........... case 4
 *   5 later default ignored .......... case 5
 *   6 same-value policy .............. cases 6/7 (adapter silentInteractions)
 *   7 disabled/no-op/cancel silent ... cases 6/7 (adapter silentInteractions)
 *   8 mode-switch warning ............ case 8 (both directions)
 *   9 StrictMode ..................... case 9
 *  10 SSR ............................ case 10
 *
 * The standalone `controlled_state_contract` checker under scripts/checks/
 * (asserting every triad suite wires this harness) is deferred to the gates
 * cluster — scripts/checks/ is outside the use-controllable-state cluster's
 * footprint; this file is the component-test substrate that checker will
 * enforce.
 *
 * Mutation probe (ADR-0002): make a consuming component copy its controlled
 * prop into internal state — that triad's case 3 goes red.
 */

import { render } from "@testing-library/react"
import { type ReactElement, StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

/**
 * The normalised triad the matrix drives. The adapter maps these onto the
 * component's public prop names — `checked` / `defaultChecked` / `onChange`,
 * `expanded` / `defaultExpanded` / `onExpandedChange`, and so on — which is
 * exactly the wiring under test.
 */
export interface ControlledTriadProps<T> {
  readonly value?: T
  readonly defaultValue?: T
  readonly onChange?: (next: T) => void
}

/**
 * One interaction that must emit nothing (§9 cases 6–7: a same-value request,
 * a disabled interaction, or a cancelled gesture).
 */
export interface SilentInteraction<T> {
  /** Test-name fragment, e.g. `"a cancelled drag gesture"`. */
  readonly name: string
  /** Renders the component wired to the given change callback. */
  readonly element: (onChange: (next: T) => void) => ReactElement
  /** Drives the gesture that must stay silent. */
  readonly interact: () => void
}

/** Adapter a consuming triad supplies to {@link describeControlledStateContract}. */
export interface ControlledStateContractAdapter<T> {
  /** Public component name — must appear in the dev mode-switch warning. */
  readonly componentName: string
  /** Public controlled prop name — must appear in the dev mode-switch warning. */
  readonly propName: string
  /** Seed value the matrix starts every case from. */
  readonly initial: T
  /** A value distinct from `initial` (parent-driven and later-default cases). */
  readonly other: T
  /** The value {@link ControlledStateContractAdapter.requestChange} requests when the state is `initial`. */
  readonly expectedRequest: T
  /** Renders the component with the normalised triad mapped onto its public props. */
  readonly element: (triad: ControlledTriadProps<T>) => ReactElement
  /** Reads the resolved state back off the rendered DOM (aria attributes). */
  readonly readValue: () => T
  /** Drives a user gesture requesting a change away from `initial`. */
  readonly requestChange: () => void
  /** A substring that proves the given value inside renderToString output. */
  readonly ssrMarker: (value: T) => string
  /** Gestures that must emit nothing — at least one per triad (§9 cases 6–7). */
  readonly silentInteractions: readonly SilentInteraction<T>[]
}

/**
 * Registers the §9 ten-case controlled/uncontrolled matrix against one
 * consuming component. Call once per triad from that component's unit suite;
 * the host file's own lifecycle hooks (cleanup, jsdom shims) apply to every
 * case this registers.
 */
export const describeControlledStateContract = <T,>(adapter: ControlledStateContractAdapter<T>): void => {
  const {
    componentName,
    propName,
    initial,
    other,
    expectedRequest,
    element,
    readValue,
    requestChange,
    ssrMarker,
    silentInteractions,
  } = adapter

  describe(`${componentName} — controlled/uncontrolled contract (§9 ten-case matrix)`, () => {
    it("case 1 — uncontrolled: seeds the rendered state from the default prop", () => {
      render(element({ defaultValue: initial }))
      expect(readValue()).toEqual(initial)
    })

    it("case 2 — uncontrolled: an interaction updates the rendered state and notifies exactly once", () => {
      const onChange = vi.fn()
      render(element({ defaultValue: initial, onChange }))
      requestChange()
      expect(readValue()).toEqual(expectedRequest)
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith(expectedRequest)
    })

    it("case 3 — controlled: an interaction notifies but never mutates the rendered state", () => {
      const onChange = vi.fn()
      render(element({ value: initial, onChange }))
      requestChange()
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith(expectedRequest)
      // The parent has not accepted the request: the DOM must still show the prop.
      expect(readValue()).toEqual(initial)
    })

    it("case 4 — controlled: a parent-driven value change re-renders without notifying", () => {
      const onChange = vi.fn()
      const { rerender } = render(element({ value: initial, onChange }))
      rerender(element({ value: other, onChange }))
      expect(readValue()).toEqual(other)
      expect(onChange).not.toHaveBeenCalled()
    })

    it("case 5 — uncontrolled: a later default-prop change is ignored (seeds once)", () => {
      const { rerender } = render(element({ defaultValue: initial }))
      rerender(element({ defaultValue: other }))
      expect(readValue()).toEqual(initial)
    })

    for (const silent of silentInteractions) {
      it(`cases 6/7 — ${silent.name} emits nothing`, () => {
        const onChange = vi.fn()
        render(silent.element(onChange))
        silent.interact()
        expect(onChange).not.toHaveBeenCalled()
      })
    }

    it(`case 8 — warns in dev on an uncontrolled→controlled switch, naming ${componentName}.${propName}`, () => {
      const error = vi.spyOn(console, "error").mockImplementation(() => {})
      try {
        const { rerender } = render(element({ defaultValue: initial }))
        expect(error).not.toHaveBeenCalled()
        rerender(element({ value: other, defaultValue: initial }))
        const messages = error.mock.calls.map((call) => call.join(" ")).join("\n")
        expect(messages).toContain("uncontrolled to controlled")
        expect(messages).toContain(componentName)
        expect(messages).toContain(propName)
      } finally {
        error.mockRestore()
      }
    })

    it(`case 8 — warns in dev on a controlled→uncontrolled switch, naming ${componentName}.${propName}`, () => {
      const error = vi.spyOn(console, "error").mockImplementation(() => {})
      try {
        const { rerender } = render(element({ value: initial }))
        expect(error).not.toHaveBeenCalled()
        rerender(element({}))
        const messages = error.mock.calls.map((call) => call.join(" ")).join("\n")
        expect(messages).toContain("controlled to uncontrolled")
        expect(messages).toContain(componentName)
        expect(messages).toContain(propName)
      } finally {
        error.mockRestore()
      }
    })

    it("case 9 — StrictMode: seeds once and notifies exactly once per interaction", () => {
      const onChange = vi.fn()
      render(<StrictMode>{element({ defaultValue: initial, onChange })}</StrictMode>)
      expect(readValue()).toEqual(initial)
      requestChange()
      expect(readValue()).toEqual(expectedRequest)
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith(expectedRequest)
    })

    it("case 10 — SSR: renderToString carries the uncontrolled seed and the controlled value", () => {
      expect(renderToString(element({ defaultValue: initial }))).toContain(ssrMarker(initial))
      expect(renderToString(element({ value: other, defaultValue: initial }))).toContain(ssrMarker(other))
    })
  })
}
