/**
 * Build script for @liquidify/tokens.
 *
 * Registers the custom pt→rem transform (LQ-302), the custom
 * transform group, then runs Style Dictionary for each platform
 * variant (macOS, iOS, iPadOS) — emitting the three-variant matrix
 * (LQ-318, LQ-319).
 *
 * Also writes flat build/web/tokens.json and build/web/variables.css
 * (copies of the macOS outputs) for use by checker scripts (LQ-303).
 *
 * Usage: node build.mjs
 */

import { copyFileSync, readFileSync, writeFileSync } from 'fs';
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
// Build all three platform variants
// ---------------------------------------------------------------------------

const PLATFORMS = /** @type {const} */ (['macos', 'ios', 'ipados']);

for (const platform of PLATFORMS) {
  const sd = new StyleDictionary(makePlatformConfig(platform));
  await sd.buildAllPlatforms();
}

// LQ-303 — flat outputs consumed by checker scripts (token_refs_exist, no_raw_css_units)
copyFileSync('build/web/macos/tokens.json', 'build/web/tokens.json');
copyFileSync('build/web/macos/variables.css', 'build/web/variables.css');

// LQ-324 follow-up — the default top-level variables.css is a *macOS-only*
// snapshot (the variant matrix lives under build/web/<platform>/). Prepend
// a comment so a downstream consumer who imports the un-suffixed file does
// not silently inherit the macOS ramp on iOS/iPadOS surfaces.
const DEFAULT_CSS = 'build/web/variables.css';
const variantBanner =
  '/*\n' +
  ' * Default = macOS variant. For platform-specific values import\n' +
  ' *   build/web/macos/variables.css   (HIG macOS Text Styles)\n' +
  ' *   build/web/ios/variables.css     (HIG iOS Text Styles)\n' +
  ' *   build/web/ipados/variables.css  (HIG iPadOS Text Styles)\n' +
  ' * See ADR-0003 § Build-output enforcement.\n' +
  ' */\n';
writeFileSync(DEFAULT_CSS, variantBanner + readFileSync(DEFAULT_CSS, 'utf8'));

console.log('Tokens build complete (macOS + iOS + iPadOS).');
