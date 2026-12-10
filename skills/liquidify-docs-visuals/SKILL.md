---
name: liquidify-docs-visuals
description: Plan documentation figures for Liquidify, add visible figure placeholders, and prepare image-generation prompts, component captures, or token-driven diagrams. Use for design, component, pattern, and token documentation visuals.
---

# Liquidify documentation visuals

Read the destination page and its verified implementation evidence. Read [figure production](references/figures.md) for the manifest and brief contract.

Choose the medium by the question the image answers:
- Capture actual Liquidify for component anatomy, variants, interaction states and theme comparisons.
- Use SVG or code-driven diagrams for token relationships, measurements and interaction sequences. Derive values from shipped tokens; keep labels selectable or in captions when practical.
- Use generated illustrations for conceptual material, mood and editorial introductions. Label conceptual illustrations clearly; never present generated controls as screenshots or proof of supported behavior.

Add a figure when it explains something prose or a live example cannot show clearly. The rendered image uses Liquidify Figure with its standard gray caption, responsive sources, alt text and light/dark variants. Omit a clickable image wrapper and “View full-size diagram” link.

Add `<DocFigure id="stable-topic-purpose" />` at the point where it supports the text. Keep the detailed prompt in authoring data, separate from the reader-facing caption. The current task defaults to briefs and placeholders; generating or capturing finished assets happens when requested.

For each brief, state the learning objective, composition, aspect ratio, theme, caption, alt text, evidence, production method and completion criteria. Use original Liquidify examples, without Apple logos, device mockups, copied screenshots or branded assets unless separately requested and appropriate.

Use the available image generation tool/skill for requested raster illustrations. Use actual browser captures for UI evidence and code-native assets for precise diagrams. A missing tool is a reason to retain the brief, not to fabricate a completed asset.

On delivery, distinguish planned visuals from produced assets. When replacing a placeholder, inspect the finished image, update its alt text to the actual content, set dimensions and asset paths, and verify both themes and narrow layouts when verification is requested.

When reference artwork is authorized, create an original provisional asset for content review and link its replacement ticket in the review handoff. Carry settled artwork decisions forward and track wording approval independently of final artwork sign-off.
