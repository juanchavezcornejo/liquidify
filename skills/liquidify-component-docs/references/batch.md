# Batch ownership

Only run a multi-component authoring batch when the user requests it. Inventory, commands and readiness states come from the maintained library documentation, not a hardcoded list in this skill.

The coordinator reads the full declared inventory and creates a work list with existing ready or explicitly registered official templates excluded unless revision was requested. Assign disjoint `docs/components/<slug>/documentation` directories to workers, one active owner per component. Include the user scope, matching package evidence, and the instruction to keep official sources unchanged.

Workers author only their assigned `template.json`, example sources, figure-production sources, assets and receipts. They inspect exported contracts and runtime evidence before making claims. Validation outputs must use isolated workspaces/caches to avoid shared compiler collisions. Workers do not change schemas, renderers, package exports, shared indexes, shared guides, vendor files or public routes.

Workers retrieve, read and record source-section review in an isolated source catalog, then return those records with selected sections and applicability. They never edit the shared catalog. The coordinator validates IDs/URLs and merges evidence without changing its actual retrieval or review status.

The coordinator integrates authored files, runs the shared package build and consumer sync serially, and reviews the combined results. Resolve any missing template capability centrally before asking workers to depend on it. Do not let workers introduce component-specific renderer branches.

Return each component's status, changed paths, evidence, checks, unresolved diagnostics and figure needs. A successful build is not an editorial review. Never blanket-mark the batch ready or publish it. Preserve the full inventory in the final report, including not-authored and draft components.
