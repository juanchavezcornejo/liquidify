# ADR-0031 — Original Liquidify icon catalog

- Status: Accepted for v0.1.0
- Related: ADR-0023, LQ-906, LQ-913

## Decision

Liquidify bundles original SVG artwork for 207 interface concepts in the existing Icon registry. The catalog uses hyphenated canonical names. `ICON_CANONICAL_NAMES` and `ICON_NAMES` enumerate the same registered names. The registered name also identifies the SVG in `data-icon`. Fourteen earlier Lucide-derived drawings were independently redrawn. The first-party catalog extends the registered-name path of Icon and its existing root and subpath exports. Applications can continue to supply their own SVG or use controls with arbitrary ReactNode artwork.

The catalog uses monochrome currentColor and the existing token sizes. Registered artwork uses a 24 × 24 viewBox. Consumers select logical direction variants using the closest content direction. Physical arrows, media controls and numbers retain their authored orientation. The application supplies the accessible name of a meaningful icon or of the control containing a decorative icon.

## Artwork and distribution

The versioned mapping in [docs/icons/catalog.tsv](../icons/catalog.tsv) pairs each original glyph with its design reference. Apple names appear in the review mapping. Liquidify names define the package API. The package records glyph authorship and licensing in its provenance manifest under the existing package LICENSE. Apple artwork is rendered by macOS in the local reviewer and is excluded from package and website assets.

The registry travels with Icon. Consumers whose imports omit Icon and its transitive dependents must tree-shake it. CodeBlock shares the same copy and checkmark drawings through its fixed clipboard control, keeping the catalog out of that entry. Required names resolve in packed library, documentation, website and Storybook use. The release evidence includes bundle measurements, browser geometry and an artwork review.

[Apple interface icon guidance](https://developer.apple.com/design/human-interface-guidelines/icons) · [Apple reading direction guidance](https://developer.apple.com/design/human-interface-guidelines/right-to-left) · [LQ-906](https://app.notion.com/p/4213d5cb95dd81159e63fd6fc8e70d93)
