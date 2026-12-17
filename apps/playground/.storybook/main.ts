import { existsSync } from "node:fs"
import { resolve } from "node:path"
import type { StorybookConfig } from "@storybook/react-vite"

// Storybook 10 loads this config as native ESM, where `__dirname` is undefined;
// `import.meta.dirname` (Node 20.11+) is the ESM equivalent.
const SCREENSHOTS_DIR = resolve(import.meta.dirname, "../../../__screenshots__")

const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.@(ts|tsx)", "../../../packages/@liquidify/*/src/**/*.stories.@(ts|tsx)"],
  // Serve the mountain backdrop from the playground public directory.
  // Also serve the repo-root `__screenshots__/` real iOS captures at `/screenshots/`
  // so the Fidelity Board can pin them beside the live engine (LQ-514). They stay
  // gitignored at the repo root — no 15M copy into the app — so they never exist
  // on a fresh checkout (CI); Storybook hard-crashes if a staticDirs path is
  // missing, so this entry is conditional on the directory actually being there.
  staticDirs: [
    "../public",
    ...(existsSync(SCREENSHOTS_DIR) ? [{ from: "../../../__screenshots__", to: "/screenshots" }] : []),
  ],
  core: {
    disableTelemetry: true,
  },
}

export default config
