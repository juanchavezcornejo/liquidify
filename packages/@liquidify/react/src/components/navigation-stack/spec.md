# NavigationStack

## Purpose

React value-driven navigation with a persistent root, a typed destination path,
back transitions and browser focus restoration. Mirrors the composition model
of SwiftUI NavigationStack, with application-owned routing and persistence.

## Anatomy

A native div root, header with a default Button back control or caller-supplied
back slot, and keyed screen containers. Only the current screen is interactive.
No owned glass surface: the composed Button owns its material. ControlProps
supplies the native ref and className; material, tint and size are not exposed.

## Variants

One composition; children is root content or a controller render function.
header and backButton can receive the same controller. Null backButton omits
the default control. Callers still own a way to navigate back in that case.

### SwiftUI → React prop map

| SwiftUI initializer / modifier family | React API | Adaptation and limits |
| --- | --- | --- |
| `NavigationStack(root:)` | `children` | Root React node or controller render function; retained while destinations are active. |
| `NavigationStack(path:root:)` with collection or `NavigationPath` | `value / defaultValue / onChange: readonly T[]` | One typed path representation, empty by default; root excluded. A discriminated union represents heterogeneous destinations without runtime type registration. |
| `navigationDestination(for:destination:)` | `renderDestination(destination, controller)` | Required typed renderer; application branches on its destination union. |
| `NavigationLink(value:label:)` and string/localized-title value overloads | `controller.push(destination)` plus caller content | Button for local navigation; real URL links and router integration remain caller-owned. No standalone NavigationLink wrapper. |
| `navigationDestination(isPresented:destination:)` | Application adapter to the path | Deliberately no second Boolean state API: caller represents the one-off destination as a path value and clears it to dismiss. Boolean binding behavior is not automatically mirrored. |
| `navigationDestination(item:destination:)` | Application adapter to the path | Nullable item presence can produce a typed path value; caller maps path changes back to nullable state if needed. No implicit list-selection integration. |
| Direct-view `NavigationLink(destination:label:)` / title overloads | Explicit destination value + `renderDestination` | Deliberate model difference: no hidden, fire-and-forget view stack alongside the observable path. |
| `Hashable` identity | `getDestinationKey(destination): string or number` | Required stable identity; repeated equal values still create separate screen instances. |
| `NavigationPath.append`, `removeLast`, `count`, `isEmpty` | `controller.push`, `back`, `popToRoot`, `path`, `depth` | Immutable path operations; arbitrary removeLast count uses a caller-controlled path update. `replace` is a React convenience, not a literal Apple method. |
| `NavigationPath.CodableRepresentation` / initializers | Application serialization and initial `defaultValue` or controlled `value` | No built-in Codable codec, persistence, URL history, or restoration storage. |
| `navigationBarBackButtonHidden` | `backButton` | Undefined supplies default; null hides; node/controller function customizes. Caller supplies another back affordance when hidden. |
| `navigationTitle` / `toolbar` | `header` | Optional caller content/controller function; native toolbar placement/title display modes are not reproduced. |
| *(web-only)* | `animateOnMount` | Defaults to true. Set false to show the initial path immediately. Push and Back still follow the system motion preference. |
| Legacy NavigationView link activation/tag/selection APIs; `isDetailLink` | No compatibility API | Deliberately outside this NavigationStack model; use explicit paths or NavigationSplitView columns. |
| *(web-only)* | `backLabel`, native div attributes, `className`, `ref` | The built-in back control requires backLabel; root div integration and native event forwarding. |

Reviewed 2026-11-07 using the linked official symbol families, including the Boolean, item, and direct-view destination forms. Durable receipts and bounded coverage classifications: liquidify-page `content/research/reactify-api-research-2026-11-07.json`. Ignored retrieval excerpts: `tmp/refs/navigation-stack.md`. These mappings classify deliberate limits; they do not promise implementation of every inherited SwiftUI View modifier.

Sources: https://developer.apple.com/documentation/swiftui/navigationstack ; https://developer.apple.com/documentation/swiftui/navigationpath ; https://developer.apple.com/documentation/swiftui/navigationlink ; https://developer.apple.com/documentation/swiftui/understanding-the-navigation-stack ; https://developer.apple.com/documentation/swiftui/view/navigationdestination(ispresented:destination:) ; https://developer.apple.com/documentation/swiftui/view/navigationdestination(item:destination:) .

## States

Root (empty path), destination (nonempty path), and outgoing inert screens during
reverse transitions. Push adds a unique occurrence; back removes one; popToRoot
removes all destinations; replace changes the final destination (or pushes from
root). Common-prefix screens retain React identity. Popped screens unmount after
the exit transition, including reduced-motion zero-duration cleanup. A new push
never revives removed state, even if it occurs during an exit.

## Sizes

Not sizable. No size axis. The stack fits available space; each screen owns local
vertical overflow. Spacing and transitions use library tokens.

## Interaction

Every public controlled/default pair is mutually exclusive at the TypeScript boundary, including independent secondary state axes. Omitting both retains the documented uncontrolled default; callbacks remain optional in either mode.

controlled: yes

value/defaultValue/onChange follow ADR-0015 and useControllableState. Controlled
rejection preserves the rendered path; callbacks receive semantic next arrays.
Uncontrolled seeds are read once. Same-path requests are silent. External
controlled updates support router history/restoration. The controller exposes
push, back, replace, popToRoot, depth and the current readonly path.

## Accessibility


### Consumer-owned text contract
The standard back control requires backLabel. A custom or explicitly hidden backButton owns its own naming and content.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

Native Buttons handle keyboard activation. Push/replacement focuses a supplied
focusable heading or screen. Back restores a retained invoking control or falls
back to the active screen. Pointer invokers are recorded before activation for
Safari. Screen lookup, focusable headings and pointer invokers are scoped to each stack’s
own screens; nested stacks retain independent focus ownership. Ordinary native
`hidden` suppresses the stack without unmounting it; `hidden="until-found"` keeps
the browser’s reveal-on-find behavior. Inactive screens are inert and aria-hidden;
root remains mounted. Caller
content supplies meaningful heading levels and names. Reduced motion removes
transitions. Built-in Back icons and previous/next/entry transitions follow the
effective local direction, including nested LTR scopes in RTL. Custom Back
content owns its direction. No implicit Escape dismissal or global browser
history handling.

## Tokens

Empty headers collapse. Header/screen padding and gaps use --lq-space-16. Transition timing uses
--lq-duration-standard. Back Button and Icon own their styling and contrast.

## Platforms

Web implementation across Chromium and WebKit, compact/wide, reduced motion,
keyboard and pointer. SSR renders the supplied path without browser work during
render. Root and subpath exports have identical semantics.

| Platform | sm | md | lg | xl | 2xl |
| --- | --- | --- | --- | --- | --- |
| macOS | reflow | reflow | reflow | reflow | reflow |
| iOS | reflow | reflow | reflow | reflow | reflow |
| iPadOS | reflow | reflow | reflow | reflow | reflow |

These are browser token modes, not native-device parity claims.

## Acceptance criteria

- Controlled/uncontrolled requests, controlled rejection and external restoration work.
- Duplicate destinations have independent state; unchanged prefixes retain state.
- Pop cleanup, replacement and repeated push/back never leak screens or revive state.
- Forward native attributes/events/ref; preserve focus on push/back and reduced motion.
- Optional highlighting is absent from root and navigation entry imports.

## Out of scope

Swift runtime type registration, Codable serialization, native zoom/swipe
transitions, navigation document proxies and OS toolbar conventions. Applications
serialize their typed arrays and integrate real URLs/history in an adapter.
