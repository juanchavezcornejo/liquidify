# Plan and write

Follow maintained `docs/component-documentation/writing.md` and the current source schema. Keep the approved core frame and freely choose the middle topics needed to explain this component's decisions. Omit empty topics.

Before writing, outline the intended tasks, supported choices, application responsibilities, useful examples, source sections and potential figures. This is authoring work; do not add process notes to the published page. Use direct language, meaningful labels and original explanations. Explain when and why before configuration.

Keep the technical facts generated. Accessibility naming guidance does not make aria-label a universally required TypeScript prop. API selections can explain decisions; token selections cannot carry notes or authored values. Follow the maintained Related guidance convention: source IDs retain the relevant Apple references; external entries display only their link. Internal descriptions start with a lowercase connecting word and get their separating space from the generator. Verify the rendered section against Button and confirm selected Apple references are visible. Do not put research rationale in visible external-link descriptions.

Example modules must compile against actual exports and include their local CSS dependencies. Demonstrate real state transitions and native contracts. Explain saving, validation, routing, asynchronous success and failure as application responsibilities where applicable. Source review informs these choices but does not override the implementation.

## Revise a component page

- Carry forward confirmed component selections, ordering, retained or removed examples, and wording and artwork decisions. Preserve official URLs, anchors, translations and historical snapshots. If a consequential editorial choice remains open, ask a focused question with concrete options.
- Use Button as the depth benchmark. Identify what a developer still needs to learn about choosing the component, implementing a realistic task, built-in behavior and application responsibilities. A page with many examples may need a clearer explanation or a direct link to an existing demo. Choose additions by learning gap.
- Put each editable example beside the decision it illustrates. Give a specific action and observable result. One sortable Table can demonstrate multiple selection and stable IDs together. A second table warrants its own distinct learning objective. After revising a demo, reconcile its title, description, walkthrough, source, links and review prompt.
- Make state ownership observable. Let the reader edit a draft and switch tabs, select projects and sort them, or move a Slider and compare its live and saved values. Identify who stores the value, what survives the interaction and what commits or resets it. Distinguish consumer-provided control names, display formatters and announcements.
- Use matching public Liquidify components throughout the example, including headings, text, lists and supporting controls. Check shared helpers and stylesheets for hand-built equivalents. Use checkbox Toggle for independent choices, DisclosureGroup for expansion and Slider for adjustable ranges.
- Give meaningful variants enough space and context to work. For a vertical Divider, place it between adjacent items in a row tall enough to see it and verify its accessible orientation. Where relevant, exercise open, mixed, disabled and expanded states.
- Keep main sections and API explanations visible under descriptive headings with stable anchors. A DisclosureGroup inside a live example still demonstrates its own interactive behavior.
