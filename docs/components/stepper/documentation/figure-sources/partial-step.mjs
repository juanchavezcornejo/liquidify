// Each column represents one activation, including the shorter final change.
export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const paper = dark ? "#17252b" : "#f2f6f5"
  const ink = dark ? "#f2f6f5" : "#1e3135"
  const accent = dark ? "#86ded1" : "#13675e"
  const padding = width < 400 ? 27 : 44
  const distance = (width - 2 * padding) / 3
  const values = [1, 5, 9, 10]

  function column(value, index) {
    const x = padding + index * distance
    const endpoint = index === 3
    const connector = endpoint ? "" : `
      <path d="M${x + 25} 72h${distance - 52}m-6 -5 6 5 -6 5" stroke="${accent}" stroke-width="2" fill="none"/>
      <text x="${x + distance / 2}" y="55" fill="${accent}" font-size="15">+${values[index + 1] - value}</text>`
    return `<g text-anchor="middle">
      <circle cx="${x}" cy="72" r="19" fill="${endpoint ? accent : paper}" stroke="${accent}" stroke-width="2"/>
      <text x="${x}" y="78" fill="${endpoint ? paper : ink}" font-size="18" font-weight="600">${value}</text>
      ${connector}</g>`
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${paper}"/>
    <g font-family="Arial, Helvetica, sans-serif" fill="${ink}">
      <text x="${padding - 16}" y="29" font-size="18" font-weight="700">Count by four, up to ten</text>
      ${values.map(column).join("")}
      <text x="${padding - 16}" y="116" font-size="15">Minimum 1</text>
      <text x="${width - padding + 16}" y="116" font-size="15" text-anchor="end">Maximum 10</text>
    </g></svg>`
}
