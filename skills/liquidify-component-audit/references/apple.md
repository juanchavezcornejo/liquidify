# Apple evidence and mapping

`apple-sources.json` preserves all 884 normalized URLs recovered from 407 files in the declared current-skill and linked-project scope on 2026-11-23. Its source-root aliases are `library:/`, `site:/`, `codex-skills:/` and `agent-skills:/`; resolve them against the active installations. Original URL variants, origin lines/JSON pointers, stored records and retrieval hashes remain traceable. This is a discovery index, not a reviewed requirement set.

The recovery found 88 registered Apple sources; all were retrieved. Fifty-one site-source hashes differed from stored values. A hash difference may reflect formatting or content changes and does not itself establish a changed rule. Page co-occurrence for 37 of 57 components suggests where to research, not verified applicability. Only three components had explicit template references at recovery time. Do not turn missing templates into a finding that no docs exist.

## Select sources

Search by component slug/name in the index and inspect relevant primary source sections. Start with the specific HIG component page and SwiftUI type; use foundations only for cross-cutting requirements. If an HTML page is a JavaScript shell, use Apple's `.md` endpoint where available. Keep fetched source bytes in the audit evidence directory, outside the maintained source catalogs; do not call `docs:sources fetch/review` merely to create an audit receipt.

For each scored Apple/SwiftUI criterion, record the canonical Apple URL, content SHA-256, retrieved date through its evidence item, selected section, direct/related relationship, expected web adaptation and reviewed status. Cite the exact section that supports the expectation. Record API/platform availability where relevant. A generic HIG link cannot establish Dialog focus behavior or Slider callback semantics.

Apple governs design intent and native concepts. React, HTML, WCAG and ARIA govern browser contracts. Native SwiftUI behavior does not prove React behavior, exact prop-name parity is not a requirement, and Apple's aesthetic examples cannot waive an applicable WCAG requirement. Verify actual shipped Liquidify behavior with matching declarations and runtime evidence.

## Seven areas

Purpose/hierarchy, material/appearance, interaction/state, accessibility/preferences, adaptive layout/localization, motion/feedback, and conceptual web adaptation each contribute equally. For a component without a meaningful Apple counterpart, review and explain the inapplicable mapping rather than inventing one. Applicable unresolved mappings remain untested. Cross-reference underlying findings across both lenses without duplicating them.

## Current primary references

- https://developer.apple.com/design/human-interface-guidelines
- https://developer.apple.com/documentation/swiftui
- https://developer.apple.com/documentation/technologyoverviews/liquid-glass
- https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass
- https://react.dev/reference/react and https://react.dev/learn/you-might-not-need-an-effect
- https://html.spec.whatwg.org/multipage/
- https://www.w3.org/TR/WCAG22/ and https://www.w3.org/WAI/ARIA/apg/

These entry points locate evidence; audit-specific selected sections and hashes are still required. Existing valid `useContext` or `forwardRef` usage is not a runtime defect merely because a newer React pattern exists.
