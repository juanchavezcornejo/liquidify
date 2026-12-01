// One mounted panel per selection. The draft stays above the changing panel.
export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const colors = dark
    ? { paper: "#18242b", ink: "#f0f6f5", accent: "#95dfca", line: "#76938f", fill: "#243b3a" }
    : { paper: "#f4f8f6", ink: "#192c30", accent: "#135d50", line: "#56776e", fill: "#deece5" }
  const compact = width < 400
  const entries = [
    ["Open Notes", "Field mounts"],
    ["Open Brief", "Field unmounts"],
    ["Return to Notes", "New field reads the draft"],
  ]
  const rows = entries.map(([title, detail], index) => {
    const x = compact ? 44 : 22 + index * 207
    const y = compact ? 106 + index * 55 : 98
    const marker = compact
      ? `<circle cx="24" cy="${y - 5}" r="5" fill="${colors.accent}"/>`
      : `<path d="M${x} 69h166" stroke="${colors.line}" stroke-width="2"/>`
    return `${marker}<text x="${x}" y="${y}" font-weight="700" font-size="17">${title}</text>
      <text x="${x}" y="${y + 22}" font-size="15">${detail}</text>`
  }).join("")
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${colors.paper}"/>
    <rect x="12" y="12" width="${width - 24}" height="42" rx="8" fill="${colors.fill}"/>
    <g font-family="Arial, Helvetica, sans-serif" fill="${colors.ink}">
      <text x="22" y="39" fill="${colors.accent}" font-size="17" font-weight="700">Parent keeps the installation note</text>
      ${compact ? `<path d="M24 101v110" stroke="${colors.line}" stroke-width="2"/>` : ""}
      ${rows}
    </g></svg>`
}
