# Writing component pages

Read the exported callable declaration, implementation, tests and current metadata before writing. Treat implementation evidence as authoritative for behavior. Use Apple sources to explain design concepts when needed; external documentation does not prove Liquidify behavior.

For templates, keep Header and Usage first, followed by freely named component-specific topics, then Accessibility, API reference, Customization and tokens, and Related guidance. Appearance, Labels and icons, Behavior and states, and Composition are examples of useful topics, not mandatory slots. Omit topics that do not help readers. The legacy page format retains its existing section conventions. Place a useful basic example first. The renderer supplies the import from generated evidence. Preserve established anchors with section aliases.

Explain the decision before the mechanism. Use direct verbs, short paragraphs, and labels that describe an action or result. Name the component when needed; avoid repeating “Liquidify” in every paragraph. Keep SwiftUI comparisons and uncommon details in disclosures.

Use example titles to describe a task. Show exact variant names beside comparative controls. Keep captions, prose and examples consistent. Show actual state transitions when behavior changes over time; a disabled screenshot is not evidence for loading behavior.

Keep responsibilities explicit: a component may request closure or suppress activation; the application owns persistence, validation outcomes, permission checks and task-level feedback. Do not claim automatic confirmation, asynchronous waiting, or accessibility compliance without evidence.

Use generated reference blocks for types, defaults, conditional requirements and token values. Do not retype tables into prose. A teaching example may name a supported value, but compile it against the matching package. Template rich-text `fact` references insert generated facts into prose and tables. The older page format additionally supports structured `claims`; templates do not accept that legacy field.

An accessible name is a design requirement; a particular ARIA prop is not always a TypeScript requirement. Preserve native behavior and distinguish single-line/multiline, native/anchor/asChild, and controlled/uncontrolled contracts where relevant.

English is authoritative. Spanish and French remain explicitly pending until separately reviewed. The website generates their pending representation. Review the final rendered page, prose, code and both figure themes before recording readiness.

Example layout uses `data-doc-example` on the outer element. Add `data-preview="overlay"` when an example opens a dialog, sheet, or another viewport-bound overlay; this reserves enough live preview space. Other examples size to their content. These are documentation layout attributes, not component API props.

Research relevant Apple sections before authoring; follow [research.md](research.md) and select source-backed related references. Record applicability and web differences. Fetching is not reading. Follow Button in Related guidance: internal links may continue with a lowercase connecting word, such as “for longer writing”; the generator supplies exactly one separating space. External references, including Apple HIG and SwiftUI, are links only, without descriptions. Keep source rationale and native/web differences in research evidence. Authoring and package checks reject external descriptions and uppercase or identifier-led continuations. Default to a complete draft preview with final editorial approval pending.

For generated API tables, follow [Readable API references](api-references.md). Use `docs:check:api` before handoff; display labels never replace the callable contract used to compile examples.
