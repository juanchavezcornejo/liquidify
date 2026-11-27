# ControlGroup

## Purpose

Group related independent actions in one capsule, the React adaptation of
SwiftUI `ControlGroup`. Reuse existing `Button` components and their activation
contract. This is a momentary action group; selection belongs to SegmentedControl.
Sources: https://developer.apple.com/documentation/swiftui/controlgroup and
https://developer.apple.com/documentation/swiftui/automaticcontrolgroupstyle.

## Anatomy

A native fieldset is the semantic root and ref target. An optional visible
label above the action row names the fieldset via aria-labelledby. TextLabel
provides the library typography seam. The row owns one useGlass capsule;
Buttons inherit the plain variant so they do not paint separate glass surfaces.
No moving indicator or group-level focus stop. Context reaches Buttons through
fragments and consumer wrappers without cloning elements or replacing refs.

## Variants

One horizontal capsule presentation. Native toolbar/menu adaptation is deferred.
`separators` defaults to true and can hide the decorative action dividers.
`prominent` defaults to false; true uses Button's prominent tint and foreground
tokens, with hover enlargement and a successful-activation pop on the whole pill.
Reduced motion disables enlargement. Disabled or cancelled actions do not pop.
The full LIQUID_COLORS palette is shared with Button. Individual focus outlines
retain the action tint, including gray and explicit child tint overrides.
Group disabling desaturates prominent fill and dims the whole material with
Button's disabled-opacity token exactly once; individually disabled actions
retain Button's own dimming.
Compose Icon through Button children, leadingIcon, or trailingIcon; icon-only
actions use Button aria-label. The subpath includes Icon's stylesheet.
Child Button variants can be explicitly overridden; use the inherited plain
variant for a continuous pill. No group variant prop promises unimplemented styles.

### Narrow placement

Each capsule remains one horizontal row. It does not automatically collapse
actions into a menu or move individual segments onto another row. The number of
actions that fit depends on their labels, size, text enlargement and available
inline space; `max-inline-size: 100%` on the fieldset does not guarantee that its
action row will fit. Check the full group with translated labels and larger text.

Keep each group to the related actions that fit its placement. For additional
sets of actions, place separately named groups in a caller-owned wrapping row.
The row wraps whole capsules while preserving each group's independent actions,
native Tab order and focus outlines:

```tsx
import { Button, ControlGroup } from "@liquidify/react"
import "@liquidify/react/styles.css"

<div className="editor-actions">
  <ControlGroup aria-label="History">
    <Button aria-label="Undo" onClick={undo}>Undo</Button>
    <Button aria-label="Redo" onClick={redo}>Redo</Button>
  </ControlGroup>
  <ControlGroup aria-label="Clipboard">
    <Button aria-label="Copy" onClick={copy}>Copy</Button>
    <Button aria-label="Paste" onClick={paste}>Paste</Button>
  </ControlGroup>
</div>
```

```css
.editor-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--lq-space-12);
  min-inline-size: 0;
}
```

If one group still cannot fit, use a different caller presentation such as
individual actions in a vertical layout or an explicitly designed menu. Do not
hide overflowing actions with `overflow: hidden` or clip keyboard focus rings.
The `NarrowPlacement` Storybook example demonstrates four actions split into two
groups; each action remains reachable when the second capsule wraps at 320px.

### SwiftUI → React prop map

| SwiftUI | React | Notes |
| --- | --- | --- |
| `init(content:)` | `children` | Existing Buttons; arbitrary native form controls retain native semantics. |
| `init(content:label:)`, `init(_:content:)` | `label`, `labelProps` | Optional visible ReactNode label; string/number typography through TextLabel. |
| `.labelsHidden()` | `aria-label` / `aria-labelledby` | Omit visible label and supply an accessible name. Explicit ARIA naming wins. |
| `.controlSize(_:)` | `size` | Inherited SizedControlProps; small, regular, large; regular default. |
| `.tint(_:)` | `tint` | Inherited TintableControlProps, defaults to child/system accent. |
| `.disabled(_:)` | `disabled` | Native fieldset plus Button context, ancestor disabled always wins. |
| `.buttonStyle(.glassProminent)` inspiration | `prominent` | Explicit group extension; shared tinted material and Button motion tokens, not a SwiftUI ControlGroup modifier. |
| Web presentation | `separators` | Optional decorative dividers; does not change action semantics. |
| Child `Button(action:)` | Child `Button onClick` | Existing API charter; no group activation callback. |
| Web composition | `className`, `ref`, `aria-describedby` | Ref targets HTMLFieldSetElement. No asChild. |

