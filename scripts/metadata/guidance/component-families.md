# Component families and migration

Import a parent and compose its owned members through that parent. The public
facades support serializable JSX directly in React Server Components. Use a
Client Component for event handlers, state callbacks, and render functions.

| Previous public API | Canonical API |
| --- | --- |
| SidebarHeader / SidebarFooter | Sidebar.Header / Sidebar.Footer |
| SidebarSection / SidebarGroup / SidebarItem | Sidebar.Section / Sidebar.Group / Sidebar.Item |
| MinimizableBarRegion | AppBar.MinimizableRegion |
| ExpandableBarRegion | AppBar.ExpandableRegion |
| GlassMorphGroup | GlassEffectContainer from @liquidify/motion/react |
| GlassMorphItem | GlassEffectContainer.Item |
| MinimizableBarRegionProps | AppBarMinimizableRegionProps |
| ExpandableBarRegionProps / ExpandableBarRegionActions | AppBarExpandableRegionProps / AppBarExpandableRegionActions |
| GlassMorphGroupProps / GlassMorphItemProps | GlassEffectContainerProps / GlassEffectContainerItemProps |

The old value exports, region subpaths, and renamed types have no compatibility
aliases. AppBar retains its slots API; both regions retain items arrays and
independent operation. Namespace membership does not imply direct-child support.

Sidebar, Form, List, Tabs, SegmentedControl, AppBar, and GlassEffectContainer own
the linked members exposed in metadata. Form.Section is shared with standalone
Section. List.Section and Sidebar.Section retain their distinct contracts.
Props types remain independently importable; FormFooterProps identifies the
footer contract. Shared glass providers, GlassMorphBoundary, and
useGlassMorphSurface remain independent APIs.

Family metadata includes linkedComponents with qualified names, source
identities, ownership, migration identifiers, anchors, and compiler-derived
callable props. Get the parent record to inspect every linked contract. Child
documentation belongs on the parent; GlassEffectContainer is documented in the
motion package guide. Existing released snapshots retain their original APIs.
