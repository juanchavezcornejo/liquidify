# Chromium baseline reconciliation evidence

The product source and tokens were kept unchanged during this investigation. Browser-only overrides isolated the old font-size token values and GroupBox CSS from HEAD.

| Role | HEAD | Current | Current / HEAD |
| --- | --- | --- | --- |
| caption2 | 0.647059rem | 0.618333rem | 0.955605 |
| caption1 | 0.705882rem | 0.680167rem | 0.963570 |
| footnote | 0.764706rem | 0.742rem | 0.970308 |
| subheadline | 0.882353rem | 0.803833rem | 0.911011 |
| callout | 0.941176rem | 0.865667rem | 0.919772 |
| body | 1rem | 0.9275rem | 0.927500 |
| headline | 1rem | 0.9275rem | 0.927500 |
| title3 | 1.176471rem | 1.051167rem | 0.893492 |
| title2 | 1.294118rem | 1.174833rem | 0.907825 |
| title1 | 1.647059rem | 1.360333rem | 0.825916 |
| large-title | 2rem | 1.731333rem | 0.865667 |

At 768×600, Button body text changes 16→14.84px; largeTitle 32→27.7013px. GroupBox padding changes 16→24px. Current root font-size stays 16px.

| Story | Changed RGB pixels, any channel delta >25 | After diagnostic old styles | Exact residual pixels |
| --- | ---: | ---: | ---: |
| action-sheet | 54039 | 0 | 40 |
| button | 42923 | 0 | 37 |
| text | 23649 | 0 | 21 |
| group-box | 40127 | 0 | 34 |

All four prior screenshots reproduce with zero pixels whose channel difference exceeds 25; remaining exact pixel differences are small antialiasing variations among 460800 pixels. GroupBox requires both old typography and old GroupBox rules; typography alone does not explain its intended spacing change.

Generation used the existing Playwright configuration and unchanged screenshot thresholds, Chromium project `visual`, tag `@visual`, two workers and a static Storybook build. Diagnostic images and logs were reviewed from the temporary verification workspace; baseline images are retained in `tests/__screenshots__`.


## Generation and independent review

- Standard Chromium generation completed: 290 passed, 12 intentional skips, 302 collected; exit 0, 1.4 minutes.
- Updated 274 of 286 existing Chromium PNGs, across 41 legacy components. The complete file inventory and image dimensions are in `reactify-baseline-inventory-2026-11-07.json`.
- 56 images changed dimensions: predominantly locator crops whose labels shrink, and TextEditor/TextField full-page captures whose text flow is shorter. No viewport screenshot dimensions changed unexpectedly.
- Independent agent reviewed 19 unique old/new pairs plus four new Table/Navigation state images. Sampling covered small/large viewports, light/dark themes, focused/disabled states, the two largest same-size pixel changes, full-page text editors/fields, and one-pixel control crop changes. No unexplained visual regression was found in those samples.
- Largest same-size differences were SegmentedControl md (25.9%) and Tabs sm (21%); text wrapping removes a description line and shifts the rest of the example. Selected surfaces, icons, badges and content remain intact.
- Additional browser-only old-font diagnostics reproduce TextEditor md at its previous 2318px full-page height (current 2223px) with an exact pixel match.
- GroupBox's larger padding deliberately places more of the later story content below the viewport; the cards retain normal document scrolling and their contents are not internally clipped.
- Source, token values, tests, and screenshot thresholds were not changed during baseline reconciliation. Only Chromium baselines were regenerated; other engine baselines remain outside this refresh.
