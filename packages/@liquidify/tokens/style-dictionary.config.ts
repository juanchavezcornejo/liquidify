import type { Config } from 'style-dictionary/types';

/** The three Apple platform variants this package targets. */
export type Platform = 'macos' | 'ios' | 'ipados';

/**
 * All token categories (ADR-0003 baseline of 13 + glass-engine added by
 * ADR-0006 for L1 SVG refraction filter parameters; font-family added by
 * LQ-530 for the default web-neutral sans stack; opacity added by LQ-733
 * for the shared inert/de-emphasised state scale).
 *
 * Each maps to a `src/raw/<platform>/<category>.json` source file.
 */
export const CATEGORIES = [
  'space',
  'radius',
  'font-size',
  'line-height',
  'letter-spacing',
  'font-family',
  'font-weight',
  'color',
  'opacity',
  'shadow',
  'duration',
  'easing',
  'motion',
  'z',
  'bp',
  'hit-target',
  'glass-engine',
  'system-color',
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
        // LQ-324 — use custom/json so pt/rem runs against the manifest;
        // the default `js` group emitted raw pt strings, which broke
        // no_raw_css_units suggestion lookup against build/web/tokens.json.
        transformGroup: 'custom/json',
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
