// Colors are sRGB. Each surface uses one color and one fill opacity.
export const surfaceRoles = new Set(['panel', 'raised', 'inset']);

export const lineWidth = 3.5;

const patternThemes = {
  light: {
    lineAlpha: 0.72, textAlpha: 0.86,
    stops: ['#ff8550', '#ff6c64', '#ec6e8b'], middle: 0.5,
    paints: {
      panel: ['#fff', 0.23], raised: ['#fff', 0.5], inset: ['#fff', 0.65],
      ink: ['#391813', 1], secondary: ['#522725', 1], guide: ['#512721', 1],
      accent: ['#9e3429', 1], white: ['#fff', 1],
    },
  },
  dark: {
    lineAlpha: 0.8, textAlpha: 0.92,
    stops: ['#d6561f', '#d63c33', '#c23e5c'], middle: 0.495,
    paints: {
      panel: ['#000', 0.2], raised: ['#000', 0.5], inset: ['#000', 0.61],
      ink: ['#fff', 1], secondary: ['#ffdfd2', 1], guide: ['#ffddcf', 1],
      accent: ['#ffb7a0', 1], white: ['#fff', 1],
    },
  },
};

const sectionColors = {
  quickstart: {
    light: ['#51c7a2', '#52cf72', '#97d153'], dark: ['#299774', '#2a9f47', '#6aa12b'],
    middle: { light: 0.495, dark: 0.5 },
    ink: '#102c20', accent: '#205c39',
  },
  components: {
    light: ['#ffe853', '#ffd426', '#ffc526'], dark: ['#ccb62b', '#cca300', '#cc9600'],
    middle: { light: 0.5, dark: 0.5 },
    ink: '#32270a', accent: '#715415',
  },
  'styling-and-theming': {
    light: ['#ffb13b', '#ff9326', '#ff8652'], dark: ['#cc8314', '#cc6600', '#cc5a29'],
    middle: { light: 0.505, dark: 0.5 },
    ink: '#371e10', accent: '#80431d',
  },
  'developing-and-support': {
    light: ['#d066b6', '#bb6ce3', '#9d73e8'], dark: ['#9f3c88', '#8c42b2', '#7048b7'],
    middle: { light: 0.5, dark: 0.5 },
    ink: '#29183c', accent: '#624387',
  },
  'engineering-guides': {
    light: ['#6180f4', '#268eff', '#3fa8f2'], dark: ['#3855c1', '#0061cc', '#187ac0'],
    middle: { light: 0.5, dark: 0.495 },
    ink: '#142840', accent: '#315880',
  },
};

export function themesForSection(section = 'components') {
  // Scenes authored under the former section names retain their color family.
  const aliases = { 'getting-started': 'quickstart', foundations: 'components',
    inputs: 'developing-and-support', technologies: 'engineering-guides' };
  if (typeof section === 'string' && Object.hasOwn(aliases, section)) section = aliases[section];
  if (section === 'patterns') return patternThemes;
  if (typeof section !== 'string' || !Object.hasOwn(sectionColors, section)) {
    throw Error('Unknown documentation section: ' + JSON.stringify(section));
  }
  const colors = sectionColors[section];
  function theme(mode, ink, secondary, accent) {
    const base = patternThemes[mode];
    return { ...base, stops: colors[mode], middle: colors.middle[mode], paints: {
      ...base.paints, ink: [ink, 1], secondary: [secondary, 1],
      guide: [secondary, 1], accent: [accent, 1],
    } };
  }
  return {
    light: theme('light', colors.ink, colors.ink, colors.accent),
    dark: theme('dark', '#fff', '#f5f5f5', colors.light[0]),
  };
}

// Two cubic segments per corner follow the continuous curvature of the references.
export function framePath(w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  if (!r) return `M0 0H${w}V${h}H0Z`;
  const q = r * 19 / 84;
  const a = r * 3 / 84;
  const b = r * 35 / 84;
  const c = r * 52 / 84;
  return [
    `M${r} 0 H${w-r} C${w-c} 0 ${w-b} ${a} ${w-q} ${q} S${w} ${c} ${w} ${r}`,
    `V${h-r} C${w} ${h-c} ${w-a} ${h-b} ${w-q} ${h-q} S${w-c} ${h} ${w-r} ${h}`,
    `H${r} C${c} ${h} ${b} ${h-a} ${q} ${h-q} S0 ${h-c} 0 ${h-r}`,
    `V${r} C0 ${c} ${a} ${b} ${q} ${q} S${c} 0 ${r} 0 Z`,
  ].join(' ');
}
