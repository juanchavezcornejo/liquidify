# ShareLink

The system-share action surface of @liquidify/react. A presentational
specialisation of Link (which composes Button) that renders Apple's Liquid Glass
material and invokes the platform share sheet — the SwiftUI `ShareLink` port,
with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and macOS 26.

## Purpose

A user-invokable control that shares content — the SwiftUI `ShareLink`. It owns
no share UI of its own: the click invokes the Web Share API (`navigator.share`)
and the operating system renders the sheet. ShareLink is presentational — its
entire surface is a glass {@link Link}; it adds one behaviour (the share
invocation) and consumer-owned text with an optional decorative share glyph.

## Anatomy

ShareLink renders a single glass {@link Link} in its action shape (no `href`); it
introduces no DOM or glass of its own. Because a share is an action with no
destination, the composed Link renders a native `<button>` (Link renders a
`<button>` for an action, an `<a>` only when it navigates); the glass material is
Link's composed {@link Button}. ShareLink never uses Link's inline (Text)
surface. The composed anatomy:

- Glass surface (the composed Button's four-layer engine, via Link).
- Content slot — the default label is the `share` `Icon` glyph (`leadingIcon`)
  followed by the text "Share", matching SwiftUI's default `ShareLink` label.
  `children` replace the label; `leadingIcon` / `trailingIcon` place a custom
  glyph. Supplying `children` or either icon suppresses the default share glyph.
  Icon-only mode (no `children`, one icon) requires an accessible name via
  `aria-label` to satisfy WCAG 2.1 SC 1.1.1.
- Focus ring (the composed Button's CSS `outline`, via Link).

DOM root is the composed Link's native `<button>` (a share is an action, not a
navigation, so it is a real button — not an anchor); no nested interactive
elements.

Public `ref` target (charter §4): `Ref<HTMLButtonElement>` — narrowed this pass
(`ShareLinkProps` now `extends SizedControlProps<HTMLButtonElement>,
TintableControlProps<HTMLButtonElement>`, replacing the inherited
`Ref<HTMLElement>` widening). ShareLink never supplies `href` to the composed
Link, so the runtime target has always been, and remains, the native
action-mode `<button>`; this pass makes the type say so.

## Variants

`variant` is forwarded verbatim to Button — the SwiftUI `buttonStyle` surface
taxonomy plus the `translucent` tint capsule. Exactly one per ShareLink.

| `variant`           | Surface                                              |
|---------------------|------------------------------------------------------|
| `automatic`         | None (chromeless) — context default (**default**)    |
| `plain`             | None (chromeless), default label colour              |
| `bordered`          | Frosted Liquid-Glass capsule                         |
| `borderedProminent` | Solid systemBlue fill                                |
| `borderless`        | None (chromeless)                                    |
| `glass`             | Live Liquid-Glass capsule                            |
| `glassProminent`    | Solid tint fill                                      |
| `translucent`       | Tint fill mixed 40% toward transparent (glass refracts through) |

Default `automatic`. `tint` recolours the prominent and `translucent` surfaces
across the restricted `LiquidColor` palette (`gray` pins to system-gray-1).

### SwiftUI → React prop map

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `ShareLink(item:)` | `item` (required) | A value that parses as an absolute URL → payload `url`; anything else → payload `text`. A ShareLink with nothing to share has no meaning. |
| `ShareLink(subject:)` | `subject` | → payload `title` (e.g. the pre-filled subject line of an email share). |
| `ShareLink(message:)` | `message` | → payload `text`. Appended to a non-URL `item` (`"{message}\n\n{item}"`) rather than overwriting it — the required `item` content never vanishes from the share sheet. |
| `ShareLink { label }` | `children` (node) + `leadingIcon` / `trailingIcon` | children role: `label` (token parity — ShareLink's text renders through Button; no `labelProps` seam, ADR-0028 rule 3 / charter §2 rule 5). Supply children for visible text; omitting children does not create text. |
| `.buttonStyle(_:)` | `variant` | `ButtonVariant`, forwarded to Button. |
| `.controlSize(_:)` | `size` | `small \| regular \| large`, the truthful `ButtonSize` re-export (charter §7 rule 4, composition-wrapper exception). |
| `.tint(color)` | `tint` | Restricted `LiquidColor` palette; recolours the prominent/translucent surfaces only. |
| `.disabled(_:)` | `disabled` | Shape N: native `<button disabled>`, no `aria-disabled` (the composed Link always renders its action-mode button here). |
| *(web-only)* | `onClick?: (event: MouseEvent<HTMLButtonElement>) => void` | Runs once before sharing; preventDefault cancels the share invocation. |
| Completion (no SwiftUI analogue — `ShareLink` has no completion handler) | `onShare?: (item: string) => void` | Fires after a successful native share, OR as the fallback when `navigator.share` is unavailable. Not called on a user-cancelled share (`AbortError`). The item-only payload does not distinguish native completion from fallback, and neither proves delivery to a recipient. Activation uses `onClick`. |
| *(web-only)* | `onError?: (error: unknown) => void` | Non-`AbortError` rejections. Absent handler ⇒ handed to `globalThis.reportError` (documented fallback). |

**Controlled-triad splits: none.** ShareLink is an activation control, not a
value control (ADR-0015) — no `value` / `checked` / `expanded` / `open` triad,
so the §8 controlled ten-case matrix is N/A.

## States

States are Button's, driven by the forwarded `disabled` plus runtime pointer /
keyboard state.

| State      | Behaviour                                                |
|------------|----------------------------------------------------------|
| `default`  | Resting glass; pointer cursor.                           |
| `hover`    | Subtle scale-up (`--lq-motion-hover-scale`); ≤120ms ease. |
| `pressed`  | Button "clear fade" — fill + label fade toward transparent; the `glass` variants add the one-shot click pop. |
| `focused`  | Focus ring; visible only on keyboard.                    |
| `disabled` | Glass desaturated; not focusable; click no-op.           |

There is no distinct "shared" or "loading" state — invoking the native sheet is
a transient OS hand-off, not a persisted control state, and Web Share exposes
no sheet-lifetime hook to observe. This is intentional, not a gap.

## Sizes

`size` is forwarded to Button; ShareLink owns no size geometry.

| Size      | Min-height token  | Label font-size token     |
|-----------|-------------------|---------------------------|
| `small`   | `--lq-space-32`   | `--lq-font-size-callout`  |
| `regular` | `--lq-space-40`   | `--lq-font-size-body`     |
| `large`   | `--lq-space-48`   | `--lq-font-size-title3`   |

Default `regular` (Button's default; ShareLink leaves `size` unset). The touch
hit-target clamp is Button's.

## Interaction

- Pointer: click invokes the share. Hover/press/release per Button's State table.
- Keyboard: `Space` / `Enter` activates (the composed `<button>`'s native
  handling); `Tab` focuses.
- Activation: onClick receives the native button click event once, before sharing.
  Calling preventDefault() cancels sharing. Disabled suppresses the entire chain.
  onShare reports native completion or the unavailable-API fallback.
- Share invocation: on activation ShareLink builds the Web Share payload from
  `item` (a value that parses as an absolute URL → `url`, else → `text`),
  `subject` (→ `title`), and `message` (→ `text`). When `item` is not a URL,
  `item` already occupies the `text` field, so a supplied `message` is appended
  (`"{message}\n\n{item}"`) rather than overwriting it — the required `item`
  content always reaches the share sheet. When `navigator.share` exists it is
  awaited; on resolve `onShare(item)` fires. A user-cancelled share
  (`AbortError`) is swallowed silently, as on iOS; any other rejection calls
  `onError(error)` when supplied, or — as a documented fallback — is handed to
  `globalThis.reportError(error)`, surfacing to the global error-reporting path
  (`window.onerror` / devtools) so it is never silently lost.
- Fallback: when `navigator.share` is unavailable (non-secure context, or a
  browser without it, including SSR where `navigator` is undefined) the click
  defers to `onShare(item)` — the consumer's clipboard / menu hook. It never
  initiates a native share. The consumer chooses and owns the fallback effect;
  a thrown fallback callback propagates to the caller.
- Callback error ownership: an exception thrown by `onShare` after native promise
  fulfillment currently follows the same catch path as a native rejection and
  reaches `onError`. Distinguishing native completion, fallback, and consumer
  callback failure through an additive status/result API is separate future
  design work; this clarification changes no payload, callback, or OS behavior.
- Disabled: the native `<button disabled>` — not focusable, click no-op.
- Motion: inherited from the composed Button; collapses under
  `prefers-reduced-motion: reduce`.

## Accessibility


### Consumer-owned text contract
Every instance requires consumer aria-label. Children supply all visible text; omitting children can render the decorative share glyph without text.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

### Required accessible names

The built-in ShareLink presentation supplies the root accessible name "Share" and keeps its optional `aria-label` override. Custom children or either custom icon slot require `aria-label: string`; this conditional TypeScript contract introduces no runtime exception. The decorative share glyph remains hidden from assistive technology.

- WAI-ARIA: implicit role `button` on the composed Link's native `<button>`
  (a share is an action with no destination, so it is a real button, not an
  anchor).
- Every ShareLink requires consumer aria-label; its default glyph is decorative and supplies no name.
  The glyph's decorativeness is not ShareLink's own mechanism — the default
  `share` glyph is rendered by the `Icon` primitive, which stamps
  `aria-hidden="true"` by default for an unlabelled icon
  (`icon.tsx`: `aria-hidden={ariaHidden ?? (labelled ? undefined : true)}`).
  ShareLink relies on that default and adds no `aria-label` to the glyph
  itself, so the accessible name is exactly the "Share" text (or the
  consumer's `aria-label` in icon-only mode). Pinned by a unit test.
- Disabled uses the native `<button>` `disabled` attribute (not `aria-disabled`).
- Focus ring meets WCAG 2.2 SC 2.4.13 minimum thickness via Button's
  `:focus-visible` outline; the ring is tint-aware on the prominent / translucent
  surfaces (`--lq-button-ring`).
- Contrast (label vs. resolved glass surface) follows Apple HIG system colour
  pairings; per ADR-0005 the e2e axe `color-contrast` check is a warning, not a
  failure, so tint labels that fall short at body size do not block.
- Keyboard activation matches the WAI-ARIA Button pattern verbatim (Button).

## Tokens

ShareLink introduces no CSS and owns no tokens — its surface is Button and its
glyph is Icon. All styling derives transitively from `@liquidify/tokens` CSS
variables through those two components; ShareLink references no `var(--lq-…)`
directly. The `translucent` variant's fill/label/ring tokens
(`--lq-button-fill` / `--lq-button-label` / `--lq-button-ring`, resolved from
`--lq-tint-current`) are owned by Button's `styles.css`.

Any future gap is closed inside Button or Icon, never by ShareLink minting a
raw value or a component token.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override.

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT the component's `Sizes`
prop.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

The Playwright suite runs the default ShareLink across the five viewports on
Chromium. Platform projects (ios/ipados device profiles) + variant × size
parametrisation are a v0.1 follow-up, mirroring Button's matrix status.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%,
   branch coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the default
   ShareLink is captured on Chromium across the 5 viewport widths (sm, md, lg,
   xl, 2xl) with `maxDiffPixelRatio` ≤ 0.005.
4. Web Share invocation, the URL-vs-text payload split (including the
   non-URL-`item` + `message` merge), the `AbortError` swallow, the
   `onError` hand-off for other rejections, and the no-`navigator` fallback
   are all unit-tested. Also unit-tested: click event delivery, cancellation,
   disabled suppression, accessible glyphs, and native button refs.
5. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `tsdoc_presence.py`, and `tsdoc_syntax.py` all green.

## Out of scope

- The share sheet UI — rendered by the operating system, not the library.
- A clipboard-copy fallback affordance — ShareLink surfaces the fallback via
  `onShare` and leaves the treatment (copy, custom menu, toast) to the consumer.
- Multi-item / attributed-content sharing — v1 shares a single string `item`.
- A new glass variant — `translucent` lives on Button (shared), not here.

---

**Spec sign-off:** Juan Chavez · 2026-07-03 · LQ-721
