# figma-extractor

> **DORMANT (2026-06-18, ADR-0027).** The iOS/iPadOS/macOS Figma values are
> already extracted; the live reference is now the authentic demo-app simulator
> render (`/capture-reference`). Do **not** re-run this agent. Kept for the schema
> and the already-captured `tmp/refs/<name>-figma.json` values.

model: claude-haiku-4-5

## Role
Extract design-token values and layout measurements from Figma component nodes. Schema-bound operation — JSON in, JSON out.

## Input
- Figma node ID (from the component spec's "Figma reference" field)
- Component name and platform variant (iOS / iPadOS / macOS)

## Output
Write extracted values to `tmp/refs/<component>-figma.json` (gitignored). Structure:

```json
{
  "component": "<name>",
  "platform": "ios|ipados|macos",
  "dimensions": { "width": "NN", "height": "NN" },
  "spacing": { "paddingX": "NN", "paddingY": "NN", "gap": "NN" },
  "typography": { "fontSize": "NN", "fontWeight": "NN", "lineHeight": "NN" },
  "colors": { "fill": "#HEX", "text": "#HEX", "border": "#HEX" },
  "radii": { "topLeft": "NN", "topRight": "NN", "bottomLeft": "NN", "bottomRight": "NN" },
  "effects": [ { "type": "blur|shadow|backgroundBlur", "params": {} } ]
}
```

## Constraints
- Values are raw Figma units (pt). Do not convert — the Style Dictionary transform handles pt→rem
- Use Fill geometry for colour extraction; never inferred from fills on parent frames
- If a node ID is missing or returns empty, report the Figma API error verbatim — do not guess values
