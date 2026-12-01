# Reusable glass mitosis

[Open the interactive demo](http://localhost:6006/?path=/story/motion-mitosis--playground), or scroll the [adaptive layout](http://localhost:6006/?path=/story/templates-navigation-split-view--adaptive).

[Open the panels, buttons, and fields demo](http://localhost:6006/?path=/story/motion-mitosis--surfaces) for upward and downward expansion, preserved drafts, and nested surfaces.

`GlassEffectContainer` and `GlassEffectContainer.Item` are exported from `@liquidify/motion/react`. They implement a web approximation of the shared-shape approach in Apple's [GlassEffectContainer](https://developer.apple.com/documentation/swiftui/glasseffectcontainer): nearby surfaces form connecting necks, move apart, or shrink into another surface. They do not reproduce Apple's proprietary material renderer.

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
import { GlassEffectContainer } from '@liquidify/motion/react'
import { Button, Panel, TextField } from '@liquidify/react'
import '@liquidify/motion/morph.css'

function ExpandableActions({ side = 'bottom' }: { side?: 'top' | 'bottom' }) {
  const [open, setOpen] = useState(false)

  return (
    <GlassEffectContainer className="expandable" data-side={side}
      onKeyDown={event => {
        if (event.key === 'Escape' && !event.defaultPrevented && !event.nativeEvent.isComposing) {
          event.preventDefault()
          setOpen(false)
        }
      }}
    >
      <GlassEffectContainer.Item morphId="trigger" className="expandable-trigger">
        <Button aria-label={open ? 'Close' : 'Actions'} variant="glass" aria-expanded={open} onClick={() => setOpen(value => !value)}>
          {open ? 'Close' : 'Actions'}
        </Button>
      </GlassEffectContainer.Item>
      <GlassEffectContainer.Item morphId="search" present={open} sourceId="trigger" keepMounted>
        <TextField aria-label="Search" placeholder="Search…" />
      </GlassEffectContainer.Item>
      <GlassEffectContainer.Item morphId="options" present={open} sourceId="trigger" keepMounted>
        <Panel label="Options">
          <TextField aria-label="Title" />
        </Panel>
      </GlassEffectContainer.Item>
    </GlassEffectContainer>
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

- `present` defaults to `true`. Set it to `false` to start an exit. Keep `GlassEffectContainer.Item` mounted for its exit lifecycle; its children unmount after the spring settles unless `keepMounted` is set.
- `sourceId` names the peer to split from and collapse into. Use it for intentional one-to-many transitions. Surfaces split from and merge into the full peer silhouette; content fades independently, so the material does not shrink to a point during fusion. If the source is absent, geometry falls back to the nearest available surface, or the item's own center.
- `keepMounted` retains hidden children and their DOM identity, uncontrolled value, and selection. It does not preserve state if the consumer actually removes the item or changes its React key/type.
- Exiting children become `inert` and `aria-hidden` immediately. On settlement, the item becomes `hidden`. Reversing an exit retains the same nodes and current spring velocity.
- Focus inside a disappearing item moves to `returnFocusRef.current`, the source's first available control, or the group's first available control. Reopening does not steal focus. Supply a valid visible focus ref when the group has no surviving control. Actual removal of a focused `GlassEffectContainer.Item` requires consumer-managed focus.
- Kept-mounted fields retain ordinary HTML form submission and validation behavior. `hidden` and `inert` do **not** exclude a field from a form. If collapsed fields should not participate, pass `disabled={!open}` to those fields; if their values must still submit, manage hidden-field validation in the form. The engine never rewrites field values or disabled state.
- Parent Escape handlers must respect `defaultPrevented` and IME composition. A clearable field may consume Escape to clear before an enclosing disclosure handles a subsequent Escape.

Each item represents one surface. Duplicate IDs and multiple enrolled surfaces inside the same item are configuration errors. Nested groups have separate identity scopes.

### Custom surface integration

`useGlassMorphSurface(ref, tinted?)` registers a component's material host and composes its forwarded ref, including React callback-ref cleanup. `GlassMorphBoundary` around that host's children prevents implicit enrollment of nested surfaces. These are the same seams used by `Button`, `Panel`, and `GlassPrimitive`. Keep the ref target truthful; do not register a text input when its material lives on a surrounding shell.

Local glass remains until the client has measured a replacement. The group supplies the shared base material and removes only the registered surface's optical paint. Component focus outlines, labels, disabled state, validation styling, and prominent/translucent button fills remain local. Different base materials should use separate groups; per-item optical materials and tint blending along connecting necks are not supported.

## Existing CSS-driven arrangements

```tsx
import { GlassEffectContainer } from '@liquidify/motion/react'
import { Button } from '@liquidify/react'
import '@liquidify/motion/morph.css'

<GlassEffectContainer
  transitionKey={compact}
  className="actions"
  data-compact={compact}
  spacing={16}
>
  <GlassEffectContainer.Item morphId="save" className="expanded-action">
    <Button aria-label="Save" variant="plain" onClick={save}>Save</Button>
  </GlassEffectContainer.Item>
  <GlassEffectContainer.Item morphId="share" className="expanded-action">
    <Button aria-label="Share" variant="plain" onClick={share}>Share</Button>
  </GlassEffectContainer.Item>
  <GlassEffectContainer.Item morphId="compact" className="compact-action">
    <Button aria-label="Actions" variant="plain" onClick={() => setCompact(false)}>Actions</Button>
  </GlassEffectContainer.Item>
</GlassEffectContainer>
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

The adaptive template uses this primitive through `MinimizableBarRegion` for default bottom navigation and explicitly enrolled trailing actions, bottom destinations, and search. `useScrollChrome` owns scroll intent and the expanded/minimized/hidden presentation targets; the motion engine owns geometry and interrupted springs. Wide layouts stay expanded unless opted in. The sidebar remains independent and never enrolls in a bar morph group. See [the template contract](./navigation-split-views.md#scroll-minimization-contract) for callbacks, focus, custom regions, and limitations.

See `apps/playground/src/stories/GlassMorph.stories.tsx` for separated/united/compact arrangements and `packages/@liquidify/motion/src/GlassEffectContainer.tsx` for the implementation. Tests cover geometry, interrupted springs, cleanup, reduced motion, focus recovery, and Chromium/WebKit interactions.

## Expandable action buttons

[Open the configurable demo](http://localhost:6006/?path=/story/motion-mitosis--expandable-actions)
or [compare all four layouts](http://localhost:6006/?path=/story/motion-mitosis--expandable-actions-comparison).
Choose a vertical stack or horizontal row, above or below the trigger, with two
or three actions. This is a composition of existing primitives, not a new public
component. It follows the persistent-trigger interaction shown in
[Apple's Landmarks demonstration at 19:51](https://developer.apple.com/videos/play/wwdc2025/323/?time=1191).

The trigger keeps its position because the grid reserves the expanded footprint
even when the actions are hidden. Each action names `sourceId="trigger"`, so both
entry and exit use that surface. The 24px layout gap is separate from the 16px
connection distance: buttons finish separated. Adjust the layout in CSS rather
than adding CSS transitions to the engine's geometry.

Copy this component and the CSS below. Load the published component stylesheet
and morph stylesheet once at the application boundary. The component stylesheet
includes Liquidify's token and glass styles. The `Icon` custom-glyph slot supplies
the small plus/close paths; action icons come from the existing registry.

```tsx
"use client"

import { useId, useRef, useState } from "react"
import { GlassPrimitive } from "@liquidify/glass"
import { GlassEffectContainer } from "@liquidify/motion/react"
import { Button, Icon } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "@liquidify/motion/morph.css"
import "./expandable-actions.css"

interface ExpandableActionsOptions {
  side: "top" | "bottom"
  arrangement: "stack" | "row"
  actionCount: 2 | 3
}

const demoActions = [
  { id: "save", label: "Save", icon: "bookmark" },
  { id: "search", label: "Search", icon: "search" },
  { id: "confirm", label: "Confirm", icon: "checkmark" },
] as const

export function ExpandableActionButtons({ side, arrangement, actionCount }: ExpandableActionsOptions) {
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState({ label: "", count: 0 })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const contentId = useId()
  const actions = (
    <div id={contentId} className="lq-expandable-actions-content">
      {demoActions.slice(0, actionCount).map((action) => (
        <GlassEffectContainer.Item
          key={action.id}
          morphId={action.id}
          sourceId="trigger"
          returnFocusRef={triggerRef}
          present={open}
          keepMounted
        >
          <Button
            variant="glass"
            size="large"
            aria-label={action.label}
            onClick={() => {
              setSelection((previous) => ({ label: action.label, count: previous.count + 1 }))
              setOpen(false)
              triggerRef.current?.focus({ preventScroll: true })
            }}
          >
            <Icon name={action.icon} />
          </Button>
        </GlassEffectContainer.Item>
      ))}
    </div>
  )
  return (
    <div className="lq-expandable-actions-example">
      <GlassEffectContainer
        materialComponent={GlassPrimitive}
        spacing={16}
        transitionKey={`${side}-${arrangement}-${actionCount}`}
        className="lq-expandable-actions"
        data-side={side}
        data-arrangement={arrangement}
        data-count={actionCount}
        role="group"
        aria-label={`${side} ${arrangement} actions`}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing && open) {
            event.preventDefault()
            setOpen(false)
            triggerRef.current?.focus({ preventScroll: true })
          }
        }}
      >
        {side === "top" && actions}
        <GlassEffectContainer.Item morphId="trigger" className="lq-expandable-actions-trigger">
          <Button
            ref={triggerRef}
            variant="glass"
            size="large"
            aria-label={open ? "Close actions" : "Expand actions"}
            aria-expanded={open}
            aria-controls={contentId}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon
              name={open ? "xmark" : "plus"}
              glyph={
                <path
                  d={open ? "M6 6l12 12M18 6 6 18" : "M12 5v14M5 12h14"}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              }
            />
          </Button>
        </GlassEffectContainer.Item>
        {side === "bottom" && actions}
      </GlassEffectContainer>
      <p role="status" aria-live="polite" aria-atomic="true" className="lq-expandable-actions-status">
        {selection.count
          ? `${selection.label} selected · ${selection.count} ${selection.count === 1 ? "action" : "actions"}`
          : "Choose an action."}
      </p>
    </div>
  )
}
```

```tsx
<ExpandableActionButtons side="top" arrangement="stack" actionCount={3} />
<ExpandableActionButtons side="bottom" arrangement="row" actionCount={2} />
```

Save the following as `expandable-actions.css`:

```css
.lq-expandable-actions-example {
  display: grid;
  justify-items: center;
  gap: var(--lq-space-24);
}
.lq-expandable-actions {
  --action-size: var(--lq-space-48);
  --action-gap: var(--lq-space-24);
  --action-count: 3;
  --actions-extent: calc(var(--action-count) * var(--action-size) + (var(--action-count) - 1) * var(--action-gap));
  --actions-height: var(--actions-extent);
  display: grid;
  justify-items: center;
  grid-template-rows: var(--actions-height) var(--action-size);
  gap: var(--action-gap);
}
.lq-expandable-actions[data-count="2"] {
  --action-count: 2;
}
.lq-expandable-actions[data-arrangement="row"] {
  --actions-height: var(--action-size);
}
.lq-expandable-actions[data-side="bottom"] {
  grid-template-rows: var(--action-size) var(--actions-height);
}
.lq-expandable-actions-content {
  position: relative;
  display: grid;
  grid-template-rows: repeat(var(--action-count), var(--action-size));
  grid-template-columns: var(--action-size);
  gap: var(--action-gap);
  block-size: var(--actions-height);
}
.lq-expandable-actions[data-arrangement="row"] .lq-expandable-actions-content {
  grid-template-rows: var(--action-size);
  grid-template-columns: repeat(var(--action-count), var(--action-size));
}
.lq-expandable-actions .lq-glass-morph-item,
.lq-expandable-actions .lq-button {
  inline-size: var(--action-size);
  block-size: var(--action-size);
}
.lq-expandable-actions .lq-button {
  padding: 0;
  border-radius: 50%;
}
.lq-expandable-actions-status {
  margin: 0;
  text-align: center;
}
```

### Interaction contract

- Opening retains focus on the trigger. DOM order follows the visual order:
  upward actions precede the trigger, downward actions follow it. Use Tab and
  Shift+Tab for navigation (Option+Tab in Safari when required by its keyboard
  navigation settings). These are ordinary buttons, not menu items.
- Selecting an action updates the demo's polite status message, collapses the
  actions, and returns focus to the trigger. Replace that demo state update with
  the application's action; the recipe does not perform external operations.
- The trigger and Escape close the disclosure; outside clicks leave it open.
  Escape respects an already-handled event and IME composition. Every instance
  has a unique controlled-region ID and independent state.
- `present` keeps the exit lifecycle alive; `keepMounted` preserves control
  identity. Exiting actions immediately become inert and hidden from accessibility
  navigation. Rapid reversals retain the current motion, and reduced motion
  settles immediately through the existing engine.

The row example uses source-based geometry interpolation, including diagonal
travel for outer buttons. The current engine only connects nearby, roughly
aligned horizontal or vertical shapes; it does not guarantee a diagonal neck
between every outer action and the trigger. The existing shared material also
retains the refraction and edge-rim limits described above. These demos improve
interaction coverage without changing that renderer or claiming native visual
parity. Keep the reserved area inside its parent's visible bounds: ancestor
clipping still clips the effect.
