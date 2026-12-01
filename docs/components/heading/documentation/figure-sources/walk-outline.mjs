export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark";
  const compact = width < 440;
  const surface = dark ? "#202d31" : "#f1f6f4";
  const ink = dark ? "#f0f6f3" : "#192e28";
  const accent = dark ? "#9bdcc1" : "#28644b";
  const branch = dark ? "#79a593" : "#6d9282";
  const rows = [
    ["h1", "Evening walks", "title", 0],
    ["h2", "After dusk", "display", 1],
    ["h2", "What to bring", "section", 1],
  ];
  const left = compact ? 16 : 24;
  const indent = compact ? 23 : 36;
  const rowY = (index) => (compact ? 58 : 65) + index * (compact ? 66 : 44);
  const elbow = left + 11;
  const type = (x, y, value, color, size, weight) =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}">${value}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>Heading levels and visual recipes for the walk listing</title>
    <desc>Evening walks is the level-one page title. After dusk and What to bring are both level two, with display and section recipes respectively.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${surface}"/>
    <g font-family="system-ui, sans-serif">
      ${type(left, 26, "Heading outline", accent, 15, 650)}
      ${compact ? "" : type(width - 146, 26, "Visual recipe", accent, 15, 650)}
      <path d="M${elbow} ${rowY(0) + 10} V${rowY(2) - 5} H${left + indent - 4} M${elbow} ${rowY(1) - 5} H${left + indent - 4}" fill="none" stroke="${branch}" stroke-width="2"/>
      ${rows.map(([rank, label, recipe, depth], index) => {
        const x = left + depth * indent;
        const y = rowY(index);
        return type(x, y, rank, accent, 17, 650)
          + type(x + 34, y, label, ink, 19, 600)
          + type(compact ? x + 34 : width - 146, compact ? y + 21 : y, compact ? recipe + " recipe" : recipe, accent, 15, 500);
      }).join("")}
    </g>
  </svg>`;
}
