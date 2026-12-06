import { execFileSync } from "node:child_process"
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
  stories: ["../catalog/*/*.stories.tsx"],
  // Public builds receive only consumer-safe assets. In particular, the
  // repo-root __screenshots__ reference captures are never mounted here.
  staticDirs: ["../public"],
  core: {
    disableTelemetry: true,
  },
  viteFinal: async (viteConfig, { configType }) => ({
    ...viteConfig,
    // Storybook is emitted inside the main Vercel deployment at /playground.
    // An explicit base keeps every manager, preview, and static-asset URL
    // correct when the app is not hosted at the origin root.
    base: "/playground/",
    plugins: [
      ...(viteConfig.plugins ?? []),
      {
        name: "liquidify-mcp-recordings",
        resolveId(id) {
          if (id === "virtual:liquidify-mcp-recordings") return `\0${id}`
        },
        load(id) {
          if (id !== "\0virtual:liquidify-mcp-recordings") return null
          const records = execFileSync(
            process.execPath,
            [resolve(repositoryRoot, "packages/@liquidify/mcp/scripts/storybook-recordings.mjs")],
            { encoding: "utf8" },
          )
          if (configType === "DEVELOPMENT") return `export default async () => (${records})`
          const asset = this.emitFile({ type: "asset", name: "mcp-recordings.json", source: records })
          return `export default async () => {
            const response = await fetch(import.meta.ROLLUP_FILE_URL_${asset})
            if (!response.ok) throw new Error("Could not load MCP recordings: " + response.status)
            return response.json()
          }`
        },
      },
    ],
    resolve: {
      ...viteConfig.resolve,
      alias: [
        // The website must build from a clean checkout, before publishable
        // package `dist/` folders exist. Exact-match aliases leave documented
        // CSS/JSON subpaths on their normal package-export paths while making
        // runtime imports independent of package build order.
        { find: /^@liquidify\/react$/, replacement: resolve(repositoryRoot, "packages/@liquidify/react/src/index.ts") },
        { find: /^@liquidify\/glass$/, replacement: resolve(repositoryRoot, "packages/@liquidify/glass/src/index.ts") },
        {
          find: /^@liquidify\/motion$/,
          replacement: resolve(repositoryRoot, "packages/@liquidify/motion/src/index.ts"),
        },
        ...(Array.isArray(viteConfig.resolve?.alias) ? viteConfig.resolve.alias : []),
      ],
    },
  }),
}

export default config
