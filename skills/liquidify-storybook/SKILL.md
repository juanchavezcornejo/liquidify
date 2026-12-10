---
name: liquidify-storybook
description: Author, organize, or review Liquidify React Storybook examples under the LQ-907 standard. Use for public playground stories, sidebar placement, copyable React source, story IDs, and docs-to-story verification.
---

# Liquidify Storybook

Help a visitor find and try a behavior, and take working React code back to their app when the example is reusable. LQ-907 describes the approved design. Inspect the current public build before claiming a feature already exists.

## Locate the example

Start in the upstream Liquidify checkout. Inspect the public export and types, its stories, and official example modules under `docs/components/<slug>/documentation/`. Check compound components through the current public family API.

For a review, open the public manager and preview, compare the observed behavior with the source, and report findings with story IDs and reproduction steps. For authoring, make the requested upstream change and exercise it in a browser. Keep single-component work scoped to that branch.

Use [the sidebar map](references/sidebar.md) when choosing a destination. For ID migrations, site integration, or catalog-wide work, also read [the integration guide](references/integration.md).

## Design the stories

- Open a component on an editable **Default**. Show one recognizable task with meaningful labels and the primary action in the first viewport, including at narrow widths. Choose controls that change a public prop or visible outcome. A decorative component can demonstrate one useful placement.
- Give each distinct interaction or semantic contract its own searchable name and direct URL. Order Default first, then visual comparisons, interaction and state, and composition. A matrix suits choices people need to compare side by side, such as button surfaces. Add disabled, error, loading, controlled, uncontrolled, and keyboard examples where the public API supports them and they teach a distinct behavior.
- Put compound parts in a working parent. A person searching for SidebarFooter should reach an example showing its purpose inside a Sidebar. Keep engineering probes, callback traces, and regression fixtures accessible in development and CI.
- Give each behavioral story one short prompt with an action and an observable result. For a controlled tab bar, “Select Billing. Its panel opens and the selected-value readout changes to Billing.” For a dialog, exercise the trigger, a meaningful action, dismissal, and focus return.
- Share environment controls for theme, material, backdrop, contrast, direction, viewport, and reduced motion. Verify which settings the current preview implements. Give an environment its own story when it produces a specific outcome worth observing.

## Compose the preview

- Start the canvas with a Liquidify `Heading` containing a `Link` to the official component guide or relevant member anchor. Use the page title as the visible link text. Style the title link without an underline in every state, including hover and focus. Scope this styling to the page heading and retain a visible keyboard focus ring. For example, **Button · Loading and submission** identifies both the component and the story. This heading replaces the separate **Official component guide** link.
- Always use public Liquidify components for the featured example and all supporting UI, including headings, text, links, forms, and controls. Use `Button` for actions, `Toggle` in its checkbox presentation for checkboxes, and `TextField` for text entry. Treat hand-authored native buttons, checkboxes, inputs, selects, textareas, or similar controls in stories or copied examples as defects. Inspect the authored JSX when reviewing this rule. Liquidify components render native elements internally.
- Give the canvas a token-based inset and group related elements inside each example with logical padding, margins, or layout gaps. Keep labels close to their fields and leave visible space between fields, actions, and feedback. In **Loading and submission**, separate the field, Save title action, and status. In **Sorting with selection**, leave space between the table and the surrounding text above and below it. Include the example’s own spacing in the copyable module or its supplied CSS so it survives copying. Use story-kit primitives for outer catalog framing where applicable.
- Let story content reflow to the available preview width. Wrap labels, values, controls, and displayed code, and let grids drop to fewer columns as space narrows. Visual code wrapping must preserve the copied source. Keep content in normal page flow and use the preview page as the vertical scroll surface. Avoid fixed-height scroll panes for result lists, code, or reference content. Give a demo its own scroll area only when scrolling is the behavior it teaches. For exceptionally long output, such as a full MCP response, use a disclosure that expands into the page.
- Show **React source** only when the live example teaches a React implementation that someone can copy into their app. Component, Glass, and Motion examples commonly qualify. Omit the disclosure when the code only builds the playground page itself. The Playground guide, Design tokens pages, and MCP catalog walkthroughs omit it. Keep the MCP walkthroughs’ runnable **Run in Node** code.
- For a reusable React example, place a Liquidify `DisclosureGroup` labeled **React source** after the live example. Render a Liquidify `CodeBlock` inside it and use its built-in keyboard-operable **Copy code** action. Supply consumer-owned labels, including copy feedback, and identify the authored defaults when live controls differ.
- Render the live example and read the displayed source from the same authored module. Include public imports, providers, state, handlers, and required sibling modules or CSS. Reuse a verified docs example when it fits. Keep Storybook scaffolding and private story-kit imports outside copied code.

## Verify the visitor’s path

Find the story in the public sidebar or search. Open its direct URL and follow the linked heading to confirm the guide destination. Change a control and carry out the reviewer prompt. At narrow and wide preview widths, inspect spacing and reflow before and after interaction. Use long labels, unfiltered results, and expanded output where applicable. Confirm that everything remains readable without horizontal overflow and that long content is reachable through page scroll. Check that any nested scroll area belongs to the behavior being demonstrated. Check that the **React source** disclosure appears only for reusable examples. When present, expand it with the keyboard, activate **Copy code**, and run the copied example with its supporting files. Check relevant roles, accessible names, keyboard behavior, and focus. Exercise applicable light/dark, RTL, and reduced-motion cases. Check for console and hydration errors at mount and after interaction.

Report the story IDs, build tested, observed outcomes, and unverified cases. Production claims require checking the deployed URL.
