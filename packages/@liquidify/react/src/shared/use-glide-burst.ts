"use client"

/**
 * useGlideBurst — the magnifier bloom/deflate coalescer shared by the gliding
 * glass controls (Tabs today; SegmentedControl and Picker are the tracked
 * follow-ups named in `scripts/checks/component_loc.py`).
 *
 * The liquid lens magnifies while its chip is in motion: `grab()` lifts the
 * bloom, `release()` settles it. Driving that pair per activation makes a held
 * arrow key or a run of rapid taps flicker once per step. This hook turns a
 * BURST of activations into ONE magnifier gesture — bloom on the first step of
 * a run, then a debounced release a beat after the LAST step, re-armed on every
 * step so the bloom spans the whole travel.
 *
 * The burst is also mirrored into render state so the host can stamp a
 * `data-state="dragging"` while the chip is mid-glide.
 */
import { useEffect, useRef, useState } from "react"

/**
 * The slice of the liquid-lens controller a burst drives. Structural on
 * purpose: the hook needs nothing but the magnifier pair, and `null` (the lens
 * before the engine resolves it) is a supported, no-op input.
 */
export interface GlideLens {
  /** Lift the magnifier — the chip is about to move. */
  grab: () => void
  /** Settle the magnifier — the chip has come to rest. */
  release: () => void
}

/** The burst controls handed back to the host control. */
export interface GlideBurst {
  /** `true` while a burst is open — mirror onto `data-state` for the CSS. */
  readonly gliding: boolean
  /** Open a burst if one is not already open (idempotent within a burst). */
  readonly bloom: () => void
  /** (Re-)arm the debounced release; call after every activation in the burst. */
  readonly scheduleDeflate: () => void
  /** Close the burst NOW — the gesture ended (pointer up / cancel). */
  readonly endBurst: () => void
}

/**
 * Coalesce a run of chip activations into a single magnifier bloom.
 *
 * @param lens - The lens controller, or `null` before the engine resolves it.
 * @param deflateMs - The beat after the last activation before releasing.
 *   Size it to bracket the chip's travel spring so the bloom grows as the chip
 *   departs and settles as it lands.
 *
 * @remarks
 * A pending release is cancelled on unmount, so the timer can never fire
 * `release()` against a torn-down lens.
 */
export const useGlideBurst = (lens: GlideLens | null, deflateMs: number): GlideBurst => {
  // A burst spans multiple events, so its bookkeeping lives in a ref: opening
  // or re-arming it must not re-render mid-gesture.
  const burst = useRef<{ open: boolean; timer: number }>({ open: false, timer: 0 })
  const [gliding, setGliding] = useState(false)

  useEffect(() => () => window.clearTimeout(burst.current.timer), [])

  const close = (): void => {
    window.clearTimeout(burst.current.timer)
    burst.current.open = false
    setGliding(false)
    lens?.release()
  }

  return {
    gliding,
    bloom: (): void => {
      if (burst.current.open) return
      burst.current.open = true
      setGliding(true)
      lens?.grab()
    },
    scheduleDeflate: (): void => {
      window.clearTimeout(burst.current.timer)
      burst.current.timer = window.setTimeout(close, deflateMs)
    },
    endBurst: close,
  }
}
