/**
 * use-glide-burst.test.tsx — the magnifier bloom/deflate coalescer shared by
 * the gliding glass controls.
 *
 * The contract under test is the reason the hook exists: a RUN of activations
 * (a held arrow key, rapid taps, a drag) is ONE magnifier gesture — `grab()`
 * fires once at the start, `release()` once a beat after the LAST step — and a
 * pending release can never fire against a torn-down lens.
 */
import { act, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { type GlideLens, useGlideBurst } from "./use-glide-burst"

const DEFLATE_MS = 300

/** A lens whose `grab` / `release` are spies — the pair a burst drives. */
const lensSpy = () => ({ grab: vi.fn<() => void>(), release: vi.fn<() => void>() })

/** A host that exposes every burst control as a button, plus `gliding`. */
const Host = ({ lens }: { lens: GlideLens | null }) => {
  const { gliding, bloom, scheduleDeflate, endBurst } = useGlideBurst(lens, DEFLATE_MS)
  return (
    <div data-gliding={gliding}>
      <button type="button" onClick={bloom}>
        bloom
      </button>
      <button type="button" onClick={scheduleDeflate}>
        deflate
      </button>
      <button type="button" onClick={endBurst}>
        end
      </button>
    </div>
  )
}

const press = (name: string): void => {
  act(() => {
    screen.getByRole("button", { name }).click()
  })
}

const gliding = (): string | null =>
  screen.getByRole("button", { name: "bloom" }).parentElement?.dataset.gliding ?? null

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe("useGlideBurst", () => {
  it("grabs the lens once per burst, however many activations it spans", () => {
    const lens = lensSpy()
    render(<Host lens={lens} />)

    press("bloom")
    press("bloom")
    press("bloom")

    expect(lens.grab).toHaveBeenCalledTimes(1)
    expect(gliding()).toBe("true")
  })

  it("releases only after the deflate beat, not on the activation itself", () => {
    const lens = lensSpy()
    render(<Host lens={lens} />)

    press("bloom")
    press("deflate")
    expect(lens.release).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(DEFLATE_MS))
    expect(lens.release).toHaveBeenCalledTimes(1)
    expect(gliding()).toBe("false")
  })

  it("re-arms the deflate on every step, so a held run stays ONE bloom", () => {
    const lens = lensSpy()
    render(<Host lens={lens} />)

    press("bloom")
    press("deflate")
    act(() => vi.advanceTimersByTime(DEFLATE_MS - 50))
    press("deflate") // a further step just before the release would have fired
    act(() => vi.advanceTimersByTime(DEFLATE_MS - 50))

    // The first timer was cancelled: still mid-burst, still one grab.
    expect(lens.release).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(50))
    expect(lens.release).toHaveBeenCalledTimes(1)
    expect(lens.grab).toHaveBeenCalledTimes(1)
  })

  it("endBurst releases immediately and cancels the pending deflate", () => {
    const lens = lensSpy()
    render(<Host lens={lens} />)

    press("bloom")
    press("deflate")
    press("end")

    expect(lens.release).toHaveBeenCalledTimes(1)
    expect(gliding()).toBe("false")

    // The cancelled timer must not fire a second release.
    act(() => vi.advanceTimersByTime(DEFLATE_MS * 2))
    expect(lens.release).toHaveBeenCalledTimes(1)
  })

  it("reopens a burst after it closed — a later gesture grabs again", () => {
    const lens = lensSpy()
    render(<Host lens={lens} />)

    press("bloom")
    press("end")
    press("bloom")

    expect(lens.grab).toHaveBeenCalledTimes(2)
  })

  it("never fires a pending release against a torn-down lens", () => {
    const lens = lensSpy()
    const view = render(<Host lens={lens} />)

    press("bloom")
    press("deflate")
    view.unmount()
    act(() => vi.advanceTimersByTime(DEFLATE_MS * 2))

    expect(lens.release).not.toHaveBeenCalled()
  })

  it("is a no-op against a null lens — the engine has not resolved it yet", () => {
    render(<Host lens={null} />)

    press("bloom")
    expect(gliding()).toBe("true")
    press("deflate")
    act(() => vi.advanceTimersByTime(DEFLATE_MS))
    expect(gliding()).toBe("false")
  })
})
