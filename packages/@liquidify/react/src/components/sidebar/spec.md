# Sidebar

## Purpose

A reusable single-selection navigation sidebar, preserving the visual language
of liquidify-page's docs sidebar without depending on Fumadocs or a router.
SwiftUI has no standalone Sidebar view: this component composes the concepts
of List sidebar style, Section, and DisclosureGroup.

### SwiftUI → React prop map

| SwiftUI concept | React API | Contract |
| --- | --- | --- |
| List(selection:) | value / defaultValue / onChange | string or null; controlled/uncontrolled selection |
| Row tag and label | Sidebar.Item value / children | Stable identity independent of visible text |
| Navigation destination | Sidebar.Item href | Native router-neutral anchor |
| Section header | Sidebar.Section label / children | Static grouping |
| DisclosureGroup isExpanded | Sidebar.Group expanded / defaultExpanded / onExpandedChange | Independent presentation state |
| Label image | icon | Optional decorative ReactNode |
| tint modifier | inherited tint | System accent by default |
| Header/footer content | Sidebar.Header / Sidebar.Footer | Optional composition slots |

The existing React 19 ref-as-prop, labelProps and shared state conventions
take precedence over older reactify examples. All APIs are new, non-breaking.

## Anatomy

Semantic nav root with a fixed regular-glass surface and an accessible name.
Optional Header and Footer frame the scrollable navigation content.
`scrollArea="content"` (default) keeps those slots outside the scrolling body.
`scrollArea="sidebar"` scrolls the entire navigation surface; `Sidebar.Header sticky`
pins the header and clips rows beneath it. The component owns measurement,
resize observation, and cleanup when the scroll owner or header changes.
Section groups static labels; Group owns an independent disclosure button.
Item renders an anchor when href is supplied, otherwise a selection button.
Root rows reserve a disclosure slot before the optional icon; nested rows
indent without adding decorative guide lines. Arbitrary children compose
through context rather than being rewritten into router-specific data.

### State and native element ownership

The accepted `value/defaultValue` and Group `expanded/defaultExpanded` pairs remain compatible. A supplied controlled prop (`!== undefined`) wins, including `value={null}`; defaults seed uncontrolled state once and never override controlled state. Callbacks remain optional requests, so omitting a callback leaves a controlled readonly presentation. Choose the mode at mount and keep it for the component lifetime. This policy does not change the mutually exclusive pairs on NavigationStack, NavigationSplitView or Table.

| Surface | Rendered target and ref | className, id, naming and events |
| --- | --- | --- |
| Sidebar | Native `nav`; `Ref<HTMLElement>` | className and declared id/dir target nav; aria-label/labelledby name nav. Remaining runtime aria/data attributes are filtered onto nav. It is a curated API, not arbitrary native event/style passthrough. |
| Header / Footer | Native outer `div`; `Ref<HTMLDivElement>` | className and runtime aria/data target the slot wrapper. Direct Header/Footer elements, including through fragments, are hoisted around the scroll body; opaque custom wrappers are not hoisted. |
| Section | Native `section`; `Ref<HTMLElement>` | className and runtime aria/data target section. The component owns its generated label ID and aria-labelledby relation. labelProps affects only primitive label typography. |
| Group | Native outer `div`; `Ref<HTMLDivElement>` | className and runtime aria/data target the group wrapper, not its disclosure button. The component owns button expanded/controls semantics and the retained content ID. |
| Item with href | Native `a`; `Ref<HTMLAnchorElement>` | className and runtime aria/data target the anchor. href/target/rel are the explicit native navigation seam; disabled navigation is suppressed. |
| Item without href | Native `button`; `Ref<HTMLButtonElement>` | className and runtime aria/data target the selection button. Selection requests use the parent onChange; native disabled applies. |

Sidebar.Item does not expose an onClick router callback. Native navigation remains native; add no intercepted router behavior or second arrow-key tree model. Header/Footer/Section/Group do not promise arbitrary id or DOM-event props merely because their wrappers are native elements.

### Public component family

Public compound names are assembled by server-safe facades. Stateful implementations retain explicit client boundaries. Owned members are documented with their parent and are not independent page records. Serializable Server Component JSX is supported; callbacks and render functions remain client-owned.
Use Sidebar.Header, Sidebar.Footer, Sidebar.Section, Sidebar.Group, and Sidebar.Item. Standalone named child exports are removed.

