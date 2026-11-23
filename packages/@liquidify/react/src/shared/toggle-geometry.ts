/** Convert a unit fraction to the thumb center, preserving equal track-end padding. */
export function toggleThumbCenter(
  trackElement: HTMLElement | null,
  thumbElement: HTMLElement | null,
  fraction: number,
): number {
  const track = trackElement?.getBoundingClientRect()
  const thumb = thumbElement?.getBoundingClientRect()
  if (track === undefined || thumb === undefined || track.width === 0) return fraction
  const hPad = (track.height - thumb.height) / 2
  const off = thumb.width / 2 + hPad
  const on = track.width - off
  return off + fraction * (on - off)
}

/** Normalize pointer position in the measured track; unmeasurable tracks retain the prior fraction. */
export function toggleThumbFraction(trackElement: HTMLElement | null, clientX: number, fallback: number): number {
  const rect = trackElement?.getBoundingClientRect()
  if (rect === undefined || rect.width === 0) return fallback
  return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
}
