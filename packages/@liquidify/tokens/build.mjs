/**
 * Build script for @liquidify/tokens.
 *
 * Registers the custom pt→rem transform (LQ-302), the custom
 * transform group, then runs Style Dictionary for each platform
 * variant (macOS, iOS, iPadOS) — emitting the three-variant matrix
 * (LQ-318, LQ-319).
 *
 * Usage: node build.mjs
 */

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
// Build all three platform variants
// ---------------------------------------------------------------------------

const PLATFORMS = /** @type {const} */ (['macos', 'ios', 'ipados']);

for (const platform of PLATFORMS) {
  const sd = new StyleDictionary(makePlatformConfig(platform));
  await sd.buildAllPlatforms();
}

console.log('Tokens build complete (macOS + iOS + iPadOS).');
