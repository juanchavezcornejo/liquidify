/** Runtime row bounds for multiline text surfaces. Omitted bounds stay unbounded. */
export interface RowBounds {
  readonly min?: number
  readonly max?: number
}

/** Normalize independently supplied line counts without introducing defaults. */
export const normalizeRowBounds = (
  minLines: number | undefined,
  maxLines: number | undefined,
  componentName: string,
): RowBounds => {
  const normalize = (value: number | undefined): number | undefined =>
    value === undefined || !Number.isFinite(value) ? undefined : Math.max(1, Math.floor(value))

  const min = normalize(minLines)
  let max = normalize(maxLines)
  if (min !== undefined && max !== undefined && min > max) {
    if (process.env.NODE_ENV !== "production") {
      const { warn } = console
      warn(`${componentName}: minLines (${min}) is greater than maxLines (${max}); using maxLines = minLines.`)
    }
    max = min
  }
  return { min, max }
}
