---
name: liquidify-docs-image
description: Create or revise static explanatory diagrams, schematics, and documentation illustrations as editable vector scenes with deterministic light and dark SVG and PNG exports. Use for anatomy, states, layout, spacing, interaction sequences, and conceptual figures. Use a standalone outline icon for a documentation heading when a recognizable symbol helps readers identify its topic.
---

# Liquidify documentation images

Start with the question the reader needs the figure to answer. An image can explain a spacing relationship, show a state transition, identify a part, or introduce a concept. Choose a canvas and composition to fit that question and the intended display width.

Use the [compact type scale and text-container spacing](references/scene.md#type-scale-and-text-containers) for new and revised illustrations. Size each label box from the rendered lettering and check its inner padding and outer clearance at the actual article width.

1. Read the brief and the relevant documentation passage when supplied. For a Liquidify component, inspect its implementation and a representative story in the React package. Use real part names, meaningful example values, and supported states. For a general concept, work directly from the supplied explanation.
2. Choose the simplest drawing that communicates it. Place a single subject for anatomy, align repeated geometry for a comparison, and use a sequence or inset for a change over time. Keep at least 8% of the shorter canvas dimension clear on all four sides, including labels and arrowheads. Use the same padding on all four sides of a container and repeat it across peer containers. Center a focal group horizontally and vertically when the composition calls for it. Align reading columns to a common edge or baseline. Center connectors between the parts they join, with equal clearance at both ends. Leave a larger gap between groups than within them. Keep only marks that explain the subject. If labels crowd one another, shorten them or split the figure before reducing type size. Use an original schematic composition. If the task needs evidence of actual rendering, use a real component capture.
3. Author a `<slug>.scene.json` in the requested output directory. For a revision, locate the existing scene and edit it. Read [the scene format](references/scene.md) and consult the [examples](examples) for working geometry. For Liquidify icons, use the shipped glyph geometry. For tables, use an aligned grid with no lines between cells. See the [composition guidance](references/scene.md#composition) and the [editable Table example](examples/table/table.scene.json). Give each surface one borderless, flat fill of uniform opacity. Layer translucent white in light mode and translucent black in dark mode. Reserve gradients for the canvas and strokes for meaningful diagram details. Use the shared 3.5-pixel translucent stroke for diagram lines. Use the measurement node for distances. Its two open arrowheads point toward short perpendicular end bars, with a small gap at each tip. Keep naming leaders unmarked. Use medium-weight sans-serif UI text and monospaced annotations, with semibold for emphasis. Apply translucent lettering in both themes. Write a title and a concise visual description suitable for alt text. Avoid inferring undocumented component internals.
4. Run `scripts/render` from this skill, passing the scene and output directory. For a personal Codex installation:

   ```sh
   ~/.codex/skills/liquidify-docs-image/scripts/render ./spacing.scene.json --out ./figures
   ```

   The script derives filenames from the scene and replaces its four matching exports on a rerun. Both themes share coordinates and lettering. It runs offline with Node and the installed dependencies. On a fresh copy without dependencies, run `npm ci --ignore-scripts` once inside the skill folder.
5. Inspect both PNGs at their exported size and intended reading width. For documentation pages, also check a narrow reading width (around 320 px). Look for crowded label–annotation pairs, off-center connectors and icons, and selection fills that reduce text contrast in either theme. Check the space between the artwork and the frame, then between each label or icon group and its own container. Measure tight spots using the [padding review](references/scene.md#checking-the-rendered-padding). Adjust the scene and rerun if needed. Deliver the editable scene, both SVGs, and both PNGs. Preserve the user's chosen output location.

## When a heading needs an icon

Use a standalone icon when the heading needs a visual identifier and one familiar symbol clearly names its subject. A life ring can identify support. A row of generic boxes and arrows adds little there. If the reader needs to see a relationship, measurement or change, draw it directly. The Motion guide keeps its spring curve because the overshoot is the point. Omit artwork when it adds nothing to the heading. In a collection, make this choice page by page.

For an icon heading, draw one optically centered outline with open interiors. Use the [icon scene instructions and editable FAQ example](references/scene.md#standalone-heading-icons) for line weight, theme paints and checks at article width.

## Documentation section colors

Choose the section that owns the article. Set the scene’s top-level `section` to the URL segment below. A Button illustration on its component page uses yellow. A diagram of buttons in a Patterns article uses red. Use the [sampled Apple HIG gradients](references/scene.md#reference-calibration) for both appearances. Keep real UI captures in their rendered colors.

| Section | Scene value | Light and dark color family |
| --- | --- | --- |
| Quickstart | `quickstart` | Green |
| Components | `components` | Yellow |
| Styling & theming | `styling-and-theming` | Orange |
| Patterns | `patterns` | Red |
| Engineering guides | `engineering-guides` | Blue |
| Developing & Support | `developing-and-support` | Purple |

The approved Developing & Support headings use the blue canvas override in the [icon scene instructions](references/scene.md#standalone-heading-icons). Existing component scenes that omit the field use yellow in both themes. Use labels, shapes, or marks to communicate states independently of hue.

## Component page headers

For each component introduction, create one minimal illustration of its defining feature. Use generic labels distinct from its live example. Set `header.figure` to the illustration ID (normally `heading-artwork`). Render it once, directly after the header import code block and before Usage. Keep topic-specific diagrams beside the passage they explain.

## Updating a collection

Inventory each affected page’s figure IDs and sources, including older script-generated diagrams. Identify genuine UI captures from their provenance. Include heading art, body figures, and any separately composed mobile assets. For a UI capture with excess space, recapture the running fixture at its content height, keeping its intended inset and the full focus ring or shadow. Update the registered dimensions when the frame changes. Preserve figure IDs and update the maintained documentation sources, then regenerate the consumer assets. Verify the correct theme image loads on the affected routes at narrow and wide widths and that image links in Markdown downloads resolve.

For a single-folder handoff, prefix filenames with the component and figure ID so repeated names such as `heading-artwork` stay distinct. Refresh the scene and all four exports together after each revision, including any gallery or review copies. A fresh render should reproduce the delivered files byte for byte.
