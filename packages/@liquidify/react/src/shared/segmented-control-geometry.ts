/** A finite segment size for both measured browser tracks and unmeasured initial tracks. */
export function segmentedWidth(track: HTMLElement | null, count: number): number {
  const rect = track?.getBoundingClientRect()
  if (!rect || rect.width === 0 || count === 0) return 1
  return rect.width / count
}

/** Clamp physical indicator motion to its rail. */
export function segmentedIndicatorX(
  track: HTMLElement | null,
  clientX: number,
  segmentWidth: () => number,
  count: number,
  fallback: number,
): number {
  const rect = track?.getBoundingClientRect()
  const width = segmentWidth()
  if (!rect) return fallback
  return Math.max(0, Math.min((count - 1) * width, clientX - rect.left - width / 2))
}

/** Convert a physical pointer position through the current logical-direction mapping. */
export function segmentedIndexAtX(
  track: HTMLElement | null,
  clientX: number,
  count: number,
  fallback: number,
  physicalIndex: (index: number) => number,
): number {
  const rect = track?.getBoundingClientRect()
  if (!rect || rect.width === 0) return fallback
  const index = Math.floor((clientX - rect.left) / (rect.width / count))
  return physicalIndex(Math.max(0, Math.min(count - 1, index)))
}
