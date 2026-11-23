# Annotated authoring example

`template.json` is a complete small Text page in draft form. It is valid JSON; these annotations stay outside the authored data.

- `header` supplies the summary and introduction. The import is generated from actual exports.
- `sections[0]` is Usage. Its `example` block refers to `examples/basic.tsx`; the source also feeds compilation, the editor, and captures.
- `semantics` is a freely named middle topic. Its nested `elements` subsection demonstrates heading hierarchy and a rich-cell editorial table.
- The note explains application responsibility. The disclosure inserts `children`'s generated type through a `fact` node.
- The closing core sections preserve the agreed reading order. API shows the selected props with generated compact facts. Tokens are discovered automatically from component usage.
- An empty token selection uses automatic component token discovery. A component with no public token usage omits the table. Token selections order names; they do not supply notes or values.
- Related guidance and generated Source links share the final section. No handwritten GitHub path is required.
- Figures are omitted because the example is sufficient. Add a figure brief only when it would teach something the live example does not.

To try it, scaffold `text` in an isolated checkout, copy this template and its examples into `docs/components/text/documentation/`, and change `$schema` to `../../../component-documentation/template.schema.json`. Follow the commands in [templates.md](../templates.md). Do not mark it ready until its rendered prose, examples, and applicable figures are reviewed.

The [Toggle exercise](../template-fixtures/toggle/template.json) is a larger subagent-authored fixture with local CSS, controlled state and multiple presentations. It is kept outside the public component inventory and requires no renderer changes.

The example intentionally has no selected Apple sources and therefore reports a research diagnostic. A real draft must retrieve and read suitable official guidance, add source-backed related references, and record applicability and web differences. See [research.md](../research.md). This example does not claim source or editorial approval.
