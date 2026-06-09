/**
 * Deterministic backdrop-source rasterizer for the L4 WebGL refraction
 * (panels-fidelity push).
 *
 * The L4 shader refracts a texture, not the live DOM. Rather than snapshot the
 * DOM (html2canvas — a runtime dep, font-raster drift, cross-origin taint), the
 * panels page *owns* its backgrounds, so it redraws the active pattern into an
 * offscreen 2D canvas and hands that to the shader as `uSource`. A canvas drawn
 * from pure 2D ops is byte-identical across Chromium / WebKit, so the L4 capture
 * stays screenshot-deterministic and renders identically in both browsers — the
 * cross-browser refraction contract.
 *
 * These patterns mirror the matching `backgrounds/*` components (same tile sizes,
 * stripe widths, scheme-aware colours) so the L4-refracted interior reads as the
 * SAME backdrop as the frost around it (LQ-517 — they had drifted: the rasterizer
 * still drew vivid CMYK stripes / black diagonals while the DOM backgrounds had
 * been retuned to muted spectral bars / grey diagonals, so L4-on refracted a
 * different image than was behind the pane). `photo` uses the real decoded JPEG.
 */
import type { LabBackgroundKind } from "./backgrounds"

type Scheme = "light" | "dark"

/** Pick the scheme-appropriate colour (mirrors the backgrounds' `light-dark()`). */
function pick(light: string, dark: string, scheme: Scheme): string {
  return scheme === "dark" ? dark : light
}

/** Cover-fit placement of a `iw×ih` source inside a `cw×ch` canvas. */
export interface CoverRect {
  readonly dx: number
  readonly dy: number
  readonly dw: number
  readonly dh: number
}

/**
 * Compute the cover-fit destination rect for drawing an image into a canvas —
 * the `background-size: cover` algorithm: scale by the larger axis ratio so the
 * canvas is fully covered, then centre the overflow. Used by the `photo` L4
 * source so the refracted texture is framed identically to the DOM
 * PhotoBackground (`background-size: cover`) behind the pane. Pure.
 */
export function coverRect(iw: number, ih: number, cw: number, ch: number): CoverRect {
  const scale = Math.max(cw / iw, ch / ih)
  const dw = iw * scale
  const dh = ih * scale
  return { dx: (cw - dw) / 2, dy: (ch - dh) / 2, dw, dh }
}

// The DOM backgrounds use a 390-wide phone frame; the panes the L4 canvas backs
// are ~354 wide, so the procedural tiles are drawn at the same logical sizes the
// background components use (no extra scaling) — close enough that the refracted
// interior reads as the same pattern as the surrounding frost.

function drawNone(ctx: CanvasRenderingContext2D, w: number, h: number, scheme: Scheme): void {
  // NoneBackground: the plain system backdrop — a flat scheme fill.
  ctx.fillStyle = pick("#ffffff", "#000000", scheme)
  ctx.fillRect(0, 0, w, h)
}

function drawDiagonal(ctx: CanvasRenderingContext2D, w: number, h: number, scheme: Scheme): void {
  // DiagonalStripesBackground: 35px grey bars on a near-white/near-black gap,
  // at 45°. Mirrors the retuned grey-on-scheme look (was black on #f5f5f5).
  ctx.fillStyle = pick("#f7f7f7", "#060606", scheme)
  ctx.fillRect(0, 0, w, h)
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.rotate(-Math.PI / 4)
  ctx.fillStyle = pick("#cecece", "#2a2a2a", scheme)
  const diag = Math.hypot(w, h)
  for (let x = -diag; x < diag; x += 70) ctx.fillRect(x, -diag, 35, diag * 2)
  ctx.restore()
}

