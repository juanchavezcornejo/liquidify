# Sidebar

`Sidebar` is a router-neutral, single-selection navigation component. Its
regular-glass surface and row geometry follow the Liquidify documentation
sidebar. Its state API follows the library's React translation of SwiftUI
List selection and DisclosureGroup expansion.

```tsx
import { Icon, Sidebar, TextField } from "@liquidify/react"

<Sidebar aria-label="Documentation" defaultValue="installation">
  <Sidebar.Header>
    <TextField
      variant="rounded"
      type="search"
      icon={<Icon name="search" />}
      aria-label="Search documentation"
      placeholder="Search documentation"
      clearable
    />
  </Sidebar.Header>
  <Sidebar.Section label="Get started">
    <Sidebar.Item aria-label="Overview" value="overview" href="/docs">
      Overview
    </Sidebar.Item>
    <Sidebar.Group aria-label="Guides" label="Guides" defaultExpanded>
      <Sidebar.Item aria-label="Installation" value="installation" href="/docs/installation">
        Installation
      </Sidebar.Item>
    </Sidebar.Group>
  </Sidebar.Section>
</Sidebar>
```

The search field is a composition example: the application owns filtering.
The sidebar does not intercept or infer routes. For a routed app, supply
`value` from the current route; `href` preserves native browser navigation.
For local views, omit `href` and use `value`/`onChange` to switch content.
Use `null` for controlled no-selection; omit `value` for uncontrolled state.
Do not switch controlled/uncontrolled modes during a component's lifetime.

`Sidebar.Section` is static. `Sidebar.Group` uses its own independent
`expanded`/`defaultExpanded`/`onExpandedChange` state. Groups start collapsed
unless explicitly expanded. Collapsed content stays mounted but hidden,
preserving descendant state while removing it from keyboard navigation.

Header and Footer are optional direct children (fragments are supported).
Their content remains outside the scrolling body. The host controls width,
height and positioning through its layout and token-backed `className`.
Use the Storybook examples to inspect narrow widths, long labels and RTL.

Sidebar does not own responsive column visibility, an overlay, scroll-driven
collapse, or mitosis. Those belong to the adaptive layout. It also does not
expose a tree/listbox role or multi-selection: links and disclosure buttons
use normal Tab navigation and their native keyboard interactions.

For component-only consumption, import from `@liquidify/react/sidebar`;
that entry includes Sidebar's composed CSS dependencies.
