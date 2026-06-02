# ADR-0007: Glass engine surface contract

**Status:** Accepted

## Context

ADR-0006 established that `glass.css` selectors on `[data-glass-material][data-glass-perf]`
pick the correct refraction filter id, and that `material-tokens.generated.css` scopes the
iOS 100 px blur under `:root[data-platform="ios"][data-glass-material="regular"]`. Both
rules are inert unless those three attributes are present on the rendered surface element.

`GlassPrimitive` stamps `data-glass-material` and `data-glass-perf` directly in its JSX
(circa LQ-426 at `GlassPrimitive.tsx:215-216`). That works for components that render
through `GlassPrimitive`. It fails silently for components that call `useGlass()` directly.

Live evidence from the LQ-427 fidelity audit:

```
// Button rendered in the Refraction Lab — iOS platform, perfMode=high
backdropFilter:  url("#lq-glass-refraction-regular-low") blur(30px) saturate(1.8)
data-glass-material: null   ← never stamped
data-glass-perf:     null   ← never stamped
```

`Button` (and any future `useGlass` consumer) bypasses `GlassPrimitive`. Without the
attributes:

- the iOS 100 px blur rule never matches → blur stuck at the `:root` 30 px macOS fallback
  (audit dimension 5 scored 2/10);
- the `[data-glass-perf="high"]` filter selector never matches → filter locked to
  `regular-low` regardless of the requested perf (dimension 6 scored 4/10).

Two approaches were considered for fixing this:

**Option A — keep stamping in `GlassPrimitive`, require every new component to stamp
separately.** Rejected: duplicates the logic at every call site, drifts silently when
defaults change, already failed for `Button`.

**Option B — move stamping into `useGlass`, have `GlassPrimitive` delegate.** Chosen.
One authoritative site; every `useGlass` consumer gets the attributes for free.

For `data-platform` there is a separate question: surfaces should *read* the platform
token but should not *own* the platform stamp, because it is a document-level concern
that one component cannot set without conflicting with siblings. The existing `GlassRoot`
/ playground decorator path that writes `<html data-platform>` is the correct owner.

## Decision

### 1. `useGlass` is the sole stamping authority for surface-level attributes

`useGlass` returns `data-glass-material` and `data-glass-perf` in its `props` object.
Defaults: `material = "regular"`, `perf = "low"`. Callers may override both via
`UseGlassOptions.material` and `UseGlassOptions.perf`.

`GlassSurfaceProps` (the type of `useGlass().props`) gains both keys as required fields
so TypeScript catches any spread that drops them.

### 2. `GlassPrimitive` delegates — no duplicate stamping

`GlassPrimitive` passes `material` and `perf` into `useGlass` and removes the manual
`data-glass-material` / `data-glass-perf` props on its JSX output. The attributes still
appear on the rendered element via `surface.props`. Existing tests that assert those
attributes continue to pass.

The `glassContext?.perf` subtree default is resolved before the `useGlass` call so the
override chain remains `prop > context > default`.

### 3. `data-platform` ownership stays at document root

`<html data-platform="ios|ipados|macos">` is owned by the consuming application or by
`GlassRoot`. Individual surfaces read it via CSS cascade and via the
`MutationObserver` in `GlassRoot` (ADR-0006 §8). No surface component writes this
attribute.

Documented contract: consumers who use `useGlass` outside a `GlassRoot` must stamp
`data-platform` on a root ancestor themselves. The `@liquidify/glass` README documents
this.

### 4. Attribute contract table

| Attribute             | Owner                      | Default    | Override |
|-----------------------|----------------------------|------------|----------|
| `data-glass-material` | `useGlass` (via props)     | `regular`  | `UseGlassOptions.material` |
| `data-glass-perf`     | `useGlass` (via props)     | `low`      | `UseGlassOptions.perf` |
| `data-platform`       | Application / `GlassRoot`  | none       | `GlassRoot` prop or host HTML |
| `data-tier`           | `useGlass` (existing)      | `standard` | `UseGlassOptions.cinematic` |

## Consequences

**Easier:**

- Every `useGlass` consumer — present and future — automatically gets the correct
  platform blur and perf filter without manual attribute threading.
- `GlassPrimitive` is the canonical example of a `useGlass` consumer; there is no
  second source of truth for default values.
- The WS-A root-cause fix (LQ-501) is a contained change to `useGlass.ts` + one
  de-dup pass on `GlassPrimitive.tsx`.

**Harder / to watch:**

- Any component that calls `useGlass` and then spreads `surface.props` onto an element
  that does not accept arbitrary data attributes (e.g. a native SVG element) will pick
  up two new attributes. These are valid HTML data attributes; the risk is cosmetic.
- A consumer that intentionally omits `GlassRoot` and also omits `data-platform` will
  silently receive macOS token values. The README note (§3 above) is the mitigation;
  a future `no_missing_platform_root` lint rule is left as optional follow-up.

**Follow-up work:**

- WS-A (LQ-501): implement the `useGlass` change and `GlassPrimitive` de-dup.
- WS-H (LQ-508): Playwright baselines verify iOS blur is 100 px after WS-A lands.

## Supersedes

None. Extends ADR-0006 (glass engine fidelity).
