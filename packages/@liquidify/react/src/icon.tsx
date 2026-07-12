"use client"

/**
 * Icon — the minimal glyph primitive of the `\@liquidify/react` package.
 *
 * A **presentational** surface (ADR-0023): `IconProps extends PresentationalProps`,
 * so unlike an interactive control an `<Icon>` may pick its glass `material` /
 * `perf` — an icon is a glass-eligible surface, not a control. It is the
 * companion glyph the Slider `bounds` variant flanks its shortened track with
 * (`minIcon` / `maxIcon`), and is exported for general use.
 *
 * @remarks
 * v1 renders a **placeholder glyph** (a rounded square) keyed by `name` through
 * the {@link ICON_GLYPHS} registry. Shipping a real glyph is a one-line, drop-in
 * change: replace that name's placeholder value in the registry with the glyph's
 * SVG inner content — the Icon plumbing, `--lq-*` sizing/stroke tokens
 * (ADR-0003/0025), `currentColor` fill, `data-tint` recolour, and `aria-hidden`
 * decorative default all stay the same. An unregistered name renders the
 * placeholder, so a consumer is never blocked on the set being complete.
 *
 * Lives at the package `src/` root, NOT under `components/<name>/`, so the
 * five-file `component_files` convention does not apply — it is an exported
 * primitive, not a catalogued component. (The internal `Slot` asChild primitive
 * lives under `shared/`; Icon is public, so it stays at the entry-point root.)
 *
 * @example
 * ```tsx
 * <Slider aria-label="Volume" variant="bounds"
 *   minIcon={<Icon name="volume" />} maxIcon={<Icon name="volume-high" />} />
 * ```
 */
import type { ReactElement, ReactNode, Ref } from "react"
import type { LiquidTintValue } from "./liquid-component-props"
import "./styles.css"

/**
 * The placeholder glyph — a rounded square in the `0 0 24 24` viewBox, filled
 * with `currentColor` via `.lq-icon-glyph`. Stands in for any not-yet-drawn
 * icon. Replace a registry entry below to ship the real glyph.
 */
const PLACEHOLDER_GLYPH: ReactNode = <rect className="lq-icon-glyph" x="4" y="4" width="16" height="16" rx="4" />

/**
 * The named glyph registry — the single place real icons drop in.
 *
 * Each key is a supported {@link IconName}; each value is the `<svg>`'s inner
 * content. Glyphs are self-drawn on a `0 0 24 24` viewBox using only basic
 * shapes and paths; no Apple SF Symbol paths are used (the SF Symbols License
 * forbids redistribution). For unregistered names the component renders the
 * placeholder so consumers are never blocked on the set being complete.
 *
 * LICENSING — glyph paths MUST be self-drawn or sourced from a permissively
 * licensed set (MIT / Apache-2.0 / ISC — e.g. Lucide, Phosphor, Tabler). NEVER
 * paste Apple **SF Symbols** vector paths here: the SF Symbols License forbids
 * redistribution and scopes use to Apple platforms, so bundling a glyph into
 * this npm package would violate it. Names stay generic/web-conventional
 * (`volume`, not the SF Symbol `speaker.wave`) so the API implies no Apple
 * compatibility. This library stays icon-agnostic (see `docs/s20-out-of-scope.md`):
 * consumers bring their own icons via `ReactNode` slots; this registry is for
 * self-drawn demo glyphs only.
 *
 * `satisfies` (not a `Record<…>` annotation) so the literal keys survive into
 * {@link IconName}.
 */
