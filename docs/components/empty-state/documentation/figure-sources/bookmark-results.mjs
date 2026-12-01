const cases = [
  {
    label: "Empty collection",
    counts: "0 saved  ·  0 shown",
    action: "Add bookmark",
    result: "1 saved  ·  1 shown",
  },
  {
    label: "No search matches",
    counts: "2 saved  ·  0 shown",
    action: "Clear search",
    result: "2 saved  ·  2 shown",
  },
];

export function renderFigure({ theme, width, height }) {
  const narrow = width < 500;
  const dark = theme === "dark";
  const background = dark ? "#18232f" : "#f1f5f7";
  const card = dark ? "#253443" : "#ffffff";
  const primary = dark ? "#f5f7fb" : "#172633";
  const secondary = dark ? "#c7d4e2" : "#445a69";
  const accent = dark ? "#97ddc9" : "#176452";
  const cardWidth = narrow ? width - 32 : (width - 54) / 2;
  const cards = cases.map(({ label, counts, action, result }, index) => {
    const x = narrow ? 16 : 18 + index * (cardWidth + 18);
    const y = narrow ? 16 + index * 150 : 18;
    return `<g transform="translate(${x} ${y})">
      <rect width="${cardWidth}" height="138" rx="12" fill="${card}" />
      <text x="18" y="32" font-size="21" font-weight="650" fill="${primary}">${label}</text>
      <text x="18" y="60" font-size="17" fill="${secondary}">${counts}</text>
      <path d="M23 71v19m-4 -5 4 5 4 -5" fill="none" stroke="${accent}" stroke-width="2"/>
      <text x="38" y="86" font-size="15" font-weight="600" fill="${accent}">${action}</text>
      <text x="18" y="118" font-size="18" font-weight="600" fill="${primary}">${result}</text>
    </g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>Two reasons for an empty bookmark view</title>
    <desc>Adding a first bookmark grows the collection. Clearing a search reveals the two already saved.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${background}"/>
    <g font-family="system-ui, sans-serif">${cards.join("")}</g>
  </svg>`;
}
