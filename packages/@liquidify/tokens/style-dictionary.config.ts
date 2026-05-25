import type { Config } from 'style-dictionary/types';

/** The three Apple platform variants this package targets. */
export type Platform = 'macos' | 'ios' | 'ipados';

/**
 * All 13 token categories (ADR-0003).
 *
 * Each maps to a `src/raw/<platform>/<category>.json` source file.
 */
export const CATEGORIES = [
  'space',
  'radius',
  'font-size',
  'line-height',
  'letter-spacing',
  'font-weight',
  'color',
  'shadow',
  'duration',
  'easing',
  'z',
  'bp',
  'hit-target',
] as const satisfies readonly string[];

export type TokenCategory = (typeof CATEGORIES)[number];

/**
 * Build a Style Dictionary v4 config for one platform variant.
 *
 * Sources: `src/raw/<platform>/**` (all 13 category JSON files).
 * Outputs:
 *   - CSS custom properties  → `build/web/<platform>/variables.css`  (LQ-303)
 *   - JSON manifest          → `build/web/<platform>/tokens.json`     (LQ-303)
 *   - TS declarations (macOS only) → `build/tokens.ts`               (LQ-303)
 *
 * Transform groups `custom/css` and `custom/ts` must be registered by
 * the caller before invoking `sd.buildAllPlatforms()`.
 *
 * @see LQ-301 — Style Dictionary config (13 categories)
 * @see LQ-302 — pt→rem transform (`pt/rem`, registered in build.mjs)
 * @see LQ-303 — CSS/TS/JSON output targets
 * @see ADR-0003 — rem-primary unit policy
 */
export function makePlatformConfig(platform: Platform): Config {
  const config: Config = {
    source: [`src/raw/${platform}/**/*.json`],
    platforms: {
      css: {
        transformGroup: 'custom/css',
        buildPath: `build/web/${platform}/`,
        prefix: 'lq',
        files: [
          {
            destination: 'variables.css',
            format: 'css/variables',
          },
        ],
      },
      json: {
        transformGroup: 'js',
        buildPath: `build/web/${platform}/`,
        files: [
          {
            destination: 'tokens.json',
            format: 'json/nested',
          },
        ],
      },
    },
  };

  if (platform === 'macos') {
    config.platforms!.ts = {
      transformGroup: 'custom/ts',
      buildPath: 'build/',
      files: [
        {
          destination: 'tokens.ts',
          format: 'typescript/es6-declarations',
        },
      ],
    };
  }

  return config;
}