const ICON_GLYPHS = {
  /**
   * volume — a speaker cone at low volume (no sound waves).
   * Self-drawn: cone body (trapezoid polygon) + rectangular driver body.
   */
  volume: (
    <>
      {/* Speaker body: rectangular driver + angled cone */}
      <path className="lq-icon-glyph" d="M3 9h3.5L11 4.5v15L6.5 15H3a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z" />
    </>
  ),
  /**
   * volume-high — a speaker with three outward sound-wave arcs at full volume.
   * Self-drawn: same cone as `volume` plus three concentric arcs to the right.
   */
  "volume-high": (
    <>
      {/* Speaker body */}
      <path className="lq-icon-glyph" d="M3 9h3.5L11 4.5v15L6.5 15H3a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z" />
      {/* Small arc */}
      <path className="lq-icon-wave" strokeWidth="1.5" strokeLinecap="round" d="M14 9a3 3 0 0 1 0 6" />
      {/* Medium arc */}
      <path className="lq-icon-wave" strokeWidth="1.5" strokeLinecap="round" d="M16 7a5.5 5.5 0 0 1 0 10" />
      {/* Large arc */}
      <path className="lq-icon-wave" strokeWidth="1.5" strokeLinecap="round" d="M18 5a8 8 0 0 1 0 14" />
    </>
  ),
  /**
   * list-bullet — a three-row bullet list.
   * Self-drawn: three bullet dots (circles) + three horizontal bars.
   * Matches the visual weight of the SF Symbol `list.bullet`.
   */
  "list-bullet": (
    <>
      {/* Top row: bullet + bar */}
      <circle className="lq-icon-glyph" cx="4.5" cy="6" r="1.5" />
      <rect className="lq-icon-glyph" x="8" y="5" width="12" height="2" rx="1" />
      {/* Middle row */}
      <circle className="lq-icon-glyph" cx="4.5" cy="12" r="1.5" />
      <rect className="lq-icon-glyph" x="8" y="11" width="12" height="2" rx="1" />
      {/* Bottom row */}
      <circle className="lq-icon-glyph" cx="4.5" cy="18" r="1.5" />
      <rect className="lq-icon-glyph" x="8" y="17" width="12" height="2" rx="1" />
    </>
  ),
  /**
   * square-grid-2x2 — a 2×2 grid of rounded squares.
   * Self-drawn: four evenly-spaced squares with a shared 2px gap.
   * Matches the visual weight of the SF Symbol `square.grid.2x2`.
   */
  "square-grid-2x2": (
    <>
      <rect className="lq-icon-glyph" x="3" y="3" width="8" height="8" rx="1.5" />
      <rect className="lq-icon-glyph" x="13" y="3" width="8" height="8" rx="1.5" />
      <rect className="lq-icon-glyph" x="3" y="13" width="8" height="8" rx="1.5" />
      <rect className="lq-icon-glyph" x="13" y="13" width="8" height="8" rx="1.5" />
    </>
  ),
  /**
   * rectangle-grid-1x2 — two stacked full-width rectangles.
   * Self-drawn: two horizontal bars representing a single-column, two-row layout.
   * Matches the visual weight of the SF Symbol `rectangle.grid.1x2`.
   */
  "rectangle-grid-1x2": (
    <>
      <rect className="lq-icon-glyph" x="3" y="4" width="18" height="7" rx="1.5" />
      <rect className="lq-icon-glyph" x="3" y="13" width="18" height="7" rx="1.5" />
    </>
  ),
  /**
   * ellipsis.circle — three horizontal dots inside a circle outline.
   * Self-drawn: a thin circle stroke with three filled dots (circles) centred
   * on the horizontal midline. Matches the visual weight of the SF Symbol
   * `ellipsis.circle` used on the "Edit" trigger in the iOS sim overview
   * (refs/sim/menu/light/sizes-button-menu--rest.png). LICENSING: self-drawn
   * from basic shapes; no Apple SF Symbol paths (see registry note above).
   */
  "ellipsis.circle": (
    <>
      {/* Outer circle ring */}
      <circle className="lq-icon-wave" cx="12" cy="12" r="9" strokeWidth="1.5" />
      {/* Three evenly-spaced ellipsis dots */}
      <circle className="lq-icon-glyph" cx="7" cy="12" r="1.2" />
      <circle className="lq-icon-glyph" cx="12" cy="12" r="1.2" />
      <circle className="lq-icon-glyph" cx="17" cy="12" r="1.2" />
    </>
  ),
  /**
   * bold — a capital "B" with two bowls, the rich-text bold control.
   * LICENSING: path from Lucide (ISC) — a permissively licensed set explicitly
   * allowed by the registry note above; not an Apple SF Symbol.
   */
  bold: (
    <path
      className="lq-icon-wave"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"
    />
  ),
  /**
   * italic — a slanted "I" (top serif, bottom serif, diagonal stem), the
   * rich-text italic control. LICENSING: Lucide (ISC); not an SF Symbol.
   */
  italic: (
    <>
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M19 4h-9" />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M14 20H5" />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="m15 4-6 16" />
    </>
  ),
  /**
   * underline — a "U" letterform over an underline bar, the rich-text underline
   * control. LICENSING: Lucide (ISC); not an SF Symbol.
   */
  underline: (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 4v6a6 6 0 0 0 12 0V4"
      />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M4 20h16" />
    </>
  ),
  /**
   * strikethrough — an "S" letterform crossed by a horizontal bar, the
   * rich-text strikethrough control. LICENSING: Lucide (ISC); not an SF Symbol.
   */
  strikethrough: (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 4H9a3 3 0 0 0-2.83 4"
      />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14 12a4 4 0 0 1 0 8H6"
      />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M4 12h16" />
    </>
  ),
  /**
   * chevron-up-down — a stacked up-chevron over a down-chevron, the disclosure
   * affordance on a Picker's `menu` trigger (the value rises/falls on open).
   * Self-drawn: two open polylines on the 24×24 viewBox via `.lq-icon-wave`.
   * Generic web name (NOT the SF Symbol `chevron.up.chevron.down`); no Apple
   * vector paths (see registry note above).
   */
  "chevron-up-down": (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 10.5 12 6.5 16 10.5"
      />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 13.5 12 17.5 16 13.5"
      />
    </>
  ),
  /**
   * chevron-left — a single left-pointing chevron, the "previous" affordance
   * (e.g. a DatePicker's previous-month nav arrow). Self-drawn open polyline
   * via `.lq-icon-wave`. Generic web name (NOT the SF Symbol `chevron.left`);
   * no Apple vector paths (see registry note above).
   */
  "chevron-left": (
    <path
      className="lq-icon-wave"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M14.5 7 9.5 12 14.5 17"
    />
  ),
  /**
   * chevron-right — a single right-pointing chevron, the "next" / "disclose"
   * affordance (a DatePicker's next-month nav arrow and its month/year
   * disclosure glyph). Self-drawn open polyline via `.lq-icon-wave`. Generic
   * web name (NOT the SF Symbol `chevron.right`); no Apple vector paths (see
   * registry note above).
   */
  "chevron-right": (
    <path
      className="lq-icon-wave"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9.5 7 14.5 12 9.5 17"
    />
  ),
  /**
   * checkmark — a tick, the selected-row marker in a Picker menu / listbox.
   * Self-drawn open polyline via `.lq-icon-wave`. Generic web name (NOT the SF
   * Symbol `checkmark`); no Apple vector paths (see registry note above).
   */
  checkmark: (
    <path
      className="lq-icon-wave"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M5 12.5 10 17.5 19 7"
    />
  ),
  /**
   * copy — two overlapping document rectangles, the "Copy" / "Duplicate" action.
   * Self-drawn: a front rounded rect + a back document outline. Generic web name
   * (NOT the SF Symbol `doc.on.doc`); no Apple vector paths.
   */
  copy: (
    <>
      <rect className="lq-icon-wave" strokeWidth="2" x="9" y="9" width="11" height="11" rx="2" />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"
      />
    </>
  ),
  /**
   * share — a tray with an up-arrow rising out of it, the "Share" action.
   * Self-drawn: an up arrow over an open-topped box. Generic web name (NOT the
   * SF Symbol `square.and.arrow.up`); no Apple vector paths.
   */
  share: (
    <>
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M12 15V4" />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M8 8l4-4 4 4" />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 11H5a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-2"
      />
    </>
  ),
  /**
   * trash — a waste bin with lid, handle, and two staves, the "Delete" action.
   * Self-drawn from basic strokes. Generic web name (NOT the SF Symbol `trash`);
   * no Apple vector paths.
   */
  trash: (
    <>
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M4 7h16" />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
      />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"
      />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" d="M10 11v6M14 11v6" />
    </>
  ),
  /**
   * folder — a classic tabbed folder outline, the "Move to…" action.
   * Self-drawn from a single stroked path. Generic web name (NOT the SF Symbol
   * `folder`); no Apple vector paths.
   */
  folder: (
    <path
      className="lq-icon-wave"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M3 7a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"
    />
  ),
  /**
   * doc.text — a document page with a folded top-right corner, the "file" /
   * "Terms" glyph (the GroupBox "Label with icon" section). Dotted key mirrors
   * the `ellipsis.circle`/`dot.radiowaves.right` precedent. LICENSING: path from
   * Lucide (ISC), a permissive set allowed by the registry note above; not an
   * Apple SF Symbol vector. Stroked (`.lq-icon-wave`, `fill: none`).
   */
  "doc.text": (
    <>
      {/* Page body */}
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"
      />
      {/* Folded corner */}
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14 2v4a2 2 0 0 0 2 2h4"
      />
    </>
  ),
  /**
   * gear — a cog with eight rounded lobes and a centre bore, the "Settings"
   * glyph (the Label gallery's `titleAndIcon` pairing). LICENSING: path from
   * Lucide (ISC), a permissive set allowed by the registry note above; not an
   * Apple SF Symbol. Generic web name (`gear`, NOT the SF Symbol `gearshape`).
   * Stroked (`.lq-icon-wave`, `fill: none`) like the other Lucide glyphs here.
   */
  gear: (
    <>
      {/* Cog body: eight rounded lobes around a circular hub */}
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
      />
      {/* Centre bore */}
      <circle className="lq-icon-wave" strokeWidth="2" cx="12" cy="12" r="3" />
    </>
  ),
  /**
   * image — a framed picture: rounded rect frame, a sun disc, and a mountain
   * ridge, the generic "photo" glyph. LICENSING: path from Lucide (ISC), a
   * permissive set allowed by the registry note above; not an SF Symbol.
   */
  image: (
    <>
      <rect className="lq-icon-wave" strokeWidth="2" x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle className="lq-icon-glyph" cx="9" cy="9" r="2" />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"
      />
    </>
  ),
  /**
   * dot.radiowaves.right — a source dot with three arcs radiating rightward,
   * the "signal emitting" glyph flanking the LabeledContent "Bluetooth" row.
   * Self-drawn: a filled source dot + three concentric right-opening arcs (same
   * `.lq-icon-wave` treatment as `volume-high`). Dotted key mirrors the existing
   * `ellipsis.circle` precedent; no Apple SF Symbol vector paths (see registry
   * note above) — the arcs are basic elliptical arcs, not Apple's glyph.
   */
  "dot.radiowaves.right": (
    <>
      {/* Source dot */}
      <circle className="lq-icon-glyph" cx="6" cy="12" r="2" />
      {/* Small arc */}
      <path className="lq-icon-wave" strokeWidth="1.5" strokeLinecap="round" d="M10 9a4 4 0 0 1 0 6" />
      {/* Medium arc */}
      <path className="lq-icon-wave" strokeWidth="1.5" strokeLinecap="round" d="M13 7a6.5 6.5 0 0 1 0 10" />
      {/* Large arc */}
      <path className="lq-icon-wave" strokeWidth="1.5" strokeLinecap="round" d="M16 5a8.5 8.5 0 0 1 0 14" />
    </>
  ),
  /**
   * bookmark — a ribbon bookmark with a notched foot, the "saved item" glyph
   * (EmptyState "No Bookmarks"). LICENSING: path from Lucide (ISC), a permissive
   * set allowed by the registry note above; not an Apple SF Symbol.
   */
  bookmark: (
    <path
      className="lq-icon-wave"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"
    />
  ),
  /**
   * search — a magnifying glass: a ring plus a diagonal handle, the "no results"
   * glyph (EmptyState search). LICENSING: path from Lucide (ISC); not an SF Symbol.
   */
  search: (
    <>
      <circle className="lq-icon-wave" strokeWidth="2" cx="10.5" cy="10.5" r="6.5" />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="m20 20-4.8-4.8" />
    </>
  ),
  /**
   * wifi.slash — three signal arcs and a source dot crossed by a diagonal slash,
   * the "no network connection" glyph (EmptyState offline). Self-drawn: same arc
   * family as `dot.radiowaves.right`, upward-opening, plus a slash stroke. Dotted
   * key mirrors the `ellipsis.circle` precedent; no Apple SF Symbol vector paths.
   */
  "wifi.slash": (
    <>
      {/* Large arc */}
      <path className="lq-icon-wave" strokeWidth="1.5" strokeLinecap="round" d="M2 8.5a15 15 0 0 1 20 0" />
      {/* Medium arc */}
      <path className="lq-icon-wave" strokeWidth="1.5" strokeLinecap="round" d="M5 12a10 10 0 0 1 14 0" />
      {/* Small arc */}
      <path className="lq-icon-wave" strokeWidth="1.5" strokeLinecap="round" d="M8.5 15.5a5 5 0 0 1 7 0" />
      {/* Source dot */}
      <circle className="lq-icon-glyph" cx="12" cy="19" r="1.2" />
      {/* Slash */}
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" d="M3 3 21 21" />
    </>
  ),
} satisfies Record<string, ReactNode>

