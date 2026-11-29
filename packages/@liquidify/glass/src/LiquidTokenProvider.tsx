"use client"

import type { CSSProperties, ReactElement, ReactNode } from "react"
import { createContext, useContext, useMemo } from "react"

/** A map of `--lq-*` design-token custom properties to override for a subtree. */
export type LiquidTokenOverrides = Partial<Record<`--lq-${string}`, string>>

/** Value carried by the token-override context — the merged map in effect. */
export interface LiquidTokenContextValue {
  /** The full set of `--lq-*` overrides in effect for this subtree (merged). */
  readonly tokens: LiquidTokenOverrides
}

const LiquidTokenContext = createContext<LiquidTokenContextValue | null>(null)

/**
 * Read the nearest {@link LiquidTokenProvider} context, or `null` outside any
 * provider.
 */
export function useLiquidTokenContext(): LiquidTokenContextValue | null {
  return useContext(LiquidTokenContext)
}

/** Props for {@link LiquidTokenProvider}. */
export interface LiquidTokenProviderProps {
  /** Subtree the overrides apply to. */
  readonly children?: ReactNode
  /**
   * The `--lq-*` tokens to override for this subtree (accent, system colours,
   * glass/material, radii, motion, …). A key that does not start with `--lq-`
   * is dropped — a dev no-op, never a silent leak.
   */
  readonly tokens?: LiquidTokenOverrides
}

const isLqToken = (key: string): key is `--lq-${string}` => key.startsWith("--lq-")

/**
 * Cascade-scoped design-token override provider (A21). Writes the accepted
 * `--lq-*` overrides as CSS custom properties onto its OWN `display: contents`
 * root element, so every descendant inherits them through the CSS cascade — a
 * single seam, no per-component `style`/prop drilling (the explicitly-rejected
 * architecture smell). Components already read these custom properties, so an
 * override lands as a value the existing rules consume and wins with no
 * specificity fight.
 *
 * Nestable: an inner provider MERGES with the nearest ancestor — inner keys win,
 * parent keys are inherited. Only this provider's own keys are written to its
 * root; the cascade inherits the parent's keys for free, and the context carries
 * the merged map so JS consumers see the same resolution.
 *
 * Lives beside {@link Theme} and {@link Material} because token resolution is a
 * generic engine concern. The inline style writes ONLY the custom-property
 * VALUES the consumer supplied (not `var(--lq-*)` references), so the ADR-0003
 * token policy — which governs the library's own authored CSS — is untouched:
 * this is the consumer's override seam, the one place raw values legitimately
 * enter.
 */
export function LiquidTokenProvider({ children, tokens }: LiquidTokenProviderProps): ReactElement {
  const parent = useLiquidTokenContext()

  // Only this provider's own (valid) keys are written to its root; the cascade
  // inherits the parent's keys for free.
  const ownStyle = useMemo<CSSProperties>(() => {
    const style: Record<string, string> = {}
    if (tokens) {
      for (const [key, val] of Object.entries(tokens)) {
        if (typeof val === "string" && isLqToken(key)) style[key] = val
      }
    }
    return style as CSSProperties
  }, [tokens])

  // Keep caller-owned normal colors available to nested contrast-off surfaces.
  // These private aliases do not enter the public merged override context.
  const contrastBaselines = useMemo<CSSProperties>(() => {
    const values: Record<string, string> = {}
    for (const [key, value] of Object.entries(ownStyle)) {
      if (key.startsWith("--lq-color-")) {
        values[`--lq-contrast-base-${key.slice("--lq-color-".length)}`] = value as string
      }
    }
    return values as CSSProperties
  }, [ownStyle])

  // The context carries the MERGED map (parent ∪ own, own wins) so JS consumers
  // see the same resolution the CSS cascade produces.
  const contextValue = useMemo<LiquidTokenContextValue>(
    () => ({ tokens: { ...parent?.tokens, ...(ownStyle as LiquidTokenOverrides) } }),
    [parent, ownStyle],
  )

  return (
    <LiquidTokenContext.Provider value={contextValue}>
      <div data-lq-tokens="" style={{ display: "contents", ...ownStyle, ...contrastBaselines }}>
        {children}
      </div>
    </LiquidTokenContext.Provider>
  )
}
