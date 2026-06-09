/**
 * GlassPanelStack — the chrome-free six-panel glass surface (LQ-514).
 *
 * Renders the selected Lab background with the **six Apple panel variants**
 * stacked full-width — the three base materials (`regular`, `interactive`,
 * `clear`) each shown plain and `+ Tint`. This is the pure glass surface, with
 * NONE of the old iOS screenshot chrome (status-bar clock, header dropdown) the
 * Panels page used to mimic; comparison against the real captures now lives in
 * the Fidelity Board (side-by-side), so the rendered engine surface stays clean.
 *
 * Both the Panels page (`PanelsMatrix`) and the Fidelity Board render through
 * this component. It stamps `data-panels-matrix` + the scheme/l4/bg/platform data
 * attributes the Playwright captures key off.
 */
import { type EngineTokenPlatform, GlassPrimitive, L4Canvas, useGlassLight } from "@liquidify/glass"
import { type CSSProperties, type ReactElement, useEffect, useRef, useState } from "react"
import { LAB_BACKGROUND_COMPONENTS, type LabBackgroundKind } from "./backgrounds"
import { rasterizeBackground } from "./panelsSource"

/** URL of the real photographic backdrop, served from `public/` (PhotoBackground). */
const PHOTO_SRC = "/background.jpg"

/**
 * Decode `/background.jpg` once when the L4 photo backdrop is active, so the L4
 * shader can refract the *real* photo rather than the gradient stand-in. Returns
 * null until decoded; the caller withholds the L4 canvas while null so the
 * `data-l4-ready` stamp — and thus the Playwright capture — never lands on the
 * placeholder texture. No-op (stays null) when disabled or when `Image` decoding
 * is unavailable (jsdom / SSR).
 */
function usePhotoTexture(enabled: boolean): HTMLImageElement | null {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!enabled || typeof Image === "undefined") return
    let live = true
    const img = new Image()
    // jsdom / SSR-equivalent runtimes expose no HTMLImageElement.decode; treat
    // its absence the same as a pending decode — the canvas stays withheld.
    if (typeof img.decode !== "function") return
    img.src = PHOTO_SRC
    img
      .decode()
      .then(() => {
        if (live) setImage(img)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [enabled])
  return image
}

/** A base glass material plus whether the blue accent tint is flooded over it. */
export type GlassBase = "regular" | "interactive" | "clear"
interface PanelVariant {
  /** Stable key + `data-panel` value. */
  readonly key: string
  readonly base: GlassBase
  readonly tinted: boolean
  readonly label: string
}

/**
 * The six Apple panel variants, in the refs' top-to-bottom order: each of the
 * three base materials plain, then `+ Tint`.
 */
const PANELS: readonly PanelVariant[] = [
  { key: "regular", base: "regular", tinted: false, label: "Regular" },
  { key: "regular-tinted", base: "regular", tinted: true, label: "Regular + Tint" },
  { key: "interactive", base: "interactive", tinted: false, label: "Regular + Interactive" },
  { key: "interactive-tinted", base: "interactive", tinted: true, label: "Regular + Interactive + Tint" },
  { key: "clear", base: "clear", tinted: false, label: "Clear" },
  { key: "clear-tinted", base: "clear", tinted: true, label: "Clear + Tint" },
]

/** Resolved panel surface configuration (shared by Panels + Fidelity Board). */
export interface PanelsParams {
  /** Platform whose material/engine tokens resolve (stamped on `<html>`). */
  readonly platform: EngineTokenPlatform
  /** Colour scheme applied to the surface so `light-dark()` fills resolve. */
  readonly scheme: "light" | "dark"
  /** Whether to mount the L4 WebGL refraction behind each panel. */
  readonly l4: boolean
  /** Background pattern filling the surface (and refracted by L4). */
  readonly bg: LabBackgroundKind
  /** Scripted light pose `[x, y]` (-1..1), overriding the resting token light. */
  readonly light?: readonly [number, number]
  /** `live` binds the motion engine (pointer/tilt → spring → uLight); `static` uses the pose/resting light. */
  readonly motion: "live" | "static"
  /** Use device-orientation instead of pointer for the live light source. */
  readonly tilt: boolean
}