/**
 * A registered glyph name. The `name` prop also accepts any other string — an
 * unregistered name renders the placeholder — but the known names autocomplete.
 */
export type IconName = keyof typeof ICON_GLYPHS

/**
 * Every registered glyph name, in registry declaration order — the runtime
 * companion to the {@link IconName} type. Drives dynamic galleries (the
 * Storybook page maps over this) so a newly-registered glyph shows up without a
 * hand-edit. Not re-exported from the package barrel: it is a demo/introspection
 * aid, not part of the consumer API surface.
 */
export const ICON_NAMES = Object.keys(ICON_GLYPHS) as IconName[]

/**
 * Props for the {@link Icon} primitive.
 *
 * Icon is a glyph, not a glass surface, so it exposes ONLY `className`, `ref`,
 * and `tint` (plus `name` and the ARIA axes). It deliberately does NOT extend
 * {@link PresentationalProps} — `material` / `perf` / `asChild` have no meaning
 * on a tokens-only `currentColor` glyph and were silent no-ops before (A12).
 */
export interface IconProps {
  /**
   * The glyph to render. A registered {@link IconName} (`"volume"` /
   * `"volume-high"`) draws that glyph; any other string falls back to the
   * placeholder, so a consumer is never blocked on the set being complete.
   */
  readonly name: IconName | (string & {})

