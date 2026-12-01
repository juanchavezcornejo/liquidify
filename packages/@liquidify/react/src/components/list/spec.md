# List

## Purpose

An inset grouped list for navigation, settings, and single selection. Apple references:

- https://developer.apple.com/design/human-interface-guidelines/lists-and-tables
- https://developer.apple.com/documentation/swiftui/list
- https://developer.apple.com/documentation/swiftui/insetgroupedliststyle

## Anatomy

`List` stacks `List.Section` children. Each section contains direct `List.Item`
children in a native `ul`, with optional header and footer outside the surface.
Root and section children role: `items`. Arrays and conditional items are supported;
fragments and wrapper components are unsupported and emit a development diagnostic.
Items have no children: `label`, `detail`, and `leadingIcon` supply non-interactive content.
Primitive labels and values pass through TextLabel; rich React nodes retain their own typography.
Section headers expose `labelProps` and section footers expose `footerProps`, using
the shared token-backed LabelProps shape. Footer defaults remain footnote/secondary;
explicit footerProps override those defaults independently of header typography.
Rich header/footer nodes retain their own typography without an extra Text wrapper.
The surface reuses SolidPrimitive, shared with GroupBox and Form's internal Card.
CSS separators are decorative, occur between rendered rows only, and never introduce
invalid nodes between native list items.

### State and native element ownership

The accepted single-selection `value/defaultValue` pair is retained. A supplied `value` (`!== undefined`, including null) wins over the default, and callbacks are optional requests. `defaultValue` seeds uncontrolled state once; later changes do not reset selection. Keep the selected state mode stable after mount. This compatible policy does not broaden the existing exclusive state APIs on Table or navigation containers.

| Surface | Ref and className | Other declared attributes and events |
| --- | --- | --- |
| List | Outer `div`, with group/radiogroup role | id and ARIA target that div; the component owns the role from selectionMode. No universal native div event API is advertised. |
| List.Section | Outer `div` wrapper | ARIA attributes target the inner native `ul`, whose default labelledby/describedby use generated header/footer IDs. An explicit matching ARIA property replaces that default; native `aria-labelledby` takes precedence over `aria-label` when both exist. No independent native id/event seam is advertised. |
| Navigation Item | Native anchor | id/lang/ARIA and onClick target the anchor; cancellation precedes navigation. href/target retain native behavior. |
| Action Item | Native button | id/lang/ARIA and onClick target the button; onClick receives the native click event. |
| Selection Item | Native radio input | Ref targets the input rather than its label row; supplied naming attributes target that input. List owns selection/change handling and the per-list native name. |
| Static Item | Native `li` | id/lang/ARIA target the li; it has no activation callback or tab stop. |

For every Item form, className targets the outer li row. Concrete refs follow the form-specific native control (or li for static rows); no native control is substituted merely to simplify the API table.

### Public component family

Public compound names are assembled by server-safe facades. Stateful implementations retain explicit client boundaries. Owned members are documented with their parent and are not independent page records. Serializable Server Component JSX is supported; callbacks and render functions remain client-owned.
Linked member contracts are derived from the actual exported callables, including overloads and native ref types.

## Variants

Inset grouped appearance, with no material, tint, or size axis. The public parts are List, List.Section, and List.Item.

### SwiftUI to React prop map

| SwiftUI | React | Notes |
| --- | --- | --- |
| List | List | Inset grouped presentation |
| Section | List.Section | Liquidify compound API |
| List(selection:) | selectionMode="single", value, defaultValue, onChange | Native radio selection on the web |
| NavigationLink | List.Item href or onClick with disclosure | Web convention; the host owns routing |
| LabeledContent | List.Item label and detail | Label/value layout within a row |

## States

- `href`: native anchor, supporting modifier clicks and browser link actions.
- `onClick`: native button. onClick receives the native click event.
- `value`: native radio, requiring a parent with selectionMode="single".
- Neither: static list item without a tab stop.
- These four prop shapes are mutually exclusive. Refs target the native anchor,
  button, input, or static li respectively. List and Section refs target their div roots.
- Navigation/action rows opt into `disclosure`; selection rows reserve a checkmark slot.
- List owns value/defaultValue/onChange. null means no selection. Controlled values
  remain authoritative; unchanged selection and disabled rows emit no callback.
- Native radios share a unique per-List name, including across sections. Lists do not
  share selection. Browser-native arrow/Space/Tab behavior is preserved.
- Screen navigation, scrolling, transitions, and applying or discarding drafts belong
  to the host. List has no router, modal, or scroll container.

## Sizes

Rows fill the available inline size and grow with their text. The minimum row height is `--lq-space-48`. No size prop.

## Interaction

- Keyboard: Tab / Shift+Tab moves among links, buttons, and native radio groups; Enter activates links and buttons; Space activates buttons and radios; arrow keys select adjacent enabled radio options.

## Accessibility

Name each selection List with aria-label or aria-labelledby. Its root is a radiogroup;
ordinary Lists group native lists. Native input labels include the displayed label
and detail. Icons and accessories are decorative. Use aria-current="page" for the
current navigation destination. Disabled buttons/radios use native disabled;
disabled anchors remain discoverable with aria-disabled and suppressed activation.
Rich label/detail slots must not contain nested interactive elements.

| Key | Action |
| --- | --- |
| Tab / Shift+Tab | Move among links, actions, and radio groups |
| Enter | Activate a focused link or action |
| Space | Activate a focused action or radio |
| Arrow keys | Move and select within a native radio group, skipping disabled options |

## Tokens

`--lq-radius-14`, `--lq-space-1`, `--lq-space-2`, `--lq-space-12`,
`--lq-space-16`, `--lq-space-24`, `--lq-space-48`, `--lq-color-accent`,
`--lq-color-bg-secondary`, `--lq-color-system-gray-5-default-dark`,
`--lq-color-label-primary-light`, `--lq-color-label-primary-dark`,
`--lq-color-label-secondary-light`, `--lq-color-label-secondary-dark`,
`--lq-color-label-tertiary-light`, `--lq-color-label-tertiary-dark`.

All authored styling uses existing Liquidify tokens. The solid surface has radius-14;
rows use space-48 minimum height, space-12 block padding, and space-16 inline padding.
Text uses body/primary for labels, body/secondary for details, and
headline/semibold/secondary for section headers. Disclosure icons use the theme-aware
tertiary label tokens. Checkmarks and selectable leading icons use color-accent.
Separators use space-1 and the same gray-3 pair as Divider. Focus rings use space-2
and color-accent. Rows grow for wrapping content; accessories retain their size.
Logical properties and a mirrored disclosure support RTL. Forced colors retain
surface boundaries, focus, and selected indicators. No animation or glass material.

## Platforms

The same token-backed layout applies on each platform. Browser geometry coverage
uses each viewport below in light and dark themes; this is browser emulation,
not a claim of testing on physical devices. Additional 320px and 390px cases
cover compact phones. WebKit and Chromium cover interaction and layout.

| Platform | sm | md | lg | xl | 2xl |
| --- | --- | --- | --- | --- | --- |
| macos | browser | browser | browser | browser | browser |
| ios | browser | browser | browser | browser | browser |
| ipados | browser | browser | browser | browser | browser |

## Acceptance criteria

Valid list structure; native links and radios; controlled/uncontrolled selection;
one callback per change; disabled suppression; concrete refs; named groups;
light/dark GroupBox surface parity; readable translated and enlarged labels;
unchanged host navigation and settings commit/dismiss behavior.

## Out of scope

Multiple selection, drag reordering, swipe actions, virtualization, routing, and screen transitions.