function drawChecker(ctx: CanvasRenderingContext2D, w: number, h: number, scheme: Scheme): void {
  // CheckerBackground: 35px squares, scheme grey on near-white/near-black.
  const tile = 35
  ctx.fillStyle = pick("#f9f9f9", "#060606", scheme)
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = pick("#cecece", "#292929", scheme)
  for (let y = 0; y < h; y += tile) {
    for (let x = 0; x < w; x += tile) {
      if (((x / tile) | 0) % 2 === ((y / tile) | 0) % 2) ctx.fillRect(x, y, tile, tile)
    }
  }
}

function drawStripes(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // ColorStripesBackground: 6 muted spectral bands × 65px (scheme-agnostic).
  const colors = ["#bf2626", "#bf7026", "#bcbf26", "#2691bf", "#2926bf", "#8e26bf"]
  const stripe = 65
  for (let x = 0, i = 0; x < w; x += stripe, i++) {
    ctx.fillStyle = colors[i % colors.length] ?? "#000000"
    ctx.fillRect(x, 0, stripe, h)
  }
}

function drawGradient(ctx: CanvasRenderingContext2D, w: number, h: number, scheme: Scheme): void {
  // GradientBackground: a 3-stop diagonal, scheme-aware endpoints.
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, pick("#d9ccf1", "#3e3056", scheme))
  g.addColorStop(0.5, pick("#6f93e0", "#1c428c", scheme))
  g.addColorStop(1, pick("#3aa6b0", "#2b91a1", scheme))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

function drawText(ctx: CanvasRenderingContext2D, w: number, h: number, scheme: Scheme): void {
  // TextBackground is glyph flow — not deterministically reproducible in a 2D
  // raster across engines. Stand in with its flat wall colour so the refracted
  // interior at least matches the page's text-wall tone (not a vivid gradient).
  ctx.fillStyle = pick("#f5f5f7", "#0a0a0a", scheme)
  ctx.fillRect(0, 0, w, h)
}

/* v8 ignore start -- canvas raster glue; framing math (coverRect) is unit-tested,
   pixel output is covered by the panels-matrix Playwright e2e (ADR-0010). */
function drawPhoto(ctx: CanvasRenderingContext2D, w: number, h: number, image: CanvasImageSource): void {
  const iw = (image as HTMLImageElement).naturalWidth || w
  const ih = (image as HTMLImageElement).naturalHeight || h
  const { dx, dy, dw, dh } = coverRect(iw, ih, w, h)
  ctx.drawImage(image, dx, dy, dw, dh)
}
/* v8 ignore stop */

type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number, scheme: Scheme) => void

const DRAW: Record<LabBackgroundKind, DrawFn> = {
  none: drawNone,
  diagonal: drawDiagonal,
  checker: drawChecker,
  stripes: (ctx, w, h) => drawStripes(ctx, w, h),
  gradient: drawGradient,
  // `photo` uses the real decoded JPEG when supplied (see rasterizeBackground's
  // `image` arg) and falls back to the gradient only before the image decodes.
  photo: drawGradient,
  text: drawText,
}

/**
 * Rasterize the named background into a fresh offscreen canvas, or return null
 * when no 2D context is available (SSR / headless without canvas) so the caller
 * falls back to the L1–L3 CSS stack.
 *
 * `scheme` selects the same light/dark colours the DOM background resolves via
 * `light-dark()`, so the L4-refracted interior matches the frost around it in
 * both schemes (LQ-517).
 *
 * For `kind === "photo"`, pass the decoded `/background.jpg` as `image` so the L4
 * shader refracts the *real* photographic backdrop (cover-fit to match the DOM
 * PhotoBackground) instead of the gradient stand-in.
 */
export function rasterizeBackground(
  kind: LabBackgroundKind,
  w: number,
  h: number,
  scheme: Scheme = "light",
  image?: CanvasImageSource | null,
): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  if (ctx === null) return null
  if (kind === "photo" && image != null) {
    drawPhoto(ctx, w, h, image)
  } else {
    DRAW[kind](ctx, w, h, scheme)
  }
  return canvas
}
