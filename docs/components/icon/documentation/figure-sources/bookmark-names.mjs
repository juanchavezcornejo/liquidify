const contexts = [
  ["Beside “Favorite”", "Visible text", "Favorite"],
  ["Standalone mark", "Named image", "Favorite"],
  ["Inside a toggle", "Named button", "Favorite Night trains of Europe"],
];

export function renderFigure({ theme, width, height }) {
  const compact = width < 420;
  const dark = theme === "dark";
  const background = dark ? "#19262c" : "#edf4f5";
  const ink = dark ? "#eef6f6" : "#172d34";
  const accent = dark ? "#9cdae0" : "#285e67";
  const border = dark ? "#476270" : "#b6cdd0";
  const type = (x, y, words, color, size, weight) =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}">${words}</text>`;

  const rows = contexts.map(([context, owner, name], index) => {
    const y = compact ? 28 + 91 * index : 52 + 47 * index;
    const ownerX = compact ? 20 : 218;
    const dividerY = compact ? y + 53 : y + 17;
    return type(20, y, context, ink, compact ? 17 : 16, 650)
      + type(ownerX, compact ? y + 21 : y - 3, owner, accent, 15, 650)
      + type(ownerX, compact ? y + 42 : y + 14, name, ink, 14, 450)
      + (index < contexts.length - 1
        ? `<path d="M20 ${dividerY + (compact ? 0 : 6)} H${width - 20}" stroke="${border}"/>`
        : "");
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>The bookmark’s accessible meaning in three contexts</title>
    <desc>Visible text, a named SVG image, or a named toggle button supplies the meaning of the bookmark.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${background}"/>
    <g font-family="system-ui, sans-serif">
      ${compact ? "" : type(20, 25, "Bookmark placement", accent, 15, 650) + type(218, 25, "What supplies the meaning", accent, 15, 650)}
      ${rows.join("")}
    </g>
  </svg>`;
}
