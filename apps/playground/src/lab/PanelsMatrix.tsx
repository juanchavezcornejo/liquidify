/**
 * Panels-only fidelity page — clean-surface edition (LQ-514).
 *
 * A bare glass surface: the selected Lab background with the six Apple panel
 * variants (Regular/Interactive/Clear ± Tint) stacked over it, rendered through
 * {@link GlassPanelStack}. The old iOS screenshot chrome (status-bar clock,
 * header dropdown) is gone — the page is now purely the engine over the *actual*
 * Storybook background, so it reads 1:1 against the real captures without any
 * decorative mock-OS UI. Side-by-side grading against `__screenshots__/` lives in
 * the Fidelity Board.
 *
 * Plain query params (which survive the Storybook iframe URL where `args` does
 * not) drive it (single iOS variant, ADR-0016 — no platform param):
 *   - `scheme`     — `light` | `dark`, applied as `color-scheme` on the surface;
 *   - `bg`         — which Lab background fills the screen behind the panels.
 */
import type { ReactElement } from "react"
import { LAB_BACKGROUND_KINDS, type LabBackgroundKind } from "./backgrounds"
import { GlassPanelStack, type PanelsParams } from "./GlassPanelStack"

/** Parse the panel page configuration from a `location.search` string. Pure. */
export function parsePanelsParams(search: string): PanelsParams {
  const p = new URLSearchParams(search)
  const scheme = p.get("scheme") === "dark" ? "dark" : "light"
  const rawBg = p.get("bg")
  const bg = (
    rawBg !== null && (LAB_BACKGROUND_KINDS as readonly string[]).includes(rawBg) ? rawBg : "diagonal"
  ) as LabBackgroundKind
  return { scheme, bg }
}

export interface PanelsMatrixProps {
  /** Override the URL-derived params (tests / Storybook controls). */
  readonly params?: PanelsParams
}

export function PanelsMatrix({ params }: PanelsMatrixProps = {}): ReactElement {
  const resolved = params ?? parsePanelsParams(typeof window !== "undefined" ? window.location.search : "")
  return <GlassPanelStack params={resolved} />
}
