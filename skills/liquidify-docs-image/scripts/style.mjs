// Colors are sRGB. Each surface uses one color and one fill opacity.
export const surfaceRoles = new Set(['panel', 'raised', 'inset']);

export const lineWidth = 3.5;

export const themes = {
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
