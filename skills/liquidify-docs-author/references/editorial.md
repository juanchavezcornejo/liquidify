# Editorial templates

Use these as starting structures; omit empty or unhelpful sections.

## Component

Summary; Overview (when to use and alternatives); Anatomy; Supported variants; Behavior and states; Content; Accessibility; Customization; API and examples; Further reading.

Name the actual Liquidify implementation behind a documentation topic: Accordion can be informed by DisclosureGroup, Checkbox by Toggle's checkbox variant. Explain limits before suggesting equivalence. Do not duplicate generated prop tables.

## Foundation

Summary; Principles; Applying the foundation; Semantic token relationships; Accessibility and themes; Related implementation; Further reading.

Use actual token identifiers. Describe roles rather than freezing theme-dependent values. A token's existence does not establish contrast over every backdrop.

## Pattern

Summary; When to use; Choose the components; Interaction sequence; States and recovery; Content; Accessibility; Related implementation; Further reading.

Document data ownership, cancellation and async failure where relevant. For Dialog, an enabled action closes the shipped component; do not present it as an awaited asynchronous form submission container.

## Guide

Summary; Prerequisites; Ordered tasks; Examples or conceptual mapping; Review checklist; Limitations; Next steps; Further reading.

Migration means incremental adoption in an existing React application unless a specific supported version upgrade was requested. Do not invent earlier Liquidify releases or migration tooling.

## Tone examples

Prefer: “Use a prominent button for the main action. Keep secondary actions visually quieter.”
Avoid: “Unlock stunning native experiences with our powerful button ecosystem.”

Prefer: “The `variant` prop selects a supported visual treatment. SwiftUI modifiers cannot be applied directly to a React component.”
Avoid: “Replace SwiftUI with Liquidify and everything works the same.”

Use sentence case for examples even where Apple uses title case. Prefer meaningful labels such as “Save changes” over “Click here.” Adapt the recommendation and its reasoning, not the source sentence structure.
