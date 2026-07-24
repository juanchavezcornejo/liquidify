/**
 * Build script for @liquidify/tokens.
 *
 * Registers the custom pt→rem transform (LQ-302), the custom
 * transform group, then runs Style Dictionary for the iOS baseline
 * platform (ADR-0014 — single iOS baseline; macOS/iPadOS sources
 * stay archived on disk under `src/raw/{macos,ipados}/` and are
 * never read by this build).
 *
 * Also writes flat build/web/tokens.json and build/web/variables.css
 * (copies of the iOS baseline outputs) for use by checker scripts
 * (LQ-303) and as the default public artifacts (LQ-audit P0.B1).
 *
 * Usage: node build.mjs
 */

import { copyFileSync, mkdirSync } from 'fs';
import { PT_REM_RATIO } from './src/transforms/pt-to-rem.ts';
import { makePlatformConfig } from './style-dictionary.config.ts';
import StyleDictionary from 'style-dictionary';
import { transforms, transformTypes } from 'style-dictionary/enums';

// ---------------------------------------------------------------------------
// LQ-302 — pt→rem transform (SD wrapper)
// ---------------------------------------------------------------------------

StyleDictionary.registerTransform({
  name: 'pt/rem',
  type: transformTypes.value,
  filter(token) {
    const val = token.$value ?? token.value;
    return typeof val === 'string' && val.includes('pt');
  },
  transform(token) {
    const val = token.$value ?? token.value;
    if (typeof val !== 'string') return val;
    return val.replace(/(\d+(?:\.\d+)?)pt/g, (_match, num) => {
      const rem = Number.parseFloat(num) * PT_REM_RATIO;
      return `${rem}rem`;
    });
  },
});

// ---------------------------------------------------------------------------
// Custom transform groups
// ---------------------------------------------------------------------------

StyleDictionary.registerTransformGroup({
  name: 'custom/css',
  transforms: [
    transforms.attributeCti,
    transforms.nameKebab,
    'pt/rem',
    transforms.colorCss,
    transforms.timeSeconds,
    transforms.cubicBezierCss,
    transforms.shadowCssShorthand,
    transforms.fontFamilyCss,
    transforms.borderCssShorthand,
    transforms.typographyCssShorthand,
  ],
});

// LQ-324 — JSON manifest must carry the same rem-resolved values as
// the CSS output so checker scripts (no_raw_css_units, token_refs_exist)
// can suggest tokens by numeric comparison. The default `js` group skips
// pt/rem, so the flat tokens.json shipped raw `pt` strings (e.g. "640pt").
StyleDictionary.registerTransformGroup({
  name: 'custom/json',
  transforms: [
    transforms.attributeCti,
    transforms.nameKebab,
    'pt/rem',
    transforms.colorCss,
    transforms.timeSeconds,
    transforms.cubicBezierCss,
  ],
});

StyleDictionary.registerTransformGroup({
  name: 'custom/ts',
  transforms: [
    transforms.attributeCti,
    transforms.nameCamel,
    'pt/rem',
    transforms.colorCss,
    transforms.timeSeconds,
    transforms.cubicBezierCss,
    transforms.shadowCssShorthand,
  ],
});

// ---------------------------------------------------------------------------
// Build the iOS baseline (ADR-0014 — the only platform this build reads;
// macOS/iPadOS raw sources under src/raw/{macos,ipados}/ stay archived
// and unreferenced)
// ---------------------------------------------------------------------------

const PLATFORMS = /** @type {const} */ (['ios']);

for (const platform of PLATFORMS) {
  const sd = new StyleDictionary(makePlatformConfig(platform));
  await sd.buildAllPlatforms();
}

// LQ-303 / LQ-audit P0.B1 — flat default outputs consumed by checker
// scripts (token_refs_exist, no_raw_css_units) and by the package's
// `./variables.css` / `./tokens.json` exports. These are byte-identical
// copies of the iOS baseline build — the only default public artifacts
// (exported_platform_token_identity enforces this).
copyFileSync('build/web/ios/tokens.json', 'build/web/tokens.json');
copyFileSync('build/web/ios/variables.css', 'build/web/variables.css');

// LQ-audit P0.B1 — `build/web/{macos,ipados}/*` are byte-identical copies
// of the iOS baseline build output (NOT re-derived from the archived
// `src/raw/{macos,ipados}/**` sources, which stay unread per ADR-0014).
// These mirrors exist solely so downstream tooling that still walks a
// `build/web/<platform>/` tree (e.g. token_platform_parity) sees a
// complete, self-consistent build rather than a partial one — the
// archived per-platform *source* values are not consulted here.
for (const platform of ['macos', 'ipados']) {
  mkdirSync(`build/web/${platform}`, { recursive: true });
  copyFileSync('build/web/ios/tokens.json', `build/web/${platform}/tokens.json`);
  copyFileSync('build/web/ios/variables.css', `build/web/${platform}/variables.css`);
}

console.log('Tokens build complete (iOS baseline).');