// iPhone-screen geometry (logical px). The capture frames the screen element, so
// these proportions are what the side-by-side comparison reads against the refs.
// Geometry measured from __screenshots__/light_none.png (1320×2868) scaled to the
// 390-frame (LQ-517): tint panels are 286px tall ⇒ ~84.5@390; side margin 18.6;
// inter-panel gap ~15; corners ~r30. The earlier 64/16/26 read noticeably
// shorter and tighter than Apple's panels in the side-by-side.
const FRAME_W = 390
const FRAME_H = 844
const SIDE_PAD = 18
const PANEL_W = FRAME_W - SIDE_PAD * 2
const PANEL_H = 84
// LQ-518: measured Apple panel corner radius ≈18-20@390 from __screenshots__/light_stripes
// (the corner curve completes ~18px in from the edge); 30 read visibly too round.
const PANEL_RADIUS = 20

const SCREEN: CSSProperties = {
  position: "relative",
  width: `${FRAME_W}px`,
  height: `${FRAME_H}px`,
  margin: "0 auto",
  overflow: "hidden",
  fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
}

const BG_LAYER: CSSProperties = {
  position: "absolute",
  inset: 0,
  zIndex: 0,
}

const CONTENT: CSSProperties = {
  position: "relative",
  zIndex: 1,
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  height: "100%",
  boxSizing: "border-box",
}

const STACK: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "15px",
  padding: `12px ${SIDE_PAD}px`,
}

// The L4 canvas sits behind the pane; its rounded clip matches the pane so the
// refracted backdrop reads as the glass interior. The pane stacks above and its
// backdrop-filter frost samples the canvas.
const L4_BEHIND: CSSProperties = {
  position: "absolute",
  inset: 0,
  zIndex: 0,
  borderRadius: `${PANEL_RADIUS}px`,
  overflow: "hidden",
  pointerEvents: "none",
}

const PANE_BASE: CSSProperties = {
  position: "relative",
  zIndex: 1,
  display: "grid",
  placeItems: "center",
  width: `${PANEL_W}px`,
  height: `${PANEL_H}px`,
  borderRadius: `${PANEL_RADIUS}px`,
  fontSize: "16px",
  fontWeight: 600,
}

interface PanelProps {
  readonly variant: PanelVariant
  readonly resolved: PanelsParams
  readonly l4Ready: boolean
  readonly photo: HTMLImageElement | null
}

/**
 * One panel: an optional L4 refraction canvas behind a {@link GlassPrimitive}.
 * A tinted variant floods the L3 fill with the systemBlue accent token. In
 * `motion=live` mode the pane drives its L4 `uLight` from the real motion engine
 * measured against its own rect; a scripted pose still wins.
 */
