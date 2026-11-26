# Adaptive Apple-style app layouts

NavigationSplitView and its bar/region primitives now ship in `@liquidify/react`.
The library defaults to pinned bars; the existing ReadingLibrary stories explicitly
select minimization. See [the public composition guide](./adaptive-layout-api.md) for
controlled state, independent interactions, custom shells, and package imports.

The sections below describe the ReadingLibrary recipe, including its optional
application policies. They are not mandatory behavior of the exported layout.

The working examples are in Storybook under **Templates / Navigation split view**. Start the playground with `pnpm --filter @liquidify/playground dev`, then open:

- [Adaptive](http://localhost:6006/?path=/story/templates-navigation-split-view--adaptive): mobile navigation morphs into a destination capsule and secondary actions into an expansion button. Upward scrolling or activating a compact control restores the regions. Wide layouts stay expanded by default.
- [Scroll minimize](http://localhost:6006/?path=/story/templates-navigation-split-view--scroll-minimize): the same behavior with presentation-state and callback counts.
- [Minimize custom regions](http://localhost:6006/?path=/story/templates-navigation-split-view--minimize-custom-regions): an uncontrolled search draft survives minimization; controls exercise configuration, route, and short-content changes.
- [Immersive](http://localhost:6006/?path=/story/templates-navigation-split-view--immersive): top controls slide up and bottom controls slide down. An open sidebar and its controls stay intact; a collapsed sidebar's toggle slides with the top controls. Upward scrolling, bar focus, or reaching the bottom restores hidden bars.
- [Always visible](http://localhost:6006/?path=/story/templates-navigation-split-view--always-visible): mobile controls remain present.

Resize the preview to compare compact and wide layouts. Each uses the same content and navigation state. Search, reversing the collection, opening a book, saving it, switching destinations, and toggling the desktop sidebar work. The books and excerpt are fictional demo content; saved state lasts for the mounted session.

## Which pattern to use

| Application | Compact layout | Wide layout |
| --- | --- | --- |
| Library, music, browsing | Floating tab destinations; optional minimization; content beneath controls | Persistent sidebar, content, top toolbar |
| Mail, notes, files | Navigation stack with back action | Sidebar, independently scrollable content list, detail pane |
| Reader, photo viewer, map | Edge-to-edge content with optional hiding of actions | Large content canvas with grouped corner actions; optional inspector |
| Settings or a short form | Stable navigation and visible completion action | Sidebar or grouped content with stable toolbar |

The ReadingLibrary recipe demonstrates the first pattern, plus a reader and an optional immersive policy. The public NavigationSplitView also supports sidebar/content/detail columns and compact stack navigation; an inspector remains outside this recipe.

## Apple guidance and the web translation

[Apple's materials guidance](https://developer.apple.com/design/human-interface-guidelines/materials) places Liquid Glass in the functional layer above content. Accordingly, navigation and actions use glass; book covers and article text occupy the content layer. The mobile scroll surface fills `100dvh`, with overlay controls and endpoint padding so the first and last items can be reached without obstruction.

[Apple's tab bar guidance](https://developer.apple.com/design/human-interface-guidelines/tab-bars) describes a recoverable minimized navigation state. This template uses a compact, labeled destination affordance. SwiftUI's scroll-direction tab minimization applies to iPhone; the template's 48rem container breakpoint is a web adaptation. Full hiding is an explicit immersive policy and also works on desktop.

[Apple's toolbars guidance](https://developer.apple.com/design/human-interface-guidelines/toolbars) groups related actions and separates navigation from primary actions. The template provides distinct leading and trailing slots. Its desktop header is a placement region for controls; it does not paint an additional full-width glass panel behind glass buttons.

[Apple's sidebar guidance](https://developer.apple.com/design/human-interface-guidelines/sidebars) supports sidebars for app destinations and split views for deeper hierarchies. The template switches between separately mounted mobile navigation and desktop sidebar representations at a container width of 48rem. Selection belongs to the consumer and is shared between them. This is a web layout threshold chosen for available space, not an Apple device or size-class specification.

## How established libraries inform the architecture

[Mantine AppShell](https://mantine.dev/core/app-shell/) separates the header, navbar, main region, and aside, with explicit offsets and responsive collapse. This template similarly gives layout ownership to one component and content ownership to its consumer. Mobile navigation overlays the canvas; the desktop sidebar reserves horizontal space.

[MUI Drawer](https://mui.com/material-ui/react-drawer/#responsive-drawer) distinguishes temporary navigation on small screens from permanent navigation on wider screens. The same adaptive principle applies here, with an Apple-style bottom navigation surface in the compact layout. Neither library's visual language is imported.

## Reusing the template

Import `NavigationSplitView` from `@liquidify/react` and load
`@liquidify/react/styles.css`. The playground file is a compatibility adapter for
legacy scroll callbacks and the `minimize` options object. `ReadingLibrary.tsx`
and its CSS are application examples only. No layout source copying is required.

```tsx
<NavigationSplitView
  compactPresentation="modal"
  appName="My library"
  title="Collection"
  navigation={<MyDestinationLinks />}
  leading={<BackAction />}
  actions={<CollectionActions />}
  sidebarFooter={<AccountSummary />}
  scrollBehavior="minimize"
>
  <CollectionContent />
</NavigationSplitView>
```

The consumer controls selection and routing. Destination controls use `lq-adaptive-destination` and `aria-current="page"` for the active route. In a routed app, use real links, for example Liquidify `Button asChild` around a router link. Keep destinations few enough to fit the compact bar; place secondary destinations elsewhere. The layout owns the main landmark, so children must not contain another `main`.

Load Liquidify's tokens, glass CSS, React CSS, and providers as in the playground. `MinimizableBarRegion` imports `@liquidify/motion/morph.css`. Supply real `Button` controls with `variant="glass"` and use `leadingIcon` for icon-only controls. Explicit morph regions transfer optical paint to a shared material while preserving component sizing, typography, tint and focus styling. Other controls remain standalone. Template CSS owns placement and spacing, not component internals.

## Scroll minimization contract

The ReadingLibrary adapter defaults to `minimize`; the exported shell defaults to `pinned`. Presentation targets are `expanded`, `minimized`, and `hidden`; `data-scroll-state` exposes the target, not animation completion. The legacy `data-collapsed` attribute represents hidden bars only. `data-scroll-layout` reports the measured compact/wide container layout.

- Downward travel exceeding 48 CSS pixels minimizes eligible regions; upward travel exceeding 16 restores them. The top 32 pixels always restore. These are Liquidify thresholds, not measured Apple constants. Rubber-band overscroll is clamped and zero deltas don't discard accumulated travel.
- Minimized controls remain at the bottom until reverse scrolling, explicit expansion, or another restoration trigger. Unlike `hide`, minimize does not automatically expand at the bottom.
- `minimize.navigation = { label, icon }` identifies the top-level destination independently of the detail title. Without metadata the compact label is “Navigation”. `showCompactNavigation={false}` keeps the default navigation expanded; it does not hide navigation or disable other explicit regions.
- `minimize.disabled` suspends minimization and restores expanded controls. Use it for editing and caller-owned overlays, especially portals. Focused bar controls, active bar pointers, and IME composition suspend the associated bar policy and clear accumulated travel. Disclosures and portaled editors explicitly register through `useAdaptiveLayoutInteraction`; arbitrary `aria-expanded` attributes are not interpreted.
- `minimize.resetKey` restores on a route/content change without requiring a scroll event. Policy changes, crossing the layout breakpoint, and content becoming too short to scroll also restore. Set `minimize.wide` to explicitly opt wide layouts into this web behavior.
- Sidebar visibility belongs exclusively to its toggle. The open panel and controls never participate in scroll minimization.
- `onScrollHide` fires only on entering hidden; `onScrollShow` only on leaving hidden. Neither fires for minimize. `onScrollStateChange({ previous, current, reason })` fires once per changed target. Reasons are `scroll`, `expand`, `focus`, `navigation`, `configuration`, and `resize`. It is not a spring-settlement callback.

Custom top/bottom slots remain opaque React content. Opt a region into minimization by composing `MinimizableBarRegion` inside that slot:

```tsx
import { Button, Icon } from "@liquidify/react"
import { MinimizableBarRegion } from "./MinimizableBarRegion"

const actions = (
  <MinimizableBarRegion
    expandLabel="Expand actions"
    compactIcon={<Icon name="square-grid-2x2" />}
    items={[
      { id: "search", content: <Button aria-label="Search" variant="glass" onClick={openSearch}>Search</Button> },
      { id: "sort", content: <Button aria-label="Sort" variant="glass" onClick={sort}>Sort</Button> },
    ]}
  />
)
```

Each `items` entry has a stable ID and exactly one registered surface: a Button, TextField, ControlGroup, Panel, or GlassPrimitive. Use a single shell item for an existing navigation capsule. Independent controls use separate entries. Optional `compactLabel` adds visible text; otherwise the icon and `expandLabel` identify the compact control. `grow` lets a field or shell fill its slot. The region must fit the available bar space; it is designed for small clusters, not arbitrary overflowing lists.

All item wrappers and their subtrees remain mounted across transitions. Exiting controls become inert and inaccessible immediately, and hidden after settlement. Explicit expansion recovers focus to the selected destination or first available control when the trigger held focus. Merely scrolling to expand does not move focus. Hidden retained fields still participate in ordinary HTML forms; callers own disabled state and validation policy.

Each region reserves its expanded layout envelope to keep its anchor stable. The material contracts within that envelope; content padding and scroll height do not animate. Neck reach follows the actual layout gap so separate controls don't join at rest. The existing motion scheduler retains velocity on reversal, stops at settlement, and snaps under Reduce Motion. No additional animation runtime is used. Nearby controls in a region share glass; top, bottom, and sidebar never form one full-screen morph group.

Declared morph side regions reserve their measured width instead of using the ordinary side-slot scrolling cap. At container widths up to 27rem, a dense three-slot bottom bar with morph regions places its center on a second row so a search field retains editable space. The expanded and minimized states use the same row layout; this template-specific rule does not change standalone `BarLayout`.

Apple's [custom glass APIs](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views) inform the geometry model. Its newer [toolbar minimization](https://developer.apple.com/documentation/swiftui/toolbarminimizationbehavior) APIs are marked iOS 27 beta at implementation time. Our top-action compaction is an explicit composition, not a reproduction of native navigation-bar internals. Native optics, exact timing, and continuous gesture scrubbing are not claimed.

## Behavior and fidelity boundaries

### Optional bar regions

Set `visualDebug` on `NavigationSplitView` or standalone `BarLayout` to show red dotted outlines on the root and all descendant elements. It defaults to `false`. Outlines preserve layout sizes and animation measurements. Both Storybook examples expose the toggle and a **Visual debug** story. The package styles include the visual debug rules.

Use `separation="compact" | "regular" | "spacious"` on `NavigationSplitView` to select shared toolbar and sidebar outer spacing: the 8, 16, or 24 spacing token respectively. The default is `regular`. Safe-area insets are respected, and sidebar panel spacing and the closed toggle's reserved space derive from the same value. Storybook exposes the prop and compact/spacious debug examples.

`gap` uses the same `compact` (8), `regular` (16), and `spacious` (24) options, defaulting to `compact`. It controls spacing between slots and action controls, independently of outer `separation`. Set it on the shell for both bars, or override it through `topBar.gap` / `bottomBar.gap`. Standalone `BarLayout` also accepts it. The sidebar toggle-to-toolbar distance follows the top bar's gap; the panel-to-toggle distance follows the shell gap. Both shell bars grow their centers by default. Side scroll regions include paint gutters for hover scaling and focus rings, and center controls allow visible overflow.

Import the public `AppBar` and `BarLayout` components when composing an alternative shell. Both bars use the same `AppBar` composition: a native `header` or `footer` containing one `BarLayout` with optional slots. Both semantic bar containers span their available viewport region and apply `separation` as inner padding, so their bounds and alignment behave consistently. The desktop sidebar is a sibling `aside`, while page content lives in `main`. The standalone placement primitive also works independently of glass and scrolling. Both `topBar` and `bottomBar` accept the same configuration:

```tsx
<NavigationSplitView
  compactPresentation="modal"
  appName="Library"
  title="Collection"
  navigation={<MyDestinationLinks />}
  topBar={{ start: <BackAction />, center: <Search />, end: <DoneAction />, shouldGrow: true }}
  bottomBar={{ start: <PreviousAction />, end: <NextAction /> }}
>
  <CollectionContent />
</NavigationSplitView>
```

`start`, `center`, and `end` are all optional. They occupy physical left, center, and right regions. Side controls retain DOM and keyboard order; right alignment does not reverse text. Side regions can shrink and scroll horizontally to keep actions reachable. The middle stays geometrically centered despite unequal side content.

`center` replaces the former `medium` prop. All four slots (`start`, `center`, `end`, and optional `sidebar`) accept React nodes or render functions: `center={() => searching ? <Search /> : null}`. Render functions take no arguments, run during render, and can close over application state. Use components for content that needs its own hooks. A standalone bar's `sidebar` spans a second row below its controls; the adaptive shell's top-level `sidebar` retains the desktop navigation placement and also accepts a render function. Returning `null` or `false` leaves a region empty; an explicitly supplied render function does not activate shell fallback content.

`shouldShrink` defaults to `true`; `false` preserves the middle's intrinsic width and may intentionally overflow a narrow host. `shouldGrow` defaults to `false` on the standalone primitive and `true` on both shell bars. Growing mode measures each occupied side independently, capped at one third of the bar, and gives the center all remaining space. Empty sides reserve neither width nor a gap. Intrinsic side measurements update on resize, font loading, and content changes.

Omitting shell slots preserves defaults: top start is leading/title, top end is standalone actions, and bottom center is the caller-owned `navigation` content. The template treats `navigation` as opaque React content; callers add a `nav` landmark only when their content is navigation. Pass `null` to explicitly clear a default. Custom bottom-center content preserves the desktop sidebar and toggle; on mobile it replaces the default content, so supply the necessary controls in another bottom slot. Set `showSidebar={false}` to remove the desktop sidebar, toggle, and reserved column. Custom slots own their materials.

The **Both bars with sidebar** and **Both bars without sidebar** stories use the same library state as Adaptive. Their prominent search fields share the query, bottom destination controls update the selected collection, and Done clears search and returns from a reading preview. The sidebar version also synchronizes destination selection with the sidebar and retains its width animation.

The desktop sidebar sits below a persistent `Button` and optional `Text` row. Supply `sidebarTitle` to label the toggle row while open; the title is unmounted when closed, leaving only the button. Only the toggle collapses the sidebar; scrolling does not. The navigation surface animates its actual width between full width and zero using `--lq-duration-standard` (250ms), anchored at its left edge. Its contents adapt to the available width and stay mounted; the toggle stays fixed. Closed custom sidebar content is inert, and reduced motion disables the transition. No clip-path reveal, scaling, mitosis, or component style overrides are involved. Desktop collapse does not hide mobile destinations on resize. On mobile, `minimize` keeps navigation visible when `showCompactNavigation` is false; immersive hiding recovers on upward scrolling, keyboard focus, or reaching the bottom. Other layout state changes remain immediate.

`BarSearchField` composes the library's `TextField` with a search icon, native search input, and clear action. Bar stories and the permutations page use its rounded treatment; the adaptive library uses the prominent full-pill treatment in the top center. The Both bars examples explicitly enroll their bottom search and destinations in separate morph regions. Active top search suspends minimization.

Interactive primitive examples are under **Templates / Bar layout** (three slots, growing center, end only, and empty).

[Templates / Bar permutations](http://localhost:6006/?path=/story/templates-bar-permutations--all) shows all 32 slot-presence and shrink/grow configurations. Each configuration includes top and bottom bars at 320px and 768px, for 128 debug-enabled instances. Use its direction control to inspect LTR or RTL. This matrix covers the shared bar API; it does not enumerate arbitrary child content or every application scroll state.

- Safe-area insets, dynamic viewport height, scroll padding, direction thresholds, overscroll clamping, reduced motion, contrast/transparency fallbacks, and keyboard focus recovery are implemented.
- The layout fills its own viewport-height box. For embedding, put it in an explicitly sized host and adapt the root height. The Storybook wrapper fills the preview iframe.
- The shell owns one internal scroll container. The exported headless controller also accepts a caller-owned HTMLElement scroll container. Window scrolling and virtualizer adapters are outside this release.
- Mobile toolbar hiding is an explicit web policy. Native SwiftUI owns its toolbar, tab minimization, size classes, focus, transitions, and scroll-edge effects; these are not reproduced pixel for pixel here.
- Browser glass approximates native materials. The glyphs are Liquidify's existing icons, not redistributed SF Symbols. Native system typography resolves differently on non-Apple systems.
- `env(safe-area-inset-*)` requires the host's appropriate viewport setup (including `viewport-fit=cover` on iOS). Browser address bars and the on-screen keyboard remain browser-controlled. Validate those on physical devices before production.
- A production app must provide route/history integration, persistence, application-specific navigation focus management, and real content. The example is intentionally self-contained.

Verification: playground typecheck and static Storybook build; Chromium/WebKit/Firefox interaction tests in `apps/playground/src/layouts/navigation-split-view.e2e.spec.ts` and `scroll-minimize.e2e.spec.ts`. Captured frames are inspection artifacts, not a claim of native SwiftUI pixel parity or physical-device Safari validation.

## Action comparisons in both bars

The [Both bars · Four-layout action comparisons story](http://localhost:6006/?path=/story/templates-navigation-split-view--both-bars-action-comparison)
places the same expandable-action composition in both `topBar.center` and
`bottomBar.center`. Each bar contains upward/downward stacks and rows with two
actions per example. All eight instances have independent state and focus recovery.

This comparison story pins both bars and omits the sidebar. Its story-only CSS
reserves each comparison's full expansion height and keeps the reading scroll
area between the bars. Narrow screens show one card at a time in each bar's
horizontally snapping comparison strip. The existing adaptive-layout defaults
and motion renderer are unchanged. The shared playground composition lives in
`apps/playground/src/stories/ExpandableActionsComposition.tsx`; see the
[copyable action recipe](./glass-morph.md#expandable-action-buttons) for its behavior.

### Library with compact morphing actions

[Both bars without sidebar · Morphing actions](http://localhost:6006/?path=/story/templates-navigation-split-view--both-bars-without-sidebar-morphing-actions)
uses the same `ReadingLibrary` template as **Both bars without sidebar**, with
`bothBars`, `showSidebar={false}`, and `morphingActions` enabled. Navigation,
search, book cards, reading details, and scroll minimization remain available.

The top action button reveals search and sorting downward; in a reading detail
it reveals save/remove and return actions. The bottom button reveals saved-books
navigation and Done upward. Each trigger occupies a normal 48px bar slot. Its
actions are positioned over the content, so expansion does not enlarge either
bar or reserve comparison-card space. Opening one group closes the other and
suspends scroll minimization until it closes. The recipe explicitly closes after its actions and restores trigger
focus; search subsequently moves focus into its field. The general
`ExpandableBarRegion` keeps actions open until the consumer requests closure. These are real library
actions, using the existing `Button` and morph primitives.
