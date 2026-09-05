# Reusable glass mitosis

[Open the interactive demo](http://localhost:6006/?path=/story/glass-mitosis--playground), or scroll the [adaptive layout](http://localhost:6006/?path=/story/templates-adaptive-app-layout--adaptive).

`GlassMorphGroup` and `GlassMorphItem` are exported from `@liquidify/glass`. They implement a web approximation of the shared-shape approach in Apple's [GlassEffectContainer](https://developer.apple.com/documentation/swiftui/glasseffectcontainer): nearby surfaces form connecting necks, move apart, or shrink into another surface. They do not reproduce Apple's proprietary material renderer.

```tsx
import { GlassMorphGroup, GlassMorphItem } from '@liquidify/glass'
import { Button } from '@liquidify/react'
import '@liquidify/glass/glass.css'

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

CSS owns placement and visibility. Change `transitionKey` with layout changes (gap, alignment, display, etc.). Keep `morphId` stable and unique within the group; the React key should also remain stable. Use `display: none` or unmount an item to remove its surface, not opacity alone. Keeping controls mounted preserves their local state. Use plain controls: the group supplies the material, so nested glass controls would double the material.

- `spacing`: neck reach in measured CSS pixels, default 16. It is not the layout gap. Set 0 for shape interpolation without bridges. Layout dimensions remain CSS/token-owned.
- `material`: existing glass material (`regular`, `clear`, `frosted`). The shared surface retains backdrop frost and tint. Rectangular optical refraction is intentionally disabled because it would not follow the changing silhouette; the stock per-surface edge rim is not reproduced along internal morph boundaries.
- `animated`: defaults to true. False snaps to the target. OS reduced-motion always overrides animation and is observed live.
- `className`, standard div attributes, and children are forwarded. Landmarks and control semantics belong to the consumer; material and SVG geometry are hidden from accessibility APIs.

The engine measures after React layout and on `ResizeObserver` changes, animates with the existing `@liquidify/motion` shared scheduler, and stops when settled. Interrupted transitions retain their current positions and velocities. Icons and text translate without scaling or filtering. Focus moves to the first available control when a still-mounted focused item becomes hidden. If you unmount a focused control or need a specific destination, manage focus in the consumer.

## Scope and limits

This is intended for small control clusters, not lists with hundreds of items. Bridge calculation is pairwise. Rounded rectangles/capsules connect horizontally or vertically when close and roughly aligned; arbitrary SVG shapes, diagonal unions, nesting items, transformed/scaled ancestors, and scrollable groups are not supported. Nested **groups** are independently scoped.

Reserve a stable group box large enough for both arrangements (as the demo does); the material cannot paint beyond its host box. Do not add CSS transitions to item layout geometry—the spring already handles that motion. A group height or width transition can otherwise fight measurements. Initial HTML includes real controls without motion; the shared material appears after client measurement. If client JavaScript is unavailable, controls remain usable without the decorative glass.

The adaptive template uses this primitive for its bottom navigation and trailing actions. Existing navigation policy still controls minimization/hiding; mitosis does not change routes or scroll thresholds. Desktop resizing and sidebar geometry are measured, but this is not a native SwiftUI split-view transition.

See `apps/playground/src/stories/GlassMorph.stories.tsx` for separated/united/compact arrangements and `packages/@liquidify/glass/src/GlassMorphGroup.tsx` for the implementation. Tests cover geometry, interrupted springs, cleanup, reduced motion, focus recovery, and Chromium/WebKit interactions.
