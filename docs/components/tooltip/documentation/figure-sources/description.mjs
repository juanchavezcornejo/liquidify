// The solid and dashed lines distinguish persistent and temporary descriptions.
export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const paper = dark ? "#16212b" : "#f6f8f7"
  const ink = dark ? "#f4f8fa" : "#172d3c"
  const accent = dark ? "#8ae6c9" : "#12624f"
  const rule = dark ? "#95aab6" : "#627782"
  const stacked = width < 500
  const margin = 20
  const column = stacked ? width - 2 * margin : (width - 3 * margin) / 2

  function state(x, y, shown) {
    const branch = x + 10
    const labelX = x + 28
    return `<g>
      <text x="${x}" y="${y}" fill="${ink}" font-size="19" font-weight="700">${shown ? "Help shown" : "Help hidden"}</text>
      <text x="${x}" y="${y + 32}" fill="${ink}" font-size="16" font-weight="700">Project key</text>
      <path d="M${branch} ${y + 40}v19h11" fill="none" stroke="${rule}" stroke-width="2"/>
      <text x="${labelX}" y="${y + 64}" fill="${ink}" font-size="15">Use lowercase letters and hyphens.</text>
      ${shown ? `<path d="M${branch} ${y + 60}v29h11" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="4 3"/>
      <text x="${labelX}" y="${y + 94}" fill="${accent}" font-size="15">Appears in links to this project</text>` : ""}
    </g>`
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <rect width="${width}" height="${height}" fill="${paper}"/>
    <g font-family="Arial, Helvetica, sans-serif">
      ${state(margin, 33, false)}
      ${state(stacked ? margin : 2 * margin + column, stacked ? 154 : 33, true)}
    </g>
  </svg>`
}
