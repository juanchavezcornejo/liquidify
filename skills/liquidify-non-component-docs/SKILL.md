---
name: liquidify-non-component-docs
description: Create or revise an English Liquidify-page design article, setup guide, or integration guide and deliver a rendered review draft. Use for a non-component topic or an explicitly requested documentation-tree proposal. Route a single exported component reference to liquidify-component-docs.
---

# Liquidify non-component docs

Start with the choice the reader needs to make or the task they need to finish. Given “Materials”, resolve the foundation article. Given “revise Next.js setup”, resolve the framework guide. Given “document Button”, use `$liquidify-component-docs`. A guide such as Forms may use several components while teaching one end-to-end task.

**Find the page.** Locate Liquidify-page and the sibling library. Inspect the English MDX, localized siblings, navigation metadata, research mapping, figures and any existing examples. Resolve collisions by route and reader intent. Preserve the current place in navigation unless the user requests a tree change. For a review pilot, stage the article in a separate preview checkout and retain existing reviewed text and translations.

**Research the decision.** Use `$liquidify-docs-research` when available to retrieve relevant Apple sections and locate shipped evidence. Read the actual sections and record the applicable principle, its web adaptation, and a specific Liquidify file or runtime observation. A package installation or troubleshooting guide may need package metadata, a reproducible setup and its observed result as primary sources. Recheck registry availability before writing public install instructions. Record version, artifact identity, and unresolved claims in authoring evidence.

**Write and illustrate.** Follow [Editorial choices](references/editorial.md). Use `$liquidify-docs-author` for existing MDX and locale conventions when available. Write the complete English draft, then build the example and any figures the passage calls for. Use public APIs for demonstrated UI and supporting controls. Name application-owned state, labels, announcements, storage and formatting wherever ownership affects the example. Put runnable examples beside the decision and give a specific action and expected observation. Link to the component catalog for prop-level detail.

**Inspect the rendered guide.** Follow [Site integration and review](references/site.md). Deliver the actual preview, editable sources, checks, and outstanding editorial or translation decisions. Technical validation and editorial approval are recorded independently.

**When asked for a tree proposal**, inventory the current English routes once, reconcile navigation and retired destinations, and record proposed gaps separately. Give each row a reader task, proposed location, current URL, action, reason and supporting evidence or open question. A sidebar regroup can retain a canonical URL. For URL changes, trace anchors, incoming links, locales, Markdown, search, sitemap and versioned routes. Present the proposed tree for review before changing site navigation.
