---
name: liquidify-docs-author
description: Write or revise Liquidify documentation using researched Apple concepts and verified Liquidify behavior. Use for documentation guidance pages, foundations, patterns, adoption guides, and SwiftUI-to-React explanations.
---

# Author Liquidify documentation

Read the page repository instructions, the requested page, its map entry in `content/research/apple-liquidify-map.json`, and the relevant installed Liquidify evidence. If evidence is missing, research that topic first; `$liquidify-docs-research` can help when available. Do not claim that every mapped feature exists.

Read [editorial templates](references/editorial.md) for page structure and [repository integration](references/integration.md) before editing MDX or translation state.

Write original, formal, useful guidance. Explain the component's purpose and the user's task before its configuration. Use direct instructions, sentence case, short paragraphs, specific examples, and appropriate qualifications. Avoid promotional claims, emojis, em dashes, invented API props, and renamed copies of source passages.

Apple supplies design ideas; shipped Liquidify determines behavior. Carbon is only an internal website-tree reference, not an editorial or implementation authority. Keep Carbon URLs in internal tree/reference metadata, never in published pages or author TODOs. A brief, unlinked acknowledgment of the tree's origin is acceptable. State meaningful differences explicitly. Never copy native point values into CSS or infer automatic platform adaptation, accessibility compliance, or performance guarantees.

Use clean page titles without the `(codex)` suffix. Preserve existing routes, navigation order, and stable anchors. Keep design and usage guidance here; link to `/components/<slug>` for API tables and interactive examples. Verify the catalog's claims against the installed library when they conflict. Record out-of-scope defects in research findings rather than widening the edit.

Place runnable examples beside the choice they illustrate, or link directly to the existing example. Tell readers what to try and what result to expect. Choose depth from the learning gap and carry confirmed editorial decisions forward.

Use public Liquidify components for the demonstrated UI and supporting controls, including shared examples. Explain who supplies visible labels, accessible names, announcements and formatting. For stateful tasks, show which value changes immediately and which action saves or resets it. Use supported React imports and actual tokens in examples. Explain application-owned behavior, such as saving data or routing, separately from component behavior. Import the aggregate stylesheet in standalone examples. Follow the repo's no-inline-style rules.

Add relevant Apple and project implementation source links under Further reading. Do not link to Carbon. The independent fan implementation disclaimer is established in About Liquidify; do not repeat it in every section.

For figures, use stable `<DocFigure id="..." />` references and request briefs with `$liquidify-docs-visuals` when available. Keep prompts and implementation instructions out of published reader flows.

Finish with a concise account of changed pages, evidence gaps, and checks actually performed. Run requested verification, not an unrelated test suite. Never report translations, images, or unsupported capabilities as complete.