## Variants

One visual treatment: regular glass, rounded corners, primary labels and
solid accent selected rows with contrasting foreground and icons.
No material/perf or style boolean soup on this interactive component.
Appearance follows existing light/dark, contrast and tint tokens.

## States

Selection: none, selected, unselected; disabled items cannot request selection.
Selection value defaults to null. The onChange callback fires for accepted
changes in either mode and suppresses repeated selection of the same value.
Group expansion is independent of selection, defaults collapsed, and uses
expanded/defaultExpanded/onExpandedChange. Static sections never collapse.
Hover, focus-visible, disabled and expanded states have explicit styling.
Collapsed descendants are hidden and cannot receive keyboard focus.

## Sizes

No control size axis. The root fills its available inline space; its host
owns column width, height and responsive constraints.
Reference spacing uses existing space-8/12/16 tokens and radius-8/22.
Rows grow for wrapping labels; coarse pointer targets meet the touch token.

## Interaction

controlled: yes

Tab follows native navigation order. Enter activates links; Enter and Space
activate selection and disclosure buttons. No tree/listbox arrow-key model.
Link modified clicks and new-tab activation retain browser behavior and do
not change selection in the original page. Disabled links cannot navigate.
No automatic routing, scrolling, column hiding or expansion tied to selection.
Programmatic group collapse restores descendant focus to its disclosure.

## Accessibility


### Consumer-owned text contract
Optional consumer aria-label and aria-labelledby are forwarded. No generic navigation name is supplied.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

### Required accessible names

Sidebar.Group requires `aria-label: string` for its disclosure Button, separately from its ReactNode visible label. Selection-mode Sidebar.Item also requires `aria-label: string`; native navigation rows retain their existing content-based naming support. Pass meaningful localized action text rather than serializing arbitrary React content.

Root accepts aria-label/aria-labelledby and forwards a semantic nav ref.
Selected destinations expose aria-current, not inappropriate aria-selected.
Disclosure buttons expose aria-expanded and aria-controls with stable ids.
Icons are decorative; visible text supplies item/group accessible names.
Native disabled buttons are removed from tab order. Disabled link behavior
must suppress activation and communicate unavailability.
Focus is visible; reduced motion removes disclosure transitions; logical
spacing and disclosure orientation support RTL.

## Tokens

Only existing lq tokens supply lengths, colors, typography and motion.
Regular glass uses the existing engine/Panel composition, not copied CSS.
Row padding is symmetric space-8; disclosure slot space-12, root icon
space-16 and icon-label gap space-4. Nested indentation is space-12.
Selected fill uses the inherited accent, with on-action-primary foreground.
CSS is authored in styles.css and generated into the sidebar subpath module.

## Platforms

Desktop and touch share navigation behavior; surrounding layouts own adaptation.
The component does not infer platform from user agent or install global listeners.
Light/dark and reduced-motion follow the environment.

| Platform | sm | md | lg | xl | 2xl |
| --- | --- | --- | --- | --- | --- |
| macos | ✓ | ✓ | ✓ | ✓ | ✓ |
| ios | ✓ | ✓ | ✓ | ✓ | ✓ |
| ipados | ✓ | ✓ | ✓ | ✓ | ✓ |

## Acceptance criteria

Unit tests verify controlled/uncontrolled selection and expansion, no-op and
disabled suppression, native links, semantic refs, independent nesting and slots.
Browser tests verify keyboard behavior, RTL alignment, narrow wrapping, reduced
motion, and accessible selected/disclosure states. Stories demonstrate the
reference navigation, controlled usage and edge cases with actual library controls.
Root and subpath exports, generated CSS and API snapshots include Sidebar.
Typecheck, targeted tests and relevant repository checkers are run; unrelated
existing worktree failures are reported rather than silently edited.

## Out of scope

Multi-selection, automatic OutlineGroup data generation, drag/drop and virtualization.
Split-view columnVisibility/preferredCompactColumn and automatic compact routing.
Sidebar-to-button mitosis and mobile overlays remain adaptive layout concerns.
No new routing dependency, Fumadocs dependency, icon-rail mode or reference-site branding.

API contract approved by Juan in this conversation, 2026-09-05.
