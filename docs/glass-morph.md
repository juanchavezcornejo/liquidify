# Reusable glass mitosis

[Open the interactive demo](http://localhost:6006/?path=/story/motion-mitosis--playground), or scroll the [adaptive layout](http://localhost:6006/?path=/story/templates-adaptive-app-layout--adaptive).

[Open the panels, buttons, and fields demo](http://localhost:6006/?path=/story/motion-mitosis--surfaces) for upward and downward expansion, preserved drafts, and nested surfaces.

`GlassMorphGroup` and `GlassMorphItem` are exported from `@liquidify/motion/react`. They implement a web approximation of the shared-shape approach in Apple's [GlassEffectContainer](https://developer.apple.com/documentation/swiftui/glasseffectcontainer): nearby surfaces form connecting necks, move apart, or shrink into another surface. They do not reproduce Apple's proprietary material renderer.

## Declarative expansion

The motion package owns the controller, geometry, React lifecycle, and required
`@liquidify/motion/morph.css` stylesheet. Its default material works without glass
or Liquidify components. See [independent usage](../packages/@liquidify/motion/README.md).
For the Liquidify glass material shown in Storybook, import `GlassPrimitive` from
`@liquidify/glass` and pass `materialComponent={GlassPrimitive}` to the group.
The core `@liquidify/motion` entry remains framework-independent; the React API
is a separate client entry so core consumers do not load React.

React owns the controls, their values, and whether each item is present. The engine measures the committed material surfaces and animates a shared decorative layer. Use the real `Button`, `Panel`, and `TextField`; they register their surfaces automatically through arbitrary consumer wrappers. A panel registers only its own surface, leaving its nested controls independent. `TextField` registers its internal shell, preserving its public ref to the input or textarea.

```tsx
import { useState } from 'react'
import { GlassMorphGroup, GlassMorphItem } from '@liquidify/motion/react'
import { Button, Panel, TextField } from '@liquidify/react'
import '@liquidify/motion/morph.css'

function ExpandableActions({ side = 'bottom' }: { side?: 'top' | 'bottom' }) {
  const [open, setOpen] = useState(false)

  return (
    <GlassMorphGroup className="expandable" data-side={side}
      onKeyDown={event => {
        if (event.key === 'Escape' && !event.defaultPrevented && !event.nativeEvent.isComposing) {
          event.preventDefault()
          setOpen(false)
        }
      }}
    >
      <GlassMorphItem morphId="trigger" className="expandable-trigger">
        <Button variant="glass" aria-expanded={open} onPress={() => setOpen(value => !value)}>
          {open ? 'Close' : 'Actions'}
        </Button>
      </GlassMorphItem>
      <GlassMorphItem morphId="search" present={open} sourceId="trigger" keepMounted>
        <TextField aria-label="Search" placeholder="Search…" />
      </GlassMorphItem>
      <GlassMorphItem morphId="options" present={open} sourceId="trigger" keepMounted>
        <Panel label="Options">
          <TextField aria-label="Title" />
        </Panel>
      </GlassMorphItem>
    </GlassMorphGroup>
  )
}
```

```css
.expandable {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 24rem; /* Application-owned space for the largest arrangement. */
  gap: var(--lq-space-16);
}
.expandable[data-side="top"] { justify-content: flex-end; }
.expandable[data-side="top"] .expandable-trigger { order: 1; }
```

The fixed expansion envelope keeps the trigger anchored. Direction is ordinary CSS layout, independent of the material renderer. The Storybook composition additionally wires `aria-controls` to a stable content region. Choose DOM order appropriate to the application's reading and tab order; changing visual order does not change keyboard order.

### Presence and identity

- `present` defaults to `true`. Set it to `false` to start an exit. Keep `GlassMorphItem` mounted for its exit lifecycle; its children unmount after the spring settles unless `keepMounted` is set.
- `sourceId` names the peer to split from and collapse into. Use it for intentional one-to-many transitions. Surfaces split from and merge into the full peer silhouette; content fades independently, so the material does not shrink to a point during fusion. If the source is absent, geometry falls back to the nearest available surface, or the item's own center.
- `keepMounted` retains hidden children and their DOM identity, uncontrolled value, and selection. It does not preserve state if the consumer actually removes the item or changes its React key/type.
- Exiting children become `inert` and `aria-hidden` immediately. On settlement, the item becomes `hidden`. Reversing an exit retains the same nodes and current spring velocity.
- Focus inside a disappearing item moves to `returnFocusRef.current`, the source's first available control, or the group's first available control. Reopening does not steal focus. Supply a valid visible focus ref when the group has no surviving control. Actual removal of a focused `GlassMorphItem` requires consumer-managed focus.
- Kept-mounted fields retain ordinary HTML form submission and validation behavior. `hidden` and `inert` do **not** exclude a field from a form. If collapsed fields should not participate, pass `disabled={!open}` to those fields; if their values must still submit, manage hidden-field validation in the form. The engine never rewrites field values or disabled state.
- Parent Escape handlers must respect `defaultPrevented` and IME composition. A clearable field may consume Escape to clear before an enclosing disclosure handles a subsequent Escape.

Each item represents one surface. Duplicate IDs and multiple enrolled surfaces inside the same item are configuration errors. Nested groups have separate identity scopes.

### Custom surface integration

`useGlassMorphSurface(ref, tinted?)` registers a component's material host and composes its forwarded ref, including React callback-ref cleanup. `GlassMorphBoundary` around that host's children prevents implicit enrollment of nested surfaces. These are the same seams used by `Button`, `Panel`, and `GlassPrimitive`. Keep the ref target truthful; do not register a text input when its material lives on a surrounding shell.

Local glass remains until the client has measured a replacement. The group supplies the shared base material and removes only the registered surface's optical paint. Component focus outlines, labels, disabled state, validation styling, and prominent/translucent button fills remain local. Different base materials should use separate groups; per-item optical materials and tint blending along connecting necks are not supported.

## Existing CSS-driven arrangements

```tsx
import { GlassMorphGroup, GlassMorphItem } from '@liquidify/motion/react'
import { Button } from '@liquidify/react'
import '@liquidify/motion/morph.css'

<GlassMorphGroup
  transitionKey={compact}
  className="actions"
  data-compact={compact}
  spacing={16}
>
  <GlassMorphItem morphId="save" className="expanded-action">
    <Button variant="plain" onPress={save}>Save</Button>
  </GlassMorphItem>
  <GlassMorphItem morphId="share" className="expanded-action">
    <Button variant="plain" onPress={share}>Share</Button>
  </GlassMorphItem>
  <GlassMorphItem morphId="compact" className="compact-action">
    <Button variant="plain" onPress={() => setCompact(false)}>Actions</Button>
  </GlassMorphItem>
</GlassMorphGroup>
```

```css
.actions { display: flex; align-items: center; gap: var(--lq-space-8); min-height: 4rem; }
.compact-action { display: none; }
.actions[data-compact="true"] .expanded-action { display: none; }
.actions[data-compact="true"] .compact-action { display: block; }
```

CSS-driven arrangements remain supported. Change `transitionKey` with external layout changes (gap, alignment, display, etc.). Keep `morphId` and the React key stable. Use `display: none` to remove a CSS-controlled surface, not opacity alone. For animated content exit, prefer `present`: CSS hiding and actual item unmount remove the live content immediately, leaving only the decorative shape to animate. Plain buttons still work; glass variants now participate directly without double material.

- `spacing`: neck reach in measured CSS pixels, default 16. It is not the layout gap. Set 0 for shape interpolation without bridges. Layout dimensions remain CSS/token-owned.
- `material`: existing glass material (`regular`, `clear`, `frosted`). The shared surface retains backdrop frost and tint. Rectangular optical refraction is intentionally disabled because it would not follow the changing silhouette; the stock per-surface edge rim is not reproduced along internal morph boundaries.
- `animated`: defaults to true. False snaps to the target. OS reduced-motion always overrides animation and is observed live.
- `className`, standard div attributes, and children are forwarded. Landmarks and control semantics belong to the consumer; material and SVG geometry are hidden from accessibility APIs.

The engine measures registered surfaces after React layout, on `ResizeObserver` changes, and on ancestor scrolling. External CSS-only changes without a resize require `transitionKey`. It animates with the existing `@liquidify/motion` shared scheduler and stops when settled. Interrupted transitions retain positions and velocities. Four corner radii interpolate with the geometry. Icons and text translate without scaling or filtering. The renderer is split into a React registry, a DOM controller, and pure geometry functions; no per-frame React state updates or DOM clones are used.

## Scope and limits

This is intended for small control clusters and panels, not lists with hundreds of items. Bridge calculation is pairwise. Rounded rectangles/capsules connect horizontally or vertically when close and roughly aligned; arbitrary SVG shapes, elliptical corner fidelity, diagonal unions, nesting items, transformed/scaled ancestors, and scrollable groups are not supported. Nested **groups** are independently scoped.

Reserve a stable layout envelope to anchor a trigger (as the demo does). The decorative paint box follows the animated surfaces beyond the group's layout bounds, but cannot escape clipping on an ancestor. Do not add CSS transitions to item layout geometry—the spring already handles that motion. A group height or width transition can otherwise fight measurements. Initial HTML includes real controls and their individual material without motion; shared paint takes over after client measurement. No client JavaScript is required for the initial control markup or static glass.

The adaptive template uses this primitive for its bottom navigation and trailing actions. Existing navigation policy still controls minimization/hiding; mitosis does not change routes or scroll thresholds. Desktop resizing and sidebar geometry are measured, but this is not a native SwiftUI split-view transition.

See `apps/playground/src/stories/GlassMorph.stories.tsx` for separated/united/compact arrangements and `packages/@liquidify/motion/src/GlassMorphGroup.tsx` for the implementation. Tests cover geometry, interrupted springs, cleanup, reduced motion, focus recovery, and Chromium/WebKit interactions.
