/** Ownership and migration identities only. Callable contracts come from TypeScript. */
const react = (slug, name, members, documentationUrl = `/components/${slug}`) => ({
  packageName: "@liquidify/react",
  slug,
  name,
  importPath: `@liquidify/react/${slug}`,
  documentationUrl,
  members: members.map(([member, sourceSlug = slug, relationship = "owned", canonicalSlug]) => ({
    member,
    relationship,
    ...(canonicalSlug ? { canonicalSlug } : {}),
    sourcePath:
      slug === "tabs"
        ? "packages/@liquidify/react/src/shared/tabs-items.tsx"
        : slug === "segmented-control"
          ? "packages/@liquidify/react/src/shared/segmented-control-items.ts"
          : `packages/@liquidify/react/src/components/${sourceSlug}/${sourceSlug}.tsx`,
    specPath: `packages/@liquidify/react/src/components/${sourceSlug}/spec.md`,
    retiredNames:
      slug === "sidebar"
        ? [`Sidebar${member}`]
        : sourceSlug !== slug
          ? sourceSlug === "minimizable-bar-region"
            ? ["MinimizableBarRegion", "MinimizableBarRegionProps"]
            : ["ExpandableBarRegion", "ExpandableBarRegionProps", "ExpandableBarRegionActions"]
          : [],
    retiredSlugs: slug === "sidebar" ? [`sidebar-${member.toLowerCase()}`] : sourceSlug !== slug ? [sourceSlug] : [],
  })),
})
export const componentFamilies = [
  react(
    "sidebar",
    "Sidebar",
    [["Header"], ["Footer"], ["Section"], ["Group"], ["Item"]],
    "/docs/building-blocks/components/sidebar",
  ),
  react(
    "form",
    "Form",
    [["Header"], ["Body"], ["Footer"], ["Section", "form", "shared", "section"]],
    "/docs/building-blocks/components/form",
  ),
  react("list", "List", [["Section"], ["Item"]], "/docs/building-blocks/components/list"),
  react("tabs", "Tabs", [["Item"]], "/docs/building-blocks/components/tabs"),
  react("segmented-control", "SegmentedControl", [["Item"]], "/docs/building-blocks/components/segmented-control"),
  react(
    "app-bar",
    "AppBar",
    [
      ["MinimizableRegion", "minimizable-bar-region"],
      ["ExpandableRegion", "expandable-bar-region"],
    ],
    "/docs/building-blocks/components/app-bar",
  ),
  {
    packageName: "@liquidify/motion",
    slug: "glass-effect-container",
    name: "GlassEffectContainer",
    importPath: "@liquidify/motion/react",
    documentationUrl: "/docs/getting-started/developing/packages/motion#api-glass-effect-container",
    retiredNames: ["GlassMorphGroup", "GlassMorphGroupProps"],
    retiredSlugs: ["glass-morph-group"],
    sourcePath: "packages/@liquidify/motion/src/GlassEffectContainer.tsx",
    members: [
      {
        member: "Item",
        relationship: "owned",
        sourcePath: "packages/@liquidify/motion/src/GlassEffectContainer.tsx",
        retiredNames: ["GlassMorphItem", "GlassMorphItemProps"],
        retiredSlugs: ["glass-morph-item"],
      },
    ],
  },
]
export const componentAnchor = (name) =>
  `api-${name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replaceAll(".", "-")
    .toLowerCase()}`
export const retiredComponentSlugs = Object.fromEntries(
  componentFamilies.flatMap((family) => [
    ...(family.retiredSlugs ?? []).map((slug) => [
      slug,
      { parent: family.slug, anchor: componentAnchor(family.name), documentationUrl: family.documentationUrl },
    ]),
    ...family.members.flatMap((member) =>
      member.retiredSlugs.map((slug) => [
        slug,
        {
          parent: family.slug,
          anchor: componentAnchor(`${family.name}.${member.member}`),
          documentationUrl: family.documentationUrl.split("#")[0],
        },
      ]),
    ),
  ]),
)