## States

| State | Behavior |
| --- | --- |
| idle | Independent actions, no selection. |
| hover | The hovered button responds; prominent groups also enlarge the shared capsule unless reduced motion is requested. |
| pressed | Only the activated button fires its callback; successful prominent actions also pop the shared capsule unless reduced motion is requested. |
| focused | Each enabled button receives its own visible keyboard focus ring. |
| disabled | Group disabled suppresses every descendant Button including asChild links. |

| From | Event | To |
| --- | --- | --- |
| idle | Pointer enters / keyboard Tab | hover / focused |
| hover | Pointer down / leave | pressed / idle |
| focused | Enter or Space / blur | pressed / idle |
| pressed | Release / cancellation | hover or focused / idle; child owns activation |
| any | disabled true | disabled |
| disabled | disabled false | idle; individually disabled children stay disabled |

## Sizes

`ControlGroupSize = Extract<Size, "small" | "regular" | "large">`.
`ControlGroupProps extends SizedControlProps<HTMLFieldSetElement>` and
`TintableControlProps<HTMLFieldSetElement>`. Regular default. Button owns geometry:

| Size | Button minimum height | Typography |
| --- | --- | --- |
| small | --lq-space-32 | callout |
| regular | --lq-space-40 | body |
| large | --lq-space-48 | title3 |

Explicit child size/tint override group defaults. Nested groups inherit size/tint;
an enabled inner group cannot undo an outer disabled group.

## Interaction

Stateless composition: no controlled triad or onChange. Native Tab/Shift+Tab
visits enabled controls; Enter/Space activate the focused Button. Preserve
onClick cancellation, loading suppression, native semantics, and refs from Button.
Disabled fieldset also disables native form descendants. Custom non-form controls
must own their disabled semantics; Button asChild is integrated via context.
The fieldset exposes `data-disabled="true"` whenever its effective disabled state
is true, including disabled ancestry; the styling hook is absent when enabled.

## Accessibility

Implicit fieldset group role; no toolbar, radiogroup, selected state, or roving
focus. Visible label names the root unless explicit aria-label or aria-labelledby
is supplied. Non-rendering labels create no dangling label references. Each
icon-only child needs its own accessible name. Label content is descriptive.
Focus rings remain outside the capsule without clipping. Forced colors retains
the surface boundary, separators, and system Highlight focus indicators.

## Tokens

Unitless zero resets fieldset geometry; --lq-space-8 spaces the label and row;
--lq-space-1 supplies dividers and forced-color border; --lq-radius-pill shapes
the shared surface; --lq-color-separator supplies dividers. The glass engine
owns material and accessibility fallbacks. Child Button tokens own size, tint,
press response and touch targets. No moving-thumb padding contract applies.

## Platforms

Web capsule adapts Apple's momentary grouping, without claiming simulator pixel
parity. Apple styles vary by platform and placement. Test Chromium, WebKit and
Firefox, light/dark, reduced motion, forced colors, and narrow viewports.

| Platform | sm | md | lg | xl | 2xl |
| --- | --- | --- | --- | --- | --- |
| macOS | geometry | geometry | geometry | geometry | geometry |
| iOS | geometry | geometry | geometry | geometry | geometry |
| iPadOS | geometry | geometry | geometry | geometry | geometry |

Geometry assertions use the platform token data attribute and 640/768/1024/1280/1536
viewport widths. These are web platform modes, not native-device parity claims.

## Acceptance criteria

- Two existing Buttons share one visible glass capsule and activate independently.
- Group size/tint reach wrapped children; explicit child overrides win.
- Disabled inheritance is monotonic, updates on rerender and covers asChild links.
- The root disabled styling hook follows the same effective state as native disabling.
- The narrow-placement recipe keeps four actions reachable as two wrapping groups.
- Label naming, typed refs, no selection state and native focus order pass tests.
- Unit axe, browser interaction, geometry, focus and screenshots pass.
- Root and subpath exports, generated CSS, API snapshot, typecheck and build pass.

## Out of scope

Toolbar overflow, menus, navigation/palette styles, multi-selection, automatic
restyling of arbitrary third-party controls, responsive collapsing, simulator
capture, and custom group styles. Native controls do not inherit Button size/tint.
