# Figure production

## Display contract

`content/media/figures.json` has schemaVersion 1 and a `figures` object keyed by stable ID. Each entry carries title, description, caption, alt, aspect (`wide` or `standard`), status (`planned` or `ready`), and nullable asset. A ready asset has `src`, optional `darkSrc`, `width`, and `height`. Serve local assets from `/images/docs/`. Keep both theme variants the same intrinsic dimensions. Never mark a missing file ready.

`DocFigure` renders a semantic figure and caption. Planned entries show a labeled, responsive slot, not a broken image. Production prompts are never imported by this component.

## Brief contract

`content/media/figure-briefs.json` records each figure's page route, medium (`illustration`, `capture`, `diagram`), objective, composition, theme, evidence paths, production instructions, optional generation prompt, and acceptance criteria. Captures identify exact component props and states; diagrams identify token names and data sources. Do not hard-code color values based on an Apple screenshot.

Use a coherent visual vocabulary: quiet neutral background, readable hierarchy, restrained glass, generous separation, one teaching objective per figure. Wide comparisons use 16:9; anatomy/palette diagrams use 4:3. These ratios describe the frame, not component geometry.

## Technical capture

Render supported Liquidify components with their aggregate styles. Use a fixed viewport and known theme. Inspect actual rendered output before capture. Capture keyboard focus using keyboard interaction; capture hover using a pointer. A disabled state must be an actual disabled control. Keep text and controls unobscured. Document browser/version and viewport in the completed brief.

## Generated illustration

Describe composition, materials, lighting, palette and empty space. Keep diagram labels and token names out of raster generation; add them as semantic HTML or vector overlays if needed. State that the result is conceptual. Preserve this distinction in captions.

## Replacing the placeholder

Keep its ID. Add the local asset path and intrinsic dimensions, set status to ready, and revise the alternative text after inspecting the result. For diagrams with complex information, keep the same information available in nearby prose or a table. Verify no broken assets, layout shifts, clipped text or theme-specific loss of contrast.
