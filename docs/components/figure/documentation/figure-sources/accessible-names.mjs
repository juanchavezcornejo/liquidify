const names = [
  {
    role: "Figure",
    source: "Visible caption",
    lines: ["The section list stays in view", "while you read."],
  },
  {
    role: "Image",
    source: "SVG aria-label",
    lines: ["A narrow navigation column", "to the left of a wider", "document pane"],
  },
];

export function renderFigure({ theme, width, height }) {
  const narrow = width < 500;
  const dark = theme === "dark";
  const background = dark ? "#17212b" : "#eef3f5";
  const surface = dark ? "#243441" : "#ffffff";
  const text = dark ? "#edf3f5" : "#172934";
  const accent = dark ? "#94ddca" : "#125f51";
  const gutter = 14;
  const cardWidth = narrow ? width - 2 * gutter : (width - 3 * gutter) / 2;

  const cards = names.map(({ role, source, lines }, index) => {
    const x = narrow ? gutter : gutter + index * (cardWidth + gutter);
    const y = narrow ? gutter + index * 168 : gutter;
    return `<g transform="translate(${x},${y})">
      <rect width="${cardWidth}" height="154" rx="9" fill="${surface}"/>
      <text x="16" y="31" font-size="21" font-weight="650" fill="${text}">${role}</text>
      <path d="M17 49h12v12m-4-4 4 4 4-4" stroke="${accent}" stroke-width="2" fill="none"/>
      <text x="41" y="60" font-size="15" fill="${accent}">${source}</text>
      ${lines.map((line, i) => `<text x="16" y="${90 + 22 * i}" font-size="17" fill="${text}">${line}</text>`).join("")}
    </g>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>Accessible names for a figure and its image</title>
    <desc>The caption names the surrounding figure. A separate SVG label describes the arrangement shown in the image.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${background}"/>
    <g font-family="system-ui, sans-serif">${cards.join("")}</g>
  </svg>`;
}
