# ADR-0030 — Composed components

- Status: Accepted
- Related: ADR-0016, ADR-0023, ADR-0028

## Decision

Heading, Code, CodeBlock and Figure are public **composed components**. They combine native HTML semantics with existing Liquidify typography and controls. They are not advertised as direct SwiftUI counterparts. The category changes ownership, not quality or support guarantees.

`ComposedProps<E>` extends `LiquidBaseProps<E>` and supplies the native ref and className contract. Compositions own no material, performance, tint or control-size axis. Native attributes remain supported; semantics cannot be silently replaced. Components remain under the normal component directory and retain root/subpath exports, locked specs, tests, stories and every applicable quality gate.

Text is the typography authority. Heading supplies semantic defaults and selects Text's responsive recipes. Code renders Text as code with inherited type metrics and monospaced design. Figure renders plain captions through Text, preserving caller-supplied rich elements. CodeBlock composes Text, Button and Icon; optional highlighting remains separate from presentation.

## Evidence and scope

MUI's [Typography](https://mui.com/material-ui/react-typography/) separates visual style from semantic elements. Its [composition guidance](https://mui.com/material-ui/guides/api/) favors children and narrowly scoped regions. Carbon's [Code snippet guidance](https://www.carbondesignsystem.com/building-blocks/core/components/code-snippet/guidelines) informs copy feedback and local overflow. These sources inspire usage; they do not introduce MUI/Carbon styling dependencies or claim feature parity.

Prose, ContentSection and PageLayout belong to the website. They compose the supported public library primitives and own editorial width, rhythm and document organization.

## Enforcement

The shared-props gate accepts ComposedProps. The material gate forbids compositions from introducing material/perf or Material providers. Existing size, token, native-ref, accessibility, source-fidelity, package and test gates continue to apply. Nonglass classification is explicit and tested; composition is not a blanket exemption.
