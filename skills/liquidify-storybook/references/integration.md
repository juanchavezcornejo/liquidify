# Migration and integration

The library owns Storybook. Liquidify-page consumes its public build. Resolve paths against the active checkouts.

| Concern | Starting point |
| --- | --- |
| Development surface and environment | Library `apps/playground/.storybook/` and `apps/playground/src/lab/LabDecorator.tsx` |
| Consumer-safe build | Library `apps/playground/.storybook-public/`. Check its story and asset allowlists. |
| Authoring and checks | Library `packages/@liquidify/react/src/story-kit/`, `scripts/checks/story_sections.py`, `scripts/checks/story_id_exists.py`, and ADR-0020 |
| Official component guide links | Library `scripts/documentation/template/build.mjs`. Inspect the resource resolver and linked-member routes. |
| Website integration | Site `scripts/build-playground.mjs` and `scripts/generate-component-pages.mts`. Check both official templates and legacy generated pages. |

Before moving stories, inventory the public and development indexes, inbound manager and iframe URLs, docs resources, browser-test callers, and visual baselines. Bind each affected record to its canonical story ID, family, guide URL or member anchor, and scenarios. Preserve IDs for equivalent behavior. Migrate engineering fixtures and test callers together. When a title or explicit CSF ID changes, verify the taxonomy and ID checkers against the emitted index.

For the full rollout, pilot Button, Toggle, Dialog, Slider, and Tabs. Review the rendered public build and copied examples before widening to the remaining families. Verify all 57 ticket records resolve. Use explicit canonical destinations in docs generation. The first recorded story ID can point to a secondary variant or an internal probe.

For a paired local build, use the site’s `sync:playground` script with `LIQUIDIFY_REPOSITORY` set to the intended library checkout. Follow the applicable upstream documentation build and consumer sync workflow when guide resources change. Verify the site under its real base path. Use `/playground/index.html?path=/story/<id>` for the manager, `/playground/iframe.html?id=<id>&viewMode=story` for the canvas, and `/playground/index.json` for the inventory. The bare playground path can open the localized website landing page.

Check docs → manager → canvas and the guide link back. Confirm public output excludes engineering fixtures while development tests still reach theirs. Compare changed baselines to the behavior they cover. Keep ticket updates within the requested scope, preserve history and dependencies, and distinguish implementation evidence from release sign-off.
