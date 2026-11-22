# Composition and validation

Use component variants and exported tokens for appearance. Keep reusable geometry in Liquidify layout primitives; application code owns content, routing, translations, and persistence. Avoid inline styling and custom viewport calculations that duplicate layout behavior.

Give controls accessible names, retain native form behavior, and test focus movement and dismissal for overlays. Test both controlled and uncontrolled examples when changing state ownership. A compiled example does not prove keyboard behavior or accessibility.

For adaptive layouts, retrieve NavigationSplitView rather than assuming historical AdaptiveAppLayout imports exist. Check narrow and wide viewports, light and dark themes, and content overflow. Use Theme's documented type prop for scheme selection.

Run the project's established type, build, styling, interaction, and accessibility checks. Summarize actual results. If an API is missing, identify the gap and use supported composition only when it still meets the user's intent.

Packaged examples use an explicit indigo prominent button and a semantic Section header. Default accent labels and small secondary section titles require contrast verification on the chosen background. NavigationSplitView supplies navigation landmarks; avoid nesting a second identically named nav in its navigation slot. Theme selects color scheme but does not paint an application background.
