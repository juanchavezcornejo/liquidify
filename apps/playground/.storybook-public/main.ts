import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import type { StorybookConfig } from "@storybook/react-vite"

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..")

/**
 * Consumer-safe Storybook configuration for liquidify.dev/playground.
 *
 * This is intentionally an allowlist instead of a broad glob with exclusions:
 * development-only fixtures live beside library sources and must never become
 * public merely because a new internal story file was added.
 */
const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: [
    "../src/stories/**/*.stories.@(ts|tsx)",
    // Regression fixtures contain private test/debug controls, not public examples.
    "../../../packages/@liquidify/react/src/components/**/!(*.regressions).stories.@(ts|tsx)",
    "../../../packages/@liquidify/react/src/icon.stories.@(ts|tsx)",
  ],
  // Public builds receive only consumer-safe assets. In particular, the
  // repo-root __screenshots__ reference captures are never mounted here.
  staticDirs: ["../public"],
  core: {
    disableTelemetry: true,
  },
  viteFinal: async (viteConfig) => ({
    ...viteConfig,
    // Storybook is emitted inside the main Vercel deployment at /playground.
    // An explicit base keeps every manager, preview, and static-asset URL
    // correct when the app is not hosted at the origin root.
    base: "/playground/",
    resolve: {
      ...viteConfig.resolve,
      alias: [
        // The website must build from a clean checkout, before publishable
        // package `dist/` folders exist. Exact-match aliases leave documented
        // CSS/JSON subpaths on their normal package-export paths while making
        // runtime imports independent of package build order.
        { find: /^@liquidify\/react$/, replacement: resolve(repositoryRoot, "packages/@liquidify/react/src/index.ts") },
        { find: /^@liquidify\/glass$/, replacement: resolve(repositoryRoot, "packages/@liquidify/glass/src/index.ts") },
        { find: /^@liquidify\/motion$/, replacement: resolve(repositoryRoot, "packages/@liquidify/motion/src/index.ts") },
        ...(Array.isArray(viteConfig.resolve?.alias) ? viteConfig.resolve.alias : []),
      ],
    },
  }),
}

export default config
