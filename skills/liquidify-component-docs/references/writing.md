# Plan and write

Follow maintained `docs/component-documentation/writing.md` and the current source schema. Keep the approved core frame and freely choose the middle topics needed to explain this component's decisions. Omit empty topics.

Before writing, outline the intended tasks, supported choices, application responsibilities, useful examples, source sections and potential figures. This is authoring work; do not add process notes to the published page. Use direct language, meaningful labels and original explanations. Explain when and why before configuration.

Keep the technical facts generated. Accessibility naming guidance does not make aria-label a universally required TypeScript prop. API selections can explain decisions; token selections cannot carry notes or authored values. Follow the maintained Related guidance convention: source IDs retain the relevant Apple references; external entries display only their link. Internal descriptions start with a lowercase connecting word and get their separating space from the generator. Verify the rendered section against Button and confirm selected Apple references are visible. Do not put research rationale in visible external-link descriptions.

Example modules must compile against actual exports and include their local CSS dependencies. Demonstrate real state transitions and native contracts. Explain saving, validation, routing, asynchronous success and failure as application responsibilities where applicable. Source review informs these choices but does not override the implementation.
