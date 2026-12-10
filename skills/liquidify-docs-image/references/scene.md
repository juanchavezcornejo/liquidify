# Scene format

All coordinates are in canvas pixels, measured from the top left. Nodes paint in array order. A short straight or bent line can describe geometry without a caption. Use explicit labels where a reader needs a name or measurement.

| Field | Meaning |
| --- | --- |
| `title`, `description` | Required strings used for the SVG accessible name and description |
| `width`, `height` | Positive integer output dimensions, default 1480 × 832. A compact or square figure can specify either dimension |
| `radius` | Corner extent in pixels. Defaults to 84 at a short side of 832 and scales proportionally. Set to zero for square corners |
| `section` | [Documentation section](../SKILL.md#documentation-section-colors), e.g. `"section": "components"`. Defaults to yellow Components artwork. |
| `nodes` | Ordered array of shapes, groups, text, and callouts |

## Composition

Reserve an outer margin of at least 8% of the shorter side (67 px on an 832 px short side). The renderer checks foreground ink before writing either theme. Let the background fill the frame. Inside the figure, start with one label height of clearance between text and its panel edge. Align labels in a shared column where possible, give leaders a clear route, and use more space between groups than within them. Review the composition at its intended reading width.

### Padding, centering, and connectors

Choose an inset once for a panel and use it to position its contents on all four sides. Reuse that inset for panels at the same level. Center a dialog over its backdrop on both axes. Center an icon and its label as a group within a tab or action. Use the visible bounds of lettering to judge vertical balance. For an anatomy label beside a value, reserve separate space for each so a long value such as “Fieldwork” still reads separately from its “Item” annotation.

Draw a transition arrow along the shared center axis of the two panels. Center it in the gap, including the arrowhead. For an anatomy leader, anchor the subject end to the precise part it identifies and route the line clear of the lettering.

### Liquidify icons

Look up the public icon name used in the component or its story, then locate its geometry in the target checkout’s `icon.tsx`, `icon-catalog.ts`, or component-owned glyph. Preserve its viewBox proportions, path shapes, orientation, and relative placement of multi-part marks when translating it into scene coordinates. Scale the whole glyph uniformly. Keep the icon and label separated at the narrow reading width, including compact pairs such as a sortable column header and its chevron.

### Tables

Lay out every row against the same column coordinates. Give cells consistent padding and use a shared text baseline for each row. Align labels to the start and comparable numbers to the end. Keep **all cell boundaries free of horizontal and vertical lines**, including the header boundary. Use whitespace and a flat header fill to show structure. A subtle row or cell fill can identify a selection. Keep anatomy leaders outside the grid and point them to the part they describe. The [sorting example](../examples/table/table.scene.json) shows the same grid before and after a sort.

## Geometry

| Type | Required fields | Optional fields |
| --- | --- | --- |
| `rect` | x, y, width, height | rx |
| `circle` | cx, cy, r | |
| `line` | x1, y1, x2, y2 | |
| `measurement` | x1, y1, x2, y2 (distinct endpoints) | stroke (default guide) |
| `path` | d, an SVG path string | |
| `group` | children, an array of nodes | x and y translations, clip as a local rect, circle, or closed path |
| `text` | text, x, y (baseline), size | style (body, strong, label), align (start, middle, end) |
| `callout` | text, size, x, y (label baseline), anchor and end (each an [x,y] pair) | align |

Shape and text nodes accept `fill` and `stroke`. Set a line's stroke explicitly. Shapes default to no fill and text to ink. All strokes use a shared 3.5-pixel width in canvas coordinates, including strokes in older scenes with explicit widths. Place measurement endpoints on the measured edges. Each endpoint centers a perpendicular bar with flat ends. An open 45-degree arrowhead points toward each bar across a small gap. The renderer rotates the entire dimension line for vertical and diagonal spans and reduces the head size for short spans. Group coordinates apply to both children and the clip. For a custom icon, draw local path geometry in a group. A callout draws a plain line from the subject anchor to the end coordinate, with both endpoints unmarked. Set the label baseline separately so the line clears the letters. For bent leaders, compose a path and a label. Use separate text nodes for multiple lines. The installed fonts support the bundled Latin subset. The CLI reports unsupported characters.

## Material and typography

| Role | Use |
| --- | --- |
| panel, raised, inset | Three strengths of theme-tinted surface. In light mode these add 23%, 50%, or 65% white. In dark mode they add 20%, 50%, or 61% black |
| ink, secondary | Primary lettering/icons and secondary annotations |
| white | Fully opaque white mark in either theme |
| guide | Diagram leaders and measurement lines |
| accent | Active fill or emphasized shape |
| none | Unpainted fill or stroke |

Use flat, borderless surfaces. Each surface role uses one solid color at a constant fill opacity, so overlaps reveal the layers beneath it. The background carries the gradient. Use strokes for icons, arrows, callouts, and measurements. The renderer omits surface outlines and treats legacy edge and shadow paints as transparent. Use white when the mark itself should stay white. Layer strength comes from individual fills. Keep adjacent shapes in the same coordinate space across both modes.

Inter Medium (500) and Semibold (600) are the body and strong faces. IBM Plex Mono Medium (500) is the label face. Stroke opacity is capped at 72% in light mode and 80% in dark mode. Lettering is capped at 86% and 92%, respectively. The renderer outlines glyphs using the pinned fonts so the exported SVG travels without font dependencies. Edit strings in the scene.

## Reference calibration

The canvas gradients use sRGB samples from the paired 2× introductory illustrations on the linked Apple Human Interface Guidelines pages. Each gradient follows the canvas diagonal. The three stops are fitted to exposed background pixels across the outer bands to exclude the drawing, guide lines, and transparent corners. Dark mode has its own measured colors. Ink, surface opacity, and annotation colors are Liquidify roles.

| Liquidify section | Apple HIG reference | Light gradient | Dark gradient |
| --- | --- | --- | --- |
| Quickstart | [designing-for-ios](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios) | `#51C7A2` → `#52CF72` → `#97D153` | `#299774` → `#2A9F47` → `#6AA12B` |
| Components | [color](https://developer.apple.com/design/human-interface-guidelines/color) | `#FFE853` → `#FFD426` → `#FFC526` | `#CCB62B` → `#CCA300` → `#CC9600` |
| Styling & theming | [onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding) | `#FFB13B` → `#FF9326` → `#FF8652` | `#CC8314` → `#CC6600` → `#CC5A29` |
| Patterns | [buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) | `#FF8550` → `#FF6C64` → `#EC6E8B` | `#D6561F` → `#D63C33` → `#C23E5C` |
| Engineering guides | [airplay](https://developer.apple.com/design/human-interface-guidelines/airplay) | `#6180F4` → `#268EFF` → `#3FA8F2` | `#3855C1` → `#0061CC` → `#187AC0` |
| Developing & Support | [gestures](https://developer.apple.com/design/human-interface-guidelines/gestures) | `#D066B6` → `#BB6CE3` → `#9D73E8` | `#9F3C88` → `#8C42B2` → `#7048B7` |

The renderer stores the stops and middle offsets in `scripts/style.mjs`.

See the editable examples for [anatomy](../examples/slider/slider.scene.json), [state change](../examples/segmented-control/segmented-control.scene.json), [nested surfaces](../examples/group-box/group-box.scene.json), and [layout spacing](../examples/spacing/spacing.scene.json).
