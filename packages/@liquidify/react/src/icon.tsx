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
 * `name` is a **strict, registered** {@link IconName} — audit §7 (Phase 3)
 * dropped the `(string & {})` widening that let ANY string compile and
 * silently rendered a placeholder for an unregistered one, killing
 * autocomplete and type-safety. Registered names render their
 * {@link ICON_GLYPHS} entry; shipping a real glyph is a one-line, drop-in
 * change (replace the registry value) — the Icon plumbing, `--lq-*`
 * sizing/stroke tokens (ADR-0003/0025), `currentColor` fill, `data-tint`
 * recolour, and `aria-hidden` decorative default all stay the same.
 *
 * For a glyph that isn't in the registry, use the explicit `glyph?: ReactNode`
 * custom/fallback path — bring-your-own SVG inner content (this library stays
 * icon-agnostic, see `docs/s20-out-of-scope.md`). `glyph` and a registered
 * `name` are mutually exclusive (`glyph?: never` on the registered-name arm);
 * on the custom arm `name?: string` is optional and only feeds `data-icon`
 * (defaulting to `"custom"` when omitted).
 *
 * children role: **none**. Icon takes no `children` — custom glyphs arrive via
 * the named `glyph` prop, never `children` (charter §8). Icon deliberately does
 * supports the canonical size scale through token-backed `size`; omitted size
 * tracks the surrounding control.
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
 * <Icon glyph={<path d="…" />} name="brand-logo" />
 * ```
 */
import type { ReactElement, ReactNode, Ref } from "react"
import type { LiquidTintValue } from "./liquid-component-props"
import type { Size } from "./sizing"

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
  /** route — a start point following a bent path toward a directional arrow. */
  route: (
    <>
      <path
        className="lq-icon-wave"
        d="M4 18h3.5a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3H20"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className="lq-icon-glyph" cx="4" cy="18" r="1.8" />
      <path className="lq-icon-wave" d="m17 3 3 3-3 3" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  /** module-map — four connected modules representing a package or system map. */
  "module-map": (
    <>
      <path
        className="lq-icon-wave"
        d="M9 6.5h6M6.5 9v6M17.5 9v6M9 17.5h6"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect className="lq-icon-wave" x="3" y="3" width="7" height="7" rx="1.5" strokeWidth="1.8" />
      <rect className="lq-icon-wave" x="14" y="3" width="7" height="7" rx="1.5" strokeWidth="1.8" />
      <rect className="lq-icon-wave" x="3" y="14" width="7" height="7" rx="1.5" strokeWidth="1.8" />
      <rect className="lq-icon-wave" x="14" y="14" width="7" height="7" rx="1.5" strokeWidth="1.8" />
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
  /** ellipsis — three self-drawn horizontal dots for additional actions. */
  ellipsis: (
    <>
      <circle className="lq-icon-glyph" cx="5" cy="12" r="1.8" />
      <circle className="lq-icon-glyph" cx="12" cy="12" r="1.8" />
      <circle className="lq-icon-glyph" cx="19" cy="12" r="1.8" />
    </>
  ),
  /** xmark — two self-drawn strokes for closing or dismissing. */
  xmark: <path className="lq-icon-wave" d="m6 6 12 12M18 6 6 18" strokeWidth="2" strokeLinecap="round" />,
  /** testtube — a self-drawn laboratory tube with a liquid level. */
  testtube: (
    <path
      className="lq-icon-wave"
      d="m14 3 7 7M15 4 4.5 14.5a4.24 4.24 0 0 0 6 6L21 10M8 11h9"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  /** ellipsis.circle — three dots enclosed by a self-drawn circle. */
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
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M8 9 12 5 16 9" />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 15 12 19 16 15"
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
  /** code — paired angle brackets divided by a slash, for source/API views. */
  code: (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m18 8 4 4-4 4M6 8l-4 4 4 4"
      />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="m14.5 4-5 16" />
    </>
  ),
  /** keyboard — a compact keyboard outline with representative key rows. */
  keyboard: (
    <>
      <rect className="lq-icon-wave" strokeWidth="2" x="3" y="6" width="18" height="12" rx="2" />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        d="M7 10h.01M10 10h.01M13 10h.01M16 10h.01M7 14h.01M10 14h4M17 14h.01"
      />
    </>
  ),
  /** accessibility — a person inside the universal accessibility ring. */
  accessibility: (
    <>
      <circle className="lq-icon-wave" strokeWidth="2" cx="12" cy="12" r="10" />
      <circle className="lq-icon-wave" strokeWidth="2" cx="12" cy="7" r="1" />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 10h8M12 10v4M9 18l3-4 3 4"
      />
    </>
  ),
  /** water-drop — a single outlined droplet for liquid/material features. */
  "water-drop": (
    <path
      className="lq-icon-wave"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5S12.5 5.5 12 3c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7Z"
    />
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
   * house — a gabled roof over a body with a door, the "Home" tab glyph (the
   * demo-app Tab Bar's first tab, SF Symbol `house`). LICENSING: path from
   * Lucide (ISC); not an Apple SF Symbol vector.
   */
  house: (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 10.5 12 3l9 7.5"
      />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5.5 9.5V20h13V9.5"
      />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M9.5 20v-6h5v6" />
    </>
  ),
  /**
   * person — a head above rounded shoulders, the "Profile" tab glyph (SF Symbol
   * `person`). LICENSING: path from Lucide (ISC); not an Apple SF Symbol vector.
   */
  person: (
    <>
      <circle className="lq-icon-wave" strokeWidth="2" cx="12" cy="8" r="4" />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 20a7.5 7.5 0 0 1 15 0"
      />
    </>
  ),
  /** person.2 — two people with overlapping shoulders, for groups and community. */
  "person.2": (
    <>
      <circle className="lq-icon-wave" strokeWidth="1.8" cx="9" cy="8" r="3" />
      <circle className="lq-icon-wave" strokeWidth="1.8" cx="16.5" cy="9" r="2.5" />
      <path
        className="lq-icon-wave"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.5 20a5.5 5.5 0 0 1 11 0"
      />
      <path
        className="lq-icon-wave"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14 14.5a5 5 0 0 1 6.5 5.5"
      />
    </>
  ),
  /** shippingbox — a closed parcel with an isometric lid and sealed centre seam. */
  shippingbox: (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m3.5 7.5 8.5-4 8.5 4v9L12 21l-8.5-4.5z"
      />
      <path
        className="lq-icon-wave"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m3.5 7.5 8.5 4 8.5-4M12 11.5V21M8 5.4l8.5 4"
      />
    </>
  ),
  /** slider.horizontal.3 — three adjustable tracks for design-system values. */
  "slider.horizontal.3": (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="1.8"
        strokeLinecap="round"
        d="M3 6h5M12 6h9M3 12h10M17 12h4M3 18h3M10 18h11"
      />
      <circle className="lq-icon-wave" strokeWidth="1.8" cx="10" cy="6" r="2" />
      <circle className="lq-icon-wave" strokeWidth="1.8" cx="15" cy="12" r="2" />
      <circle className="lq-icon-wave" strokeWidth="1.8" cx="8" cy="18" r="2" />
    </>
  ),
  /** sparkles — one large and two small four-point stars for AI-assisted resources. */
  sparkles: (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3c.7 4 2 5.3 6 6-4 .7-5.3 2-6 6-.7-4-2-5.3-6-6 4-.7 5.3-2 6-6Z"
      />
      <path
        className="lq-icon-wave"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19 15c.3 1.8.9 2.4 2.7 2.7-1.8.3-2.4.9-2.7 2.7-.3-1.8-.9-2.4-2.7-2.7 1.8-.3 2.4-.9 2.7-2.7ZM5 15c.2 1.2.6 1.6 1.8 1.8-1.2.2-1.6.6-1.8 1.8-.2-1.2-.6-1.6-1.8-1.8 1.2-.2 1.6-.6 1.8-1.8Z"
      />
    </>
  ),
  /** clock.arrow.circlepath — a clock face wrapped by a return arrow for version history. */
  "clock.arrow.circlepath": (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M20.5 8A9 9 0 1 0 21 15M20.5 3v5h-5"
      />
      <path className="lq-icon-wave" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
    </>
  ),
  /**
   * tray — an open inbox tray: a box whose top edge dips into a shallow chute,
   * the "Inbox" tab glyph (SF Symbol `tray`). LICENSING: path from Lucide (ISC);
   * not an Apple SF Symbol vector.
   */
  tray: (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 13.5 5.5 5h13L21 13.5V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"
      />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 13.5h5l1.5 2.5h5l1.5-2.5h5"
      />
    </>
  ),
  /**
   * paperplane — a folded paper plane pointing up-right with its centre crease,
   * the "Sent" tab glyph (SF Symbol `paperplane`). LICENSING: path from Lucide
   * (ISC); not an Apple SF Symbol vector.
   */
  paperplane: (
    <>
      {/* Outline: nose at top-right, tail wing, then the lower fin back to the nose. */}
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21 3 3 10.5l7.5 3 3 7.5z"
      />
      {/* Centre crease — the fold from the nose down to the wing joint. */}
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" d="M21 3 10.5 13.5" />
    </>
  ),
  /**
   * bell — a notification bell: a domed body on a flared skirt with a clapper,
   * the "Alerts" tab glyph (SF Symbol `bell`). LICENSING: path from Lucide (ISC);
   * not an Apple SF Symbol vector.
   */
  bell: (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M18 16V10a6 6 0 1 0-12 0v6l-1.5 2.5h15z"
      />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" d="M10 19.5a2.2 2.2 0 0 0 4 0" />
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
  "signpost.right": (
    <>
      <path className="lq-icon-wave" d="M8 21V3" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path
        className="lq-icon-wave"
        d="M8 5h8.5L20 8l-3.5 3H8M8 13H4.5L2 16l2.5 3H8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  "square.stack.3d.down.right": (
    <>
      <path
        className="lq-icon-wave"
        d="m3 5 6-3 6 3-6 3-6-3ZM3 9l6 3 6-3M3 13l6 3 3-1.5"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lq-icon-wave"
        d="m13 13 8 8m0-5v5h-5"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  "checkmark.circle": (
    <>
      <circle className="lq-icon-wave" cx="12" cy="12" r="9" strokeWidth="1.8" />
      <path
        className="lq-icon-wave"
        d="m7.75 12.25 2.75 2.75 5.75-6"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  "arrow.down.right.and.arrow.up.left": (
    <path
      className="lq-icon-wave"
      d="m4 4 6.5 6.5M10.5 6v4.5H6M20 20l-6.5-6.5M13.5 18v-4.5H18"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  "arrow.right.circle": (
    <>
      <circle className="lq-icon-wave" cx="12" cy="12" r="9" strokeWidth="1.8" />
      <path
        className="lq-icon-wave"
        d="M7.5 12h9m-3.5-3.5 3.5 3.5-3.5 3.5"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  "play.circle": (
    <>
      <circle className="lq-icon-wave" cx="12" cy="12" r="9" strokeWidth="1.8" />
      <path
        className="lq-icon-wave"
        d="m10.5 8.5 6 3.5-6 3.5Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  "square.grid.2x2": (
    <>
      <rect className="lq-icon-wave" x="3.5" y="3.5" width="7" height="7" rx="1.5" strokeWidth="1.8" />
      <rect className="lq-icon-wave" x="13.5" y="3.5" width="7" height="7" rx="1.5" strokeWidth="1.8" />
      <rect className="lq-icon-wave" x="3.5" y="13.5" width="7" height="7" rx="1.5" strokeWidth="1.8" />
      <rect className="lq-icon-wave" x="13.5" y="13.5" width="7" height="7" rx="1.5" strokeWidth="1.8" />
    </>
  ),
  paintbrush: (
    <>
      <path
        className="lq-icon-wave"
        d="m12.8 10.2 5.7-5.7a2.1 2.1 0 0 1 3 3l-5.7 5.7"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lq-icon-wave"
        d="m10.2 8.2 5.6 5.6-3.2 3.2L7 11.4Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lq-icon-wave"
        d="M7 11.4c-2 2-.4 4.3-4 7.6 3.3.8 6.8-.1 9.6-2"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  "rectangle.split.2x1": (
    <>
      <rect className="lq-icon-wave" x="3" y="5" width="18" height="14" rx="2.25" strokeWidth="1.8" />
      <path className="lq-icon-wave" d="M12 5v14" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  "point.topleft.down.to.point.bottomright.curvepath": (
    <>
      <circle className="lq-icon-glyph" cx="5" cy="5" r="2" />
      <circle className="lq-icon-glyph" cx="19" cy="19" r="2" />
      <path
        className="lq-icon-wave"
        d="M5 7v2.5a4 4 0 0 0 4 4h6a4 4 0 0 1 4 4V17"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  puzzlepiece: (
    <path
      className="lq-icon-wave"
      d="M9 4h2a2.5 2.5 0 1 1 5 0h2a2 2 0 0 1 2 2v3h-2a2.5 2.5 0 1 0 0 5h2v4a2 2 0 0 1-2 2h-4v-2a2.5 2.5 0 1 0-5 0v2H6a2 2 0 0 1-2-2v-3a2.5 2.5 0 1 0 0-5V6a2 2 0 0 1 2-2Z"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  "circle.hexagongrid": (
    <>
      <circle className="lq-icon-wave" cx="12" cy="12" r="9" strokeWidth="1.8" />
      <circle className="lq-icon-glyph" cx="12" cy="12" r="1.5" />
      <circle className="lq-icon-glyph" cx="12" cy="7.5" r="1.25" />
      <circle className="lq-icon-glyph" cx="15.9" cy="9.75" r="1.25" />
      <circle className="lq-icon-glyph" cx="15.9" cy="14.25" r="1.25" />
      <circle className="lq-icon-glyph" cx="12" cy="16.5" r="1.25" />
      <circle className="lq-icon-glyph" cx="8.1" cy="14.25" r="1.25" />
      <circle className="lq-icon-glyph" cx="8.1" cy="9.75" r="1.25" />
    </>
  ),
  "bolt.horizontal.circle": (
    <>
      <circle className="lq-icon-wave" cx="12" cy="12" r="9" strokeWidth="1.8" />
      <path
        className="lq-icon-wave"
        d="M6.5 13.25h4l-1 3.5 8-6h-4l1-3.5-8 6Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  /** checklist — three completed tasks with aligned text rows. */
  checklist: (
    <>
      <path
        className="lq-icon-wave"
        d="m3.5 6 1.6 1.6L8 4.7M10.5 6H21M3.5 12l1.6 1.6 2.9-2.9M10.5 12H21M3.5 18l1.6 1.6 2.9-2.9M10.5 18H21"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  /** square.on.square — two offset rounded surfaces layered together. */
  "square.on.square": (
    <>
      <rect className="lq-icon-wave" x="7" y="3" width="14" height="14" rx="2.5" strokeWidth="1.8" />
      <path
        className="lq-icon-wave"
        d="M17 17v1.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 3 18.5v-9A2.5 2.5 0 0 1 5.5 7H7"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  /** scope — a centered target with four open sight marks. */
  scope: (
    <>
      <circle className="lq-icon-wave" cx="12" cy="12" r="6" strokeWidth="1.8" />
      <circle className="lq-icon-glyph" cx="12" cy="12" r="1.75" />
      <path className="lq-icon-wave" d="M12 2v4M12 18v4M2 12h4M18 12h4" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  /** textformat — a typographic capital A with a baseline. */
  textformat: (
    <>
      <path
        className="lq-icon-wave"
        d="M5 17 10.6 4.5a1.55 1.55 0 0 1 2.8 0L19 17M7.5 11.5h9"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path className="lq-icon-wave" d="M3.5 21h17" strokeWidth="1.9" strokeLinecap="round" />
    </>
  ),
  /** hand.tap — an extended finger pressing a control, with tap rays. */
  "hand.tap": (
    <>
      <path
        className="lq-icon-wave"
        d="M9.5 10V5.5a2 2 0 0 1 4 0V12m0-2.5a2 2 0 0 1 4 0V12m0-1a2 2 0 0 1 3.5 1.3v3.2c0 3.6-2.9 6.5-6.5 6.5h-1.2a6 6 0 0 1-4.7-2.3l-3.2-4.1a2.05 2.05 0 0 1 3-2.8l1.1 1"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lq-icon-wave"
        d="M6.5 7.5 4.8 6.3M8 4.2 7.4 2M15.5 4.3 17 2.7"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </>
  ),
  /** square.stack.3d.up — layered diamond surfaces rising into an arrow. */
  "square.stack.3d.up": (
    <>
      <path
        className="lq-icon-wave"
        d="m3 14.5 9 5 9-5M3 10.5l9 5 9-5M3 6.5l9 5 9-5L12 2 3 6.5Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lq-icon-wave"
        d="M12 11.5V5m-2.3 2.3L12 5l2.3 2.3"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  /** book.closed — a closed volume with a visible spine and page edge. */
  "book.closed": (
    <>
      <path
        className="lq-icon-wave"
        d="M6 3h12a2 2 0 0 1 2 2v16H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm0 0v18M6 17h14"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  /** checkmark.seal — a verified circular seal with a centered check. */
  "checkmark.seal": (
    <>
      <path
        className="lq-icon-wave"
        d="M12 2.5 14.4 4l2.8-.3 1.1 2.6 2.5 1.3-.5 2.8 1.2 2.6-2 2 .1 2.8-2.7.8-1.5 2.4-2.8-.7-2.6 1.2-2-2-2.8.1-.8-2.7-2.4-1.5.7-2.8-1.2-2.6 2-2-.1-2.8 2.7-.8L8.6 4l2.8.7L12 2.5Z"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lq-icon-wave"
        d="m8.2 12.1 2.5 2.5 5.2-5.3"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  /** gauge.with.dots.needle.50percent — a dotted half gauge with a centered needle. */
  "gauge.with.dots.needle.50percent": (
    <>
      <path className="lq-icon-wave" d="M3 18a9 9 0 0 1 18 0" strokeWidth="1.8" strokeLinecap="round" />
      <circle className="lq-icon-glyph" cx="6.3" cy="13.1" r="1" />
      <circle className="lq-icon-glyph" cx="8.3" cy="9.6" r="1" />
      <circle className="lq-icon-glyph" cx="15.7" cy="9.6" r="1" />
      <circle className="lq-icon-glyph" cx="17.7" cy="13.1" r="1" />
      <path className="lq-icon-wave" d="m12 17 1.8-7.5" strokeWidth="2" strokeLinecap="round" />
      <circle className="lq-icon-glyph" cx="12" cy="17" r="1.5" />
    </>
  ),
  /** arrow.triangle.merge — two branch paths converging into one upward arrow. */
  "arrow.triangle.merge": (
    <>
      <path
        className="lq-icon-wave"
        d="M6 20v-3.5a4.5 4.5 0 0 1 4.5-4.5H12m6 8v-3.5a4.5 4.5 0 0 0-4.5-4.5H12m0 0V3m-3 3 3-3 3 3"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  /** rectangle.3.group — three evenly grouped vertical content cards. */
  "rectangle.3.group": (
    <>
      <rect className="lq-icon-wave" x="2.5" y="5" width="5" height="14" rx="1.5" strokeWidth="1.8" />
      <rect className="lq-icon-wave" x="9.5" y="3" width="5" height="18" rx="1.5" strokeWidth="1.8" />
      <rect className="lq-icon-wave" x="16.5" y="5" width="5" height="14" rx="1.5" strokeWidth="1.8" />
    </>
  ),
  /** drop — a single liquid droplet with a calm rounded base. */
  drop: (
    <>
      <path
        className="lq-icon-wave"
        d="M12 2.5S5.5 9.9 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 9.9 12 2.5 12 2.5Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  /** arrow.triangle.2.circlepath — two arrows exchanging around a circular route. */
  "arrow.triangle.2.circlepath": (
    <>
      <path
        className="lq-icon-wave"
        d="M20 8a8.2 8.2 0 0 0-13.8-2L4 8.2M4 8.2V4m0 4.2h4.2M4 16a8.2 8.2 0 0 0 13.8 2l2.2-2.2M20 15.8V20m0-4.2h-4.2"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  /** rectangle.portrait.on.rectangle.portrait — two overlapping portrait windows. */
  "rectangle.portrait.on.rectangle.portrait": (
    <>
      <rect className="lq-icon-wave" x="8" y="3" width="11" height="16" rx="2.2" strokeWidth="1.8" />
      <path
        className="lq-icon-wave"
        d="M15 19v.5A2.5 2.5 0 0 1 12.5 22h-6A2.5 2.5 0 0 1 4 19.5v-11A2.5 2.5 0 0 1 6.5 6H8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  /** globe — a world sphere with latitude and longitude guides. */
  globe: (
    <>
      <circle className="lq-icon-wave" cx="12" cy="12" r="9" strokeWidth="1.8" />
      <path
        className="lq-icon-wave"
        d="M3.4 9h17.2M3.4 15h17.2M12 3c2.4 2.5 3.6 5.5 3.6 9S14.4 18.5 12 21M12 3c-2.4 2.5-3.6 5.5-3.6 9S9.6 18.5 12 21"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  "arrow.up.right.square": (
    <>
      <rect className="lq-icon-wave" x="3" y="3" width="18" height="18" rx="3" strokeWidth="1.8" />
      <path
        className="lq-icon-wave"
        d="M9 15 17 7M11 7h6v6"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  link: (
    <>
      <path
        className="lq-icon-wave"
        d="m9.5 14.5-1.8 1.8a3.25 3.25 0 0 1-4.6-4.6l3.2-3.2a3.25 3.25 0 0 1 4.6 0"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lq-icon-wave"
        d="m14.5 9.5 1.8-1.8a3.25 3.25 0 1 1 4.6 4.6l-3.2 3.2a3.25 3.25 0 0 1-4.6 0"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path className="lq-icon-wave" d="m8.5 15.5 7-7" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  "square.3.layers.3d": (
    <>
      <path className="lq-icon-wave" d="m12 3 8 4-8 4-8-4 8-4Z" strokeWidth="1.8" strokeLinejoin="round" />
      <path className="lq-icon-wave" d="m4 11 8 4 8-4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path className="lq-icon-wave" d="m4 15 8 4 8-4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  "shippingbox.and.arrow.up": (
    <>
      <path
        className="lq-icon-wave"
        d="m3.5 8 8.5 4 8.5-4M12 12v9M3.5 8v9l8.5 4 8.5-4v-6"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lq-icon-wave"
        d="m3.5 8 8.5-4 4 1.9"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lq-icon-wave"
        d="M18.5 9V3.5m0 0L16 6m2.5-2.5L21 6"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  tag: (
    <>
      <path
        className="lq-icon-wave"
        d="M3 5.5V11l8.7 8.7a2.25 2.25 0 0 0 3.2 0l4.8-4.8a2.25 2.25 0 0 0 0-3.2L11 3H5.5A2.5 2.5 0 0 0 3 5.5Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className="lq-icon-glyph" cx="7.25" cy="7.25" r="1.35" />
    </>
  ),
  "doc.on.doc": (
    <>
      <path
        className="lq-icon-wave"
        d="M8 4.5A1.5 1.5 0 0 1 9.5 3H16l4 4v10.5A1.5 1.5 0 0 1 18.5 19H18"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lq-icon-wave"
        d="M16 3v4h4M5.5 7H12l4 4v8.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 19.5v-11A1.5 1.5 0 0 1 5.5 7Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path className="lq-icon-wave" d="M12 7v4h4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  "chart.bar": (
    <>
      <path className="lq-icon-wave" d="M4 3v17h17" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect className="lq-icon-wave" x="7" y="13" width="3" height="4" rx="0.8" strokeWidth="1.8" />
      <rect className="lq-icon-wave" x="12" y="9" width="3" height="8" rx="0.8" strokeWidth="1.8" />
      <rect className="lq-icon-wave" x="17" y="5" width="3" height="12" rx="0.8" strokeWidth="1.8" />
    </>
  ),
  "curlybraces.square": (
    <>
      <rect className="lq-icon-wave" x="3" y="3" width="18" height="18" rx="3" strokeWidth="1.8" />
      <path
        className="lq-icon-wave"
        d="M10 7.5H9a1.5 1.5 0 0 0-1.5 1.5v1.2A1.8 1.8 0 0 1 6 12a1.8 1.8 0 0 1 1.5 1.8V15A1.5 1.5 0 0 0 9 16.5h1M14 7.5h1A1.5 1.5 0 0 1 16.5 9v1.2A1.8 1.8 0 0 0 18 12a1.8 1.8 0 0 0-1.5 1.8V15a1.5 1.5 0 0 1-1.5 1.5h-1"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  "server.rack": (
    <>
      <rect className="lq-icon-wave" x="3" y="4" width="18" height="6.5" rx="2" strokeWidth="1.8" />
      <rect className="lq-icon-wave" x="3" y="13.5" width="18" height="6.5" rx="2" strokeWidth="1.8" />
      <circle className="lq-icon-glyph" cx="7" cy="7.25" r="1.15" />
      <circle className="lq-icon-glyph" cx="7" cy="16.75" r="1.15" />
      <path className="lq-icon-wave" d="M11 7.25h6M11 16.75h6" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  "text.bubble": (
    <>
      <path
        className="lq-icon-wave"
        d="M5.5 4h13A2.5 2.5 0 0 1 21 6.5v9a2.5 2.5 0 0 1-2.5 2.5H11l-5.5 3v-3A2.5 2.5 0 0 1 3 15.5v-9A2.5 2.5 0 0 1 5.5 4Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path className="lq-icon-wave" d="M7 9h10M7 13h7" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  "info.circle": (
    <>
      <circle className="lq-icon-wave" cx="12" cy="12" r="9" strokeWidth="1.8" />
      <circle className="lq-icon-glyph" cx="12" cy="8" r="1.2" />
      <path className="lq-icon-wave" d="M12 11.5V17" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  "link.badge": (
    <>
      <path
        className="lq-icon-wave"
        d="m9 15-1.7 1.7a3 3 0 0 1-4.25-4.25l3-3A3 3 0 0 1 10.3 9M14.2 15a3 3 0 0 0 4.25 0l2.5-2.5a3 3 0 0 0-.35-4.55"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path className="lq-icon-wave" d="m8.5 15.5 6-6" strokeWidth="1.8" strokeLinecap="round" />
      <circle className="lq-icon-wave" cx="17.5" cy="5.5" r="3" strokeWidth="1.6" />
      <path
        className="lq-icon-wave"
        d="m16.2 5.5.8.8 1.8-1.8"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  hammer: (
    <>
      <path
        className="lq-icon-wave"
        d="m13.5 7.5 7 7-3 3-7-7M12 9 5.2 15.8a2.15 2.15 0 1 0 3 3L15 12"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path className="lq-icon-wave" d="m11.5 2.5 4 4-3 3-4-4 3-3Z" strokeWidth="1.8" strokeLinejoin="round" />
    </>
  ),
  "arrow.triangle.pull": (
    <>
      <circle className="lq-icon-wave" cx="6" cy="5" r="2" strokeWidth="1.8" />
      <circle className="lq-icon-wave" cx="6" cy="19" r="2" strokeWidth="1.8" />
      <path
        className="lq-icon-wave"
        d="M6 7v10M12 5h2a4 4 0 0 1 4 4v8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lq-icon-wave"
        d="m15 14 3 3 3-3"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path className="lq-icon-wave" d="m12 2-3 3 3 3" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  "person.badge.checkmark": (
    <>
      <circle className="lq-icon-wave" cx="9" cy="7" r="3.5" strokeWidth="1.8" />
      <path className="lq-icon-wave" d="M2.8 19a6.2 6.2 0 0 1 9.7-5.1" strokeWidth="1.8" strokeLinecap="round" />
      <circle className="lq-icon-wave" cx="17" cy="16.5" r="4.5" strokeWidth="1.8" />
      <path
        className="lq-icon-wave"
        d="m14.8 16.5 1.4 1.4 3-3"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  "exclamationmark.triangle": (
    <>
      <path
        className="lq-icon-wave"
        d="M10.1 4.6 2.8 17.2A2.5 2.5 0 0 0 5 21h14a2.5 2.5 0 0 0 2.2-3.8L13.9 4.6a2.2 2.2 0 0 0-3.8 0Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path className="lq-icon-wave" d="M12 9v5" strokeWidth="2" strokeLinecap="round" />
      <circle className="lq-icon-glyph" cx="12" cy="17.5" r="1.15" />
    </>
  ),
  /** calendar — a bound month page with a header rule and date marks. */
  calendar: (
    <>
      <rect className="lq-icon-wave" x="3.5" y="4.5" width="17" height="16" rx="2.5" strokeWidth="1.8" />
      <path className="lq-icon-wave" d="M7.5 2.5v4M16.5 2.5v4M3.5 9h17" strokeWidth="1.8" strokeLinecap="round" />
      <path
        className="lq-icon-wave"
        d="M7 13h.01M12 13h.01M17 13h.01M7 17h.01M12 17h.01M17 17h.01"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </>
  ),
  /** circles.row — a page indicator with one selected and three idle dots. */
  "circles.row": (
    <>
      <circle className="lq-icon-glyph" cx="3.75" cy="12" r="1.75" />
      <circle className="lq-icon-wave" cx="9.25" cy="12" r="1.75" strokeWidth="1.6" />
      <circle className="lq-icon-wave" cx="14.75" cy="12" r="1.75" strokeWidth="1.6" />
      <circle className="lq-icon-wave" cx="20.25" cy="12" r="1.75" strokeWidth="1.6" />
    </>
  ),
  /** slider.horizontal.1 — one value track with a single draggable thumb. */
  "slider.horizontal.1": (
    <>
      <path className="lq-icon-wave" d="M3 12h8M17 12h4" strokeWidth="2" strokeLinecap="round" />
      <circle className="lq-icon-wave" cx="14" cy="12" r="3" strokeWidth="2" />
    </>
  ),
  /** plus-minus — paired decrement and increment marks for a Stepper. */
  "plus-minus": (
    <path className="lq-icon-wave" d="M3.5 12h7M13.5 12h7M17 8.5v7" strokeWidth="2.2" strokeLinecap="round" />
  ),
  /** folder.tabs — one simple tabbed folder for a multi-view tab group. */
  "folder.tabs": (
    <path
      className="lq-icon-wave"
      d="M3 8a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  /** text.t — a plain capital T with a typographic foot. */
  "text.t": (
    <path className="lq-icon-wave" d="M5 5h14M12 5v14" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  ),
  /** text.editor — a multiline writing surface with distinct text rows. */
  "text.editor": (
    <>
      <rect className="lq-icon-wave" x="3" y="3" width="18" height="18" rx="3" strokeWidth="1.8" />
      <path className="lq-icon-wave" d="M7 8h10M7 12h10M7 16h6" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  /** password.field — a secure text field represented by masked characters. */
  "password.field": (
    <>
      <rect className="lq-icon-wave" x="3" y="7" width="18" height="10" rx="2.25" strokeWidth="1.4" />
      <path
        className="lq-icon-wave"
        d="M6.5 10.7v2.6M5.35 11.25l2.3 1.5M7.65 11.25l-2.3 1.5M12 10.7v2.6M10.85 11.25l2.3 1.5M13.15 11.25l-2.3 1.5M17.5 10.7v2.6M16.35 11.25l2.3 1.5M18.65 11.25l-2.3 1.5"
        strokeWidth="1.15"
        strokeLinecap="square"
      />
    </>
  ),
  /** toggle — a binary switch with its thumb in the on position. */
  toggle: (
    <>
      <rect className="lq-icon-wave" x="3" y="7" width="18" height="10" rx="5" strokeWidth="1.8" />
      <circle className="lq-icon-glyph" cx="16" cy="12" r="3.25" />
    </>
  ),
  /** thought.bubble — a floating explanatory thought with a dotted tail. */
  "thought.bubble": (
    <>
      <path
        className="lq-icon-wave"
        d="M7.25 16h9.6a3.65 3.65 0 0 0 .55-7.25A5.75 5.75 0 0 0 6.45 10.3 3 3 0 0 0 7.25 16Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className="lq-icon-wave" cx="6" cy="18.5" r="1.5" strokeWidth="1.6" />
      <circle className="lq-icon-glyph" cx="3.75" cy="21" r="1.15" />
    </>
  ),
  shield: (
    <>
      <path
        className="lq-icon-wave"
        d="M12 3 20 6v5.8c0 4.7-3.2 7.7-8 9.2-4.8-1.5-8-4.5-8-9.2V6l8-3Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
} satisfies Record<string, ReactNode>

/**
 * A registered glyph name — the strict `name` type. Unlike v1, an arbitrary
 * string is NOT assignable here (audit §7): pass a registered name, or use the
 * explicit `glyph?: ReactNode` custom/fallback path for anything else.
 */
export type IconName = keyof typeof ICON_GLYPHS

/**
 * Every registered glyph name, in registry declaration order — the runtime
 * companion to the {@link IconName} type. Drives dynamic galleries (the
 * Storybook page maps over this) so a newly-registered glyph shows up without a
 * hand-edit. Re-exported from the package barrel (`\@liquidify/react`) — it is
 * the enumeration a consumer builds the strict-`name` path from, not just a
 * demo/introspection aid.
 */
export const ICON_NAMES = Object.keys(ICON_GLYPHS) as IconName[]

/**
 * Shared axes across both {@link IconProps} arms — a glyph, not a glass
 * surface, so it exposes ONLY `className`, `ref`, and `tint` (plus the ARIA
 * axes). It deliberately does NOT extend {@link PresentationalProps} —
 * `material` / `perf` / `asChild` have no meaning on a tokens-only
 * `currentColor` glyph and were silent no-ops before (A12).
 */
interface IconBaseProps {
  /** Explicit token size; omitted retains the surrounding control sizing. */
  readonly size?: Size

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
 * Props for the {@link Icon} primitive — a discriminated union of a strict
 * registered-name arm and an explicit custom-glyph arm (audit §7).
 *
 * - **Registered arm**: `name` is a strict {@link IconName}; `glyph` may not
 *   be supplied (`?: never`).
 * - **Custom arm**: `glyph` is a required `ReactNode` (bring-your-own SVG
 *   inner content); `name` is an optional string that, if given, only feeds
 *   `data-icon` (defaults to `"custom"` when omitted).
 *
 * Exported as the general union shape for documentation/typing purposes. The
 * `Icon` component's own call signature is additionally keyed off the literal
 * `name` value so that combining a registered `name` with `glyph` is a real
 * compile error, not just a leniency gap (see `IconPropsFor` below).
 */
export type IconProps =
  | (IconBaseProps & {
      /** A registered {@link IconName} — draws that glyph from the registry. */
      readonly name: IconName
      readonly glyph?: never
    })
  | (IconBaseProps & {
      /** Optional label; only feeds `data-icon` on the custom-glyph arm. */
      readonly name?: string
      /** Custom/fallback glyph content — the `<svg>`'s inner content. */
      readonly glyph: ReactNode
    })

/**
 * Per-callsite prop resolution for {@link Icon}. Generic over the literal type
 * of `name` (`N`) so that when `N` is a registered {@link IconName}, `glyph`
 * collapses to `never` — making `<Icon name="volume" glyph={…} />` a compile
 * error instead of silently matching the custom arm (which a plain,
 * non-generic union of {@link IconProps}'s two members cannot express, since
 * both arms accept `name?: string` structurally). Not part of the public
 * surface; {@link IconProps} is the documented, consumer-facing shape.
 */
type IconPropsFor<N extends string | undefined> = IconBaseProps &
  ([N] extends [IconName]
    ? { readonly name: N; readonly glyph?: never }
    : { readonly name?: N; readonly glyph: ReactNode })

/**
 * Icon — the named glyph primitive of `\@liquidify/react`.
 *
 * Renders an `<svg>`. On the registered arm, the inner content is looked up
 * from {@link ICON_GLYPHS} by `name` (falling back to the placeholder only as
 * a runtime defensive measure for an untyped JS caller — the type system
 * rejects an unregistered name at compile time, audit §7). On the custom arm,
 * the supplied `glyph` renders directly, with an optional `name` feeding
 * `data-icon`. Decorative by default (`aria-hidden="true"`); a consumer that
 * needs a standalone, announced icon supplies its own `aria-label` + `role`
 * via the forwarded surface props.
 *
 * @param props - See {@link IconProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Tokens-only (ADR-0003): geometry comes from `--lq-*` via the `.lq-icon` CSS,
 *   the fill is `currentColor`.
 * - The glyph set is a registry ({@link ICON_GLYPHS}); real icons are a drop-in.
 * - Optional canonical `size`; no `children` (charter §8) — custom content
 *   is the explicit `glyph` prop.
 * - Ref target: the rendered `<svg>` (`Ref<SVGSVGElement>`), truthfully the
 *   same `.lq-icon` node in the DOM.
 *
 * @example
 * ```tsx
 * <Icon name="volume" tint="blue" />
 * <Icon glyph={<path d="…" />} name="brand-logo" />
 * ```
 */
export const Icon = <N extends string | undefined = undefined>(props: IconPropsFor<N>): ReactElement => {
  // `IconPropsFor<N>` is, for every instantiation of `N`, structurally one of
  // `IconProps`'s two arms — the cast just lets the body destructure the
  // documented public shape once instead of per-instantiation.
  const {
    name,
    glyph: customGlyph,
    tint,
    size,
    className,
    ref: forwardedRef,
    role,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-hidden": ariaHidden,
  } = props as unknown as IconProps

  const hasCustomGlyph = customGlyph !== undefined
  const glyph = hasCustomGlyph
    ? customGlyph
    : ((ICON_GLYPHS as Record<string, ReactNode>)[name as string] ?? PLACEHOLDER_GLYPH)
  const dataIcon = hasCustomGlyph ? (name ?? "custom") : name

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
      data-size={size}
      data-icon={dataIcon}
      data-tint={tint}
      viewBox="0 0 24 24"
      className={["lq-icon", className].filter(Boolean).join(" ")}
    >
      {glyph}
    </svg>
  )
}