function Panel({ variant, resolved, l4Ready, photo }: PanelProps): ReactElement {
  const stackRef = useRef<HTMLDivElement>(null)
  const live = resolved.motion === "live" && resolved.light === undefined
  const { light, settled } = useGlassLight(stackRef, { enabled: live, useOrientation: resolved.tilt })
  const effectiveLight = resolved.light ?? (live ? light : undefined)
  const tintAccent = "var(--lq-color-glass-tint-accent, rgba(0,122,255,0.82))"
  // Force the active scheme on the pane: `.lq-glass` hardcodes
  // `color-scheme: light dark`, which would otherwise override the surface's
  // `color-scheme` and make every `light-dark()` fill/label resolve to LIGHT
  // even in dark mode (the dark frost reads as a white frost). The inline value
  // outranks the class rule (LQ-513).
  const paneStyle: CSSProperties = variant.tinted
    ? ({
        ...PANE_BASE,
        colorScheme: resolved.scheme,
        // Flood the dominant L3 fill with the vivid systemBlue accent token
        // (LQ-513). glass.css uses `--lq-glass-fill-0` as the primary fill
        // (`--lq-glass-tint` is only its fallback, never reached while the
        // material sets fill-0), so the tint MUST override fill-0. Fallback
        // literal lives in the playground app, outside ADR-0003 scope.
        "--lq-glass-fill-0": tintAccent,
        "--lq-glass-tint": tintAccent,
        color: "#ffffff",
      } as CSSProperties)
    : { ...PANE_BASE, colorScheme: resolved.scheme, color: "light-dark(rgba(0,0,0,0.88), rgba(255,255,255,0.92))" }
  return (
    <div
      data-panel={variant.key}
      data-tinted={variant.tinted ? "true" : undefined}
      style={{ position: "relative", width: `${PANEL_W}px`, height: `${PANEL_H}px` }}
    >
      <div
        ref={stackRef}
        style={{ position: "absolute", inset: 0 }}
        data-light-x={live ? light[0].toFixed(3) : undefined}
        data-light-y={live ? light[1].toFixed(3) : undefined}
        data-light-settled={live ? (settled ? "true" : "false") : undefined}
      >
        {l4Ready ? (
          <div style={L4_BEHIND}>
            <L4Canvas
              tier="cinematic"
              capabilities={{ webgl: true }}
              platform={resolved.platform}
              material={variant.base}
              light={effectiveLight}
              width={PANEL_W}
              height={PANEL_H}
              source={() => rasterizeBackground(resolved.bg, PANEL_W, PANEL_H, resolved.scheme, photo)}
            />
          </div>
        ) : null}
        <GlassPrimitive material={variant.base} perf="high" style={paneStyle}>
          <span aria-hidden="true">{variant.label}</span>
        </GlassPrimitive>
      </div>
    </div>
  )
}

export interface GlassPanelStackProps {
  /** Resolved surface configuration (platform/scheme/bg/l4/light/motion/tilt). */
  readonly params: PanelsParams
}

/**
 * The chrome-free six-panel glass surface. Stamps the platform on `<html>` so
 * the per-platform material/engine token CSS resolves, fills the screen with the
 * selected background, and stacks the six panels over it.
 */
export function GlassPanelStack({ params: resolved }: GlassPanelStackProps): ReactElement {
  // Stamp the platform on <html> so the per-platform material/engine token CSS
  // (`:root[data-platform="…"]`) resolves — authoritative for the deterministic
  // Playwright capture, overriding the toolbar default.
  useEffect(() => {
    if (typeof document === "undefined") return
    const root = document.documentElement
    const previous = root.getAttribute("data-platform")
    root.setAttribute("data-platform", resolved.platform)
    return () => {
      if (previous === null) root.removeAttribute("data-platform")
      else root.setAttribute("data-platform", previous)
    }
  }, [resolved.platform])

  // The L4 photo backdrop refracts the real decoded JPEG; hold the canvas until
  // it decodes so the capture never stamps `data-l4-ready` over the stand-in.
  const needPhoto = resolved.l4 && resolved.bg === "photo"
  const photo = usePhotoTexture(needPhoto)
  const l4Ready = resolved.l4 && (!needPhoto || photo !== null)

  const Background = LAB_BACKGROUND_COMPONENTS[resolved.bg]

  return (
    <div
      data-panels-matrix=""
      data-l4={resolved.l4 ? "on" : "off"}
      data-platform-param={resolved.platform}
      data-scheme={resolved.scheme}
      data-bg={resolved.bg}
      style={{ ...SCREEN, colorScheme: resolved.scheme }}
    >
      <div style={BG_LAYER}>
        <Background />
      </div>
      <div style={CONTENT}>
        <div style={STACK}>
          {PANELS.map((variant) => (
            <Panel key={variant.key} variant={variant} resolved={resolved} l4Ready={l4Ready} photo={photo} />
          ))}
        </div>
      </div>
    </div>
  )
}
