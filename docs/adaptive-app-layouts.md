# Adaptive Apple-style app layouts

The working examples are in Storybook under **Templates / Adaptive app layout**. Start the playground with `pnpm --filter @liquidify/playground dev`, then open:

- [Adaptive](http://localhost:6006/?path=/story/templates-adaptive-app-layout--adaptive): the mobile toolbar hides on downward scrolling and returns on upward scrolling or at the bottom. Navigation stays visible because these stories omit the compact restore button (`showCompactNavigation={false}`). They also omit the collection toolbar title; the reusable template retains its defaults.
- [Immersive](http://localhost:6006/?path=/story/templates-adaptive-app-layout--immersive): mobile controls hide on downward scrolling and return on upward scrolling or keyboard focus.
- [Always visible](http://localhost:6006/?path=/story/templates-adaptive-app-layout--always-visible): mobile controls remain present.

Resize the preview to compare compact and wide layouts. Each uses the same content and navigation state. Search, reversing the collection, opening a book, saving it, switching destinations, and toggling the desktop sidebar work. The books and excerpt are fictional demo content; saved state lasts for the mounted session.

## Which pattern to use

| Application | Compact layout | Wide layout |
| --- | --- | --- |
| Library, music, browsing | Floating tab destinations; optional minimization; content beneath controls | Persistent sidebar, content, top toolbar |
| Mail, notes, files | Navigation stack with back action | Sidebar, independently scrollable content list, detail pane |
| Reader, photo viewer, map | Edge-to-edge content with optional hiding of actions | Large content canvas with grouped corner actions; optional inspector |
| Settings or a short form | Stable navigation and visible completion action | Sidebar or grouped content with stable toolbar |

This implementation demonstrates the first pattern, plus a reader and an optional immersive policy. A three-column split view and inspector are possible extensions, not implemented features.

## Apple guidance and the web translation

[Apple's materials guidance](https://developer.apple.com/design/human-interface-guidelines/materials) places Liquid Glass in the functional layer above content. Accordingly, navigation and actions use glass; book covers and article text occupy the content layer. The mobile scroll surface fills `100dvh`, with overlay controls and endpoint padding so the first and last items can be reached without obstruction.

[Apple's tab bar guidance](https://developer.apple.com/design/human-interface-guidelines/tab-bars) describes minimizing a tab bar while retaining the selected destination. The default example follows that principle with a compact, labeled navigation affordance. Full hiding is an optional interpretation for immersive contexts, not a universal Apple default. Desktop controls remain visible under all three policies.

[Apple's toolbars guidance](https://developer.apple.com/design/human-interface-guidelines/toolbars) groups related actions and separates navigation from primary actions. The template provides distinct leading and trailing slots. Its desktop header is a placement region for controls; it does not paint an additional full-width glass panel behind glass buttons.

[Apple's sidebar guidance](https://developer.apple.com/design/human-interface-guidelines/sidebars) supports sidebars for app destinations and split views for deeper hierarchies. The template changes the same navigation subtree from a bottom capsule to a left sidebar at a container width of 48rem. This is a web layout threshold chosen for available space, not an Apple device or size-class specification.

## How established libraries inform the architecture

[Mantine AppShell](https://mantine.dev/core/app-shell/) separates the header, navbar, main region, and aside, with explicit offsets and responsive collapse. This template similarly gives layout ownership to one component and content ownership to its consumer. Mobile navigation overlays the canvas; the desktop sidebar reserves horizontal space.

[MUI Drawer](https://mui.com/material-ui/react-drawer/#responsive-drawer) distinguishes temporary navigation on small screens from permanent navigation on wider screens. The same adaptive principle applies here, with an Apple-style bottom navigation surface in the compact layout. Neither library's visual language is imported.

## Reusing the template

`apps/playground/src/layouts/AdaptiveAppLayout.tsx` is a copyable playground template, not a new exported `@liquidify/react` API. Copy it and `adaptive-app-layout.css` into your app. `ReadingLibrary.tsx` and its CSS are example content only.

```tsx
<AdaptiveAppLayout
  appName="My library"
  title="Collection"
  navigation={<MyDestinationLinks />}
  leading={<BackAction />}
  actions={<CollectionActions />}
  sidebarFooter={<AccountSummary />}
  scrollBehavior="minimize"
>
  <CollectionContent />
</AdaptiveAppLayout>
```

The consumer controls selection and routing. Destination controls use `lq-adaptive-destination` and `aria-current="page"` for the active route. In a routed app, use real links, for example Liquidify `Button asChild` around a router link. Keep destinations few enough to fit the compact bar; place secondary destinations elsewhere. The layout owns the main landmark, so children must not contain another `main`.

Load Liquidify's tokens, glass CSS, React CSS, and providers as in the playground. Template controls use the library components without overriding their internal styles. Supply standalone `Button` actions with `variant="glass"` and use `leadingIcon` for icon-only controls. There is no shared mitosis surface around actions. Template CSS owns layout spacing and book artwork, not button shapes, colors, typography, or interaction styles. Book artwork sits outside its standard reading action button.

## Behavior and fidelity boundaries

### Optional bar regions

Set `visualDebug` on `AdaptiveAppLayout` or standalone `BarLayout` to show red dotted outlines on the root and all descendant elements. It defaults to `false`. Outlines preserve layout sizes and animation measurements. Both Storybook examples expose the toggle and a **Visual debug** story. Copy `visual-debug.css` with the layout files.

Use `separation="compact" | "regular" | "spacious"` on `AdaptiveAppLayout` to select shared toolbar and sidebar outer spacing: the 8, 16, or 24 spacing token respectively. The default is `regular`. Safe-area insets are respected, and sidebar panel spacing and the closed toggle's reserved space derive from the same value. Storybook exposes the prop and compact/spacious debug examples.

`gap` uses the same `compact` (8), `regular` (16), and `spacious` (24) options, defaulting to `compact`. It controls spacing between slots and action controls, independently of outer `separation`. Set it on the shell for both bars, or override it through `topBar.gap` / `bottomBar.gap`. Standalone `BarLayout` also accepts it. The sidebar toggle-to-toolbar distance follows the top bar's gap; the panel-to-toggle distance follows the shell gap. Both shell bars grow their centers by default. Side scroll regions include paint gutters for hover scaling and focus rings, and center controls allow visible overflow.

Copy `AppBar.tsx`, `BarLayout.tsx`, and `bar-layout.css` alongside the shell. Both bars use the same `AppBar` composition: a native `header` or `footer` containing one `BarLayout` with optional slots. Both semantic bar containers span their available viewport region and apply `separation` as inner padding, so their bounds and alignment behave consistently. The desktop sidebar is a sibling `aside`, while page content lives in `main`. The standalone placement primitive also works independently of glass and scrolling. Both `topBar` and `bottomBar` accept the same configuration:

```tsx
<AdaptiveAppLayout
  appName="Library"
  title="Collection"
  navigation={<MyDestinationLinks />}
  topBar={{ start: <BackAction />, center: <Search />, end: <DoneAction />, shouldGrow: true }}
  bottomBar={{ start: <PreviousAction />, end: <NextAction /> }}
>
  <CollectionContent />
</AdaptiveAppLayout>
```

`start`, `center`, and `end` are all optional. They occupy physical left, center, and right regions. Side controls retain DOM and keyboard order; right alignment does not reverse text. Side regions can shrink and scroll horizontally to keep actions reachable. The middle stays geometrically centered despite unequal side content.

`center` replaces the former `medium` prop. All four slots (`start`, `center`, `end`, and optional `sidebar`) accept React nodes or render functions: `center={() => searching ? <Search /> : null}`. Render functions take no arguments, run during render, and can close over application state. Use components for content that needs its own hooks. A standalone bar's `sidebar` spans a second row below its controls; the adaptive shell's top-level `sidebar` retains the desktop navigation placement and also accepts a render function. Returning `null` or `false` leaves a region empty; an explicitly supplied render function does not activate shell fallback content.

`shouldShrink` defaults to `true`; `false` preserves the middle's intrinsic width and may intentionally overflow a narrow host. `shouldGrow` defaults to `false` on the standalone primitive and `true` on both shell bars. Growing mode measures each occupied side independently, capped at one third of the bar, and gives the center all remaining space. Empty sides reserve neither width nor a gap. Intrinsic side measurements update on resize, font loading, and content changes.

Omitting shell slots preserves defaults: top start is leading/title, top end is standalone actions, and bottom center is the caller-owned `navigation` content. The template treats `navigation` as opaque React content; callers add a `nav` landmark only when their content is navigation. Pass `null` to explicitly clear a default. Custom bottom-center content preserves the desktop sidebar and toggle; on mobile it replaces the default content, so supply the necessary controls in another bottom slot. Set `showSidebar={false}` to remove the desktop sidebar, toggle, and reserved column. Custom slots own their materials.

The **Both bars with sidebar** and **Both bars without sidebar** stories use the same library state as Adaptive. Their prominent search fields share the query, bottom destination controls update the selected collection, and Done clears search and returns from a reading preview. The sidebar version also synchronizes destination selection with the sidebar and retains its width animation.

The desktop sidebar sits below a persistent `Button` and optional `Text` row. Supply `sidebarTitle` to label the toggle row while open; the title is unmounted when closed, leaving only the button. Only the toggle collapses the sidebar; scrolling does not. The navigation surface animates its actual width between full width and zero over 240ms, anchored at its left edge. Its contents adapt to the available width and stay mounted; the toggle stays fixed. Closed custom sidebar content is inert, and reduced motion disables the transition. No clip-path reveal, scaling, mitosis, or component style overrides are involved. Desktop collapse does not hide mobile destinations on resize. On mobile, `minimize` keeps navigation visible when `showCompactNavigation` is false; immersive hiding recovers on upward scrolling, keyboard focus, or reaching the bottom. Other layout state changes remain immediate.

`BarSearchField` composes the library's `TextField` with a search icon, native search input, and clear action. Bar stories and the permutations page use its rounded treatment; the adaptive library uses the prominent full-pill treatment in the top center. Templates use standalone `Button` components. Shared morph surfaces are reserved for the dedicated Glass mitosis demonstrations.

Interactive primitive examples are under **Templates / Bar layout** (three slots, growing center, end only, and empty).

[Templates / Bar permutations](http://localhost:6006/?path=/story/templates-bar-permutations--all) shows all 32 slot-presence and shrink/grow configurations. Each configuration includes top and bottom bars at 320px and 768px, for 128 debug-enabled instances. Use its direction control to inspect LTR or RTL. This matrix covers the shared bar API; it does not enumerate arbitrary child content or every application scroll state.

- Safe-area insets, dynamic viewport height, scroll padding, direction thresholds, overscroll clamping, reduced motion, contrast/transparency fallbacks, and keyboard focus recovery are implemented.
- The layout fills its own viewport-height box. For embedding, put it in an explicitly sized host and adapt the root height. The Storybook wrapper fills the preview iframe.
- The example uses a single internal scroll container. Window-scroll listeners and virtualized lists require adapting scroll ownership.
- Mobile toolbar hiding is an explicit web policy. Native SwiftUI owns its toolbar, tab minimization, size classes, focus, transitions, and scroll-edge effects; these are not reproduced pixel for pixel here.
- Browser glass approximates native materials. The glyphs are Liquidify's existing icons, not redistributed SF Symbols. Native system typography resolves differently on non-Apple systems.
- `env(safe-area-inset-*)` requires the host's appropriate viewport setup (including `viewport-fit=cover` on iOS). Browser address bars and the on-screen keyboard remain browser-controlled. Validate those on physical devices before production.
- A production app must provide route/history integration, persistence, application-specific navigation focus management, and real content. The example is intentionally self-contained.

Verification: playground typecheck and static Storybook build; focused Chromium/WebKit interaction tests in `apps/playground/src/layouts/adaptive-app-layout.e2e.spec.ts`. Screenshots are inspection artifacts, not a claim of native SwiftUI pixel parity.
