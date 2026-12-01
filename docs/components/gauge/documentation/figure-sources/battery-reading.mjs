const channels = [
  { title: "Numeric meter", source: "value, min, max", lines: ["68 on a scale of 0–100"] },
  { title: "Visible marker", source: "currentValueLabel", lines: ["68%"] },
  { title: "Accessible value and forced colors", source: "aria-valuetext", lines: ["68 percent, about six", "hours remaining"] },
];

export function renderFigure({ theme, width, height }) {
  const narrow = width < 480;
  const dark = theme === "dark";
  const background = dark ? "#182630" : "#e7eff4";
  const card = dark ? "#253847" : "#ffffff";
  const ink = dark ? "#f1f6f9" : "#142e40";
  const accent = dark ? "#abdafb" : "#275a7b";
  const cardHeight = narrow ? 108 : 72;
  const rows = channels.map(({ title, source, lines }, index) => {
    const valueX = narrow ? 14 : 330;
    const valueY = narrow ? 75 : lines.length === 2 ? 32 : 42;
    return `<g transform="translate(12,${12 + index * (cardHeight + 8)})">
      <rect width="${width - 24}" height="${cardHeight}" rx="9" fill="${card}"/>
      <text x="14" y="27" fill="${ink}" font-size="16" font-weight="600">${title}</text>
      <text x="14" y="49" fill="${accent}" font-size="14" font-family="ui-monospace, monospace">${source}</text>
      ${lines.map((line, i) => `<text x="${valueX}" y="${valueY + i * 20}" fill="${ink}" font-size="17">${line}</text>`).join("")}
    </g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>Three representations of the backup battery reading</title>
    <desc>Numeric meter attributes describe the interval. The marker displays 68%. Value text adds remaining time and supplies the forced-colors reading.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${background}"/>
    <g font-family="system-ui, sans-serif">${rows.join("")}</g>
  </svg>`;
}
