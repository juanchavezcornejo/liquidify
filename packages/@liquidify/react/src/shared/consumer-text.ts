/** Validate required consumer text without translating, trimming, or rewriting it. */
export function requireText(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`${field}: supply a nonblank consumer-owned string.`)
  }
  return value
}

/** Validate callbacks eagerly and their output on every invocation. */
export function requireTextCallback<Args extends readonly unknown[]>(
  callback: ((...args: Args) => string) | undefined,
  field: string,
): (...args: Args) => string {
  if (typeof callback !== "function") throw new TypeError(`${field}: supply a consumer-owned text callback.`)
  return (...args) => requireText(callback(...args), field)
}

/** SSR-safe validation: referenced nodes are resolved by the browser, never guessed here. */
export function requireAccessibleName(label: unknown, labelledby: unknown, component: string): void {
  if (label !== undefined) requireText(label, `${component}.aria-label`)
  if (labelledby !== undefined) requireText(labelledby, `${component}.aria-labelledby`)
  if (label === undefined && labelledby === undefined) {
    throw new TypeError(`${component}: supply aria-label or aria-labelledby.`)
  }
}
