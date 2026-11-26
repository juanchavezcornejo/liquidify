# Adaptive layout composition

The layout owns placement and presentation. Your application owns navigation,
selection, field values, action handlers, persistence, and coordination between
controls. The same controller powers the supplied shell and custom shells.

## Imports and defaults

```tsx
import { NavigationSplitView, Button, TextField } from "@liquidify/react"
import "@liquidify/react/styles.css"

export function Workspace() {
  return (
    <NavigationSplitView
      title="Workspace"
      topBar={{ center: <TextField aria-label="Search" /> }}
      bottomBar={{ end: <Button aria-label="Done" onClick={() => console.log("Done")}>Done</Button> }}
    >
      <p>Your content</p>
    </NavigationSplitView>
  )
}
```

Bars stay expanded by default. SwiftUI's automatic tab-bar behavior on iOS and
iPadOS does not minimize; downward-scroll minimization is explicit. The shell's
48rem container breakpoint is a web adaptation. A supplied sidebar/navigation
gets a standard sidebar toggle; `value` binds the expanded visibility (`automatic`, `all`, `doubleColumn`, or `detailOnly`).
Sources: [Apple tab-bar defaults](https://developer.apple.com/documentation/swiftui/tabbarminimizebehavior/automatic)
and [sidebar visibility](https://developer.apple.com/documentation/swiftui/navigationsplitviewvisibility).

Root imports use the aggregate stylesheet. Dedicated subpaths are also available:
`@liquidify/react/navigation-split-view`, `/app-bar`, `/bar-layout`,
`/minimizable-bar-region`, and `/expandable-bar-region`. JavaScript entries do
not automatically load their emitted CSS. Keep the aggregate stylesheet when
mixing components, or use BarLayout's explicit scoped stylesheet:

```tsx
import { BarLayout } from "@liquidify/react/bar-layout"
import "@liquidify/react/bar-layout/styles.css"
```

The scoped stylesheet includes BarLayout's shared styling dependencies. It is
an alternative to the aggregate stylesheet, not an additional required import.
Use one version of the packages. Mixed root/subpath composition shares the same
context identity, and JavaScript imports remain usable in plain Node rendering.

## Slots and independent state

`topBar` and `bottomBar` accept `start`, `center`, `end`, and `sidebar` slots, plus
`gap`, `shouldGrow`, and `shouldShrink`. The bar's `sidebar` slot is its full-width
secondary row, distinct from the application's sidebar. Slots accept React
content or a render function receiving the controller (null in standalone
BarLayout). Wrap hooks in a component, not a slot render function.

- Undefined retains default shell content; null clears it. Set `topBar={null}`
  or `bottomBar={null}` to omit an entire bar. Navigation is optional.
- Each bar accepts `state`, `defaultState`, `onStateChange(next, details)`,
  `scrollBehavior`, `suspended`, `wide`, and `resetKey`.
- States are `expanded`, `minimized`, and `hidden`. Policies are `pinned`,
  `minimize`, and `hide`. A bar override wins over the shell's policy.
- `value`, `defaultValue`, and `onChange` control expanded column visibility.
  Resizing does not overwrite the saved preference.
- `sidebar` and `children` create two columns; `content` adds the middle column.
  Compact mode defaults to a stack, with independent `preferredCompactColumn`,
  `defaultPreferredCompactColumn`, and `onPreferredCompactColumnChange`.
- `compactPresentation="modal"` opts into the web overlay recipe, controlled by
  `compactOpen`, `defaultCompactOpen`, and `onCompactOpenChange`.
- `sidebarToggle` accepts a render function for a custom control, or null to
  remove the default. The controller exposes `setSidebarOpen(open)`.
- `contentProps`, bar `props`, `sidebarProps`, and `sidebarContentProps` expose
  native handlers, refs, and accessible naming. Root props target the shell div.
  `children` render inside the owned main landmark; do not nest another main.

Use the existing controlled/uncontrolled React convention: defaults seed state
once, controlled props are authoritative, and changing modes after mount is
unsupported. `onStateChange` and `onChange` report distinct change
requests; ignoring a controlled request keeps the current presentation.

`onPresentationChange({ target, previous, current, reason })` observes committed
changes, including parent updates. `target` is top, bottom, or sidebar. Reasons
are scroll, expand, focus, navigation, configuration, resize, programmatic,
toggle, or controlled. Controlled prop commits use the controlled reason; request callbacks retain the originating reason. Callbacks describe presentation targets, not spring
settlement. Initial rendering and same-value requests emit no change callback.

```tsx
<NavigationSplitView
  topBar={{ scrollBehavior: "pinned", end: <MyPrimaryAction /> }}
  bottomBar={{
    scrollBehavior: "minimize",
    center: <MinimizableBarRegion expandLabel="Restore draft" grow items={[
      { id: "draft", content: <TextField aria-label="Draft" /> },
    ]} />,
  }}
>
  <MyContent />
</NavigationSplitView>
```

Minimization requires an explicit visible region. Wide layouts stay expanded
unless that bar sets `wide`. Route/content changes can set `resetKey` to request
restoration. Keep an essential control outside a minimizable region.

## Interaction registration and disclosure

`useAdaptiveLayoutInteraction({ active, target })` suspends automatic presentation
while editing or showing a caller-owned overlay. Target is top, bottom, or both;
it defaults to the containing AppBar, or both outside a bar. Multiple active
registrations are independent and automatically clean up. React portals preserve
context, so an editor can register directly. Set a bar's `suspended` prop when
its owning application already has that state.

The layout does not scan arbitrary `aria-expanded` controls or intercept their
press/change events. Built-in protection for focused bar controls, pointers,
and IME composition remains. Keyboard Tab restores hidden bars before entering
them. Explicit controlled concealment hands focus to the scroll surface.

`ExpandableBarRegion` owns only disclosure. It supports `open`, `defaultOpen`,
`onOpenChange`, side top/bottom, arrangement stack/row, `closeOnEscape` (true),
and `onCloseAutoFocus` (cancellable). Groups are independent unless your parent
coordinates their state. Child activation never automatically closes a group.

```tsx
<ExpandableBarRegion label="Actions" side="top" items={[
  { id: "toggle", content: <Button aria-label="Toggle saved" onClick={toggleSaved}>Toggle saved</Button> },
  { id: "finish", content: ({ close }) => <Button aria-label="Done" onClick={() => {
    finishEditing()
    close()
  }}>Done</Button> },
]} />
```

A custom `trigger` receives `AdaptiveRegionTriggerProps`, including the ref,
ARIA attributes, and Button `onClick`. Spread them onto a real Button; compose
refs if you also need your own. The disclosure's trigger renderer additionally
receives `{ open, close, toggle }`. A nested control can consume Escape with
`preventDefault()`; otherwise Escape closes only this disclosure. Default focus
return happens after committed closure when focus was within the region.
Prevent `onCloseAutoFocus` when your action moves focus elsewhere.

`MinimizableBarRegion` defaults to following its containing bar. Set
`mode="independent"` for `minimized/defaultMinimized/onMinimizedChange`; supplying
a controlled minimized value or a default also selects independent state.
Outside a provider the region is independently usable. In a custom headless header or footer, set `placement="top"` or `placement="bottom"` to select the bar without requiring AppBar. `trigger` customizes its
restore Button; `onExpandAutoFocus` can cancel its selected/first-control focus
handoff. Independent expansion never changes another region.

Both regions retain child DOM and uncontrolled drafts. Concealed items are inert.
Retained fields still participate in HTML forms; disabled/validation policy
belongs to the app. Each morph item needs one registered surface: Button,
TextField, ControlGroup, Panel, or GlassPrimitive. Arbitrary custom content can
use a GlassPrimitive wrapper. Plain layout slots have no such restriction.

## A custom shell

```tsx
import { useRef } from "react"
import {
  AppBar, AdaptiveLayoutProvider, Button, useNavigationSplitView,
} from "@liquidify/react"

export function CustomShell() {
  const rootRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLElement>(null)
  const layout = useNavigationSplitView({
    rootRef, scrollRef, bottomBar: { scrollBehavior: "hide" },
  })
  return (
    <AdaptiveLayoutProvider controller={layout}>
      <section {...layout.getRootProps({ className: "my-shell" })}>
        <main {...layout.getScrollProps({ className: "my-scroll", "aria-label": "Workspace" })}>
          <p>Your content</p>
        </main>
        <AppBar {...layout.getBarProps("bottom")} placement="bottom"
          className="my-bottom-bar"
          hidden={layout.bottomBarState === "hidden"}
          slots={{ center: <Button aria-label="My action">My action</Button> }} />
      </section>
    </AdaptiveLayoutProvider>
  )
}
```

Supply your shell's CSS, a constrained scroll height, and bar positioning.
Prop getters compose caller handlers/refs with controller behavior; pass your
handlers into them rather than replacing their output. Preventing a cancellable
event suppresses its optional layout response. `getSidebarProps` binds the
collapsible panel, with custom toggles outside it. `useAdaptiveLayoutContext`
returns the generic bar controller inside the provider and null outside it.
`useNavigationSplitViewContext` returns the richer split-view controller for
nested column content and null outside a NavigationSplitView controller.

The headless controller measures the supplied root and listens through the
supplied element's React scroll handler. Root and scroll refs identify stable
mounted elements; remount the controller when replacing those elements.
Nested scroll events are ignored. Window scrolling and virtualizer-specific
adapters are not provided. Presentation styles and animation belong to the
custom shell; the hook does not inject CSS or create glass surfaces.

## Examples and migration

Storybook's **Templates / Navigation split view** includes Reusable stories for
defaults, independent bars, independent groups, controlled sidebar, portaled
editing, and a headless custom shell. Existing ReadingLibrary stories preserve
their IDs, actions, and explicit minimization policy.

The playground `NavigationSplitView` adapter retains `minimize` and the legacy
`onScrollHide`, `onScrollShow`, and `onScrollStateChange` callbacks. These observe
the bottom bar's committed transitions. For new apps, import the public shell
and configure each bar directly. ReadingLibrary's close-after-action and
single-open-group rules are intentionally implemented in its own recipe.
