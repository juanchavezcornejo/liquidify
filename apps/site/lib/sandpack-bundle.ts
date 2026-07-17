import buttonFiles from "./generated/sandpack-button.json"

export type SandpackFiles = Readonly<Record<string, string>>

/**
 * Builds a small virtual node_modules tree from the current workspace output.
 * This keeps examples runnable before the packages are published to npm and
 * guarantees the editor demonstrates the same revision as the documentation.
 */
export function getButtonSandpackFiles(): SandpackFiles {
  return buttonFiles
}