  /** Extra class names merged onto the `.lq-icon` `<svg>`. */
  readonly className?: string

  /** Forwarded ref to the rendered `<svg>` element. */
  readonly ref?: Ref<SVGSVGElement>

  /**
   * System-accent of the glyph — the SwiftUI `.tint(_:)` analogue, drawn from
   * the restricted {@link LiquidColor} palette and resolved via `data-tint`.
   */
  readonly tint?: LiquidTintValue

  /**
   * Accessible name for a meaningful (non-decorative) icon. When set, the icon
   * is exposed to assistive tech as an `img` carrying this label instead of the
   * default decorative `aria-hidden` — e.g. an icon-only control segment whose
   * announced name is the glyph's meaning.
   */
  readonly "aria-label"?: string

  /** Accessible name by reference, for a meaningful icon. */
  readonly "aria-labelledby"?: string

  /** ARIA role override. Defaults to `"img"` when labelled, otherwise unset. */
  readonly role?: string

  /**
   * Decorative/announced override. Defaults to `true` (decorative, hidden from
   * the a11y tree) unless an `aria-label`/`aria-labelledby` is supplied, in
   * which case the icon is announced.
   */
  readonly "aria-hidden"?: boolean | "true" | "false"
}

/**
 * Icon — the named glyph primitive of `\@liquidify/react`.
 *
 * Renders an `<svg>` whose inner content is looked up from {@link ICON_GLYPHS}
 * by `name`, falling back to the placeholder for an unregistered name.
 * Decorative by default (`aria-hidden="true"`); a consumer that needs a
 * standalone, announced icon supplies its own `aria-label` + `role` via the
 * forwarded surface props.
 *
 * @param props - See {@link IconProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Tokens-only (ADR-0003): geometry comes from `--lq-*` via the `.lq-icon` CSS,
 *   the fill is `currentColor`.
 * - The glyph set is a registry ({@link ICON_GLYPHS}); real icons are a drop-in.
 *
 * @example
 * ```tsx
 * <Icon name="volume" tint="blue" />
 * ```
 */
export const Icon = ({
  name,
  tint,
  className,
  ref: forwardedRef,
  role,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-hidden": ariaHidden,
}: IconProps): ReactElement => {
  const glyph = (ICON_GLYPHS as Record<string, ReactNode>)[name] ?? PLACEHOLDER_GLYPH
  // A labelled icon is meaningful: expose it as an `img` and let AT announce it.
  // An unlabelled icon is decorative: hide it from the a11y tree (the default).
  const labelled = ariaLabel !== undefined || ariaLabelledby !== undefined
  return (
    <svg
      ref={forwardedRef}
      role={role ?? (labelled ? "img" : undefined)}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-hidden={ariaHidden ?? (labelled ? undefined : true)}
      data-icon={name}
      data-tint={tint}
      viewBox="0 0 24 24"
      className={["lq-icon", className].filter(Boolean).join(" ")}
    >
      {glyph}
    </svg>
  )
}
