const cases = [
  ["Present on arrival", "live={false}", "Any status", "region", "No live announcement"],
  ["Routine update", "live={true}", "info · success · neutral", "status", "Polite live region"],
  ["Urgent update", "live={true}", "warning · error", "alert", "Assertive live region"],
]

export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const paper = dark ? "#162225" : "#f4f8f8"
  const card = dark ? "#203136" : "#ffffff"
  const ink = dark ? "#f5faf9" : "#152c30"
  const accent = dark ? "#95d7c6" : "#246753"
  const border = dark ? "#52696c" : "#b8cbca"
  const narrow = width < 500
  const gap = 10
  const panelWidth = narrow ? width - 32 : (width - 32 - 2 * gap) / 3
  const label = (x, y, value, size, fill, weight = 400, mono = false) =>
    `<text x="${x}" y="${y}" font-family="${mono ? "Menlo, monospace" : "Arial, sans-serif"}" font-size="${size}" font-weight="${weight}" fill="${fill}">${value}</text>`
  const panels = cases.map(([situation, live, statuses, role, meaning], index) => {
    const x = narrow ? 16 : 16 + index * (panelWidth + gap)
    const y = narrow ? 15 + index * 128 : 16
    const left = x + 14
    return `<g>
      <rect x="${x}" y="${y}" width="${panelWidth}" height="${narrow ? 118 : 154}" rx="9" fill="${card}" stroke="${border}"/>
      ${label(left, y + 25, situation, 16, ink, 700)}
      ${label(left, y + 50, live, 14, ink, 400, true)}
      ${label(left, y + 71, statuses, 14, ink)}
      <path d="M ${left} ${y + 81} h ${panelWidth - 28}" stroke="${border}"/>
      ${label(left, y + 103, role, 15, accent, 700, true)}
      ${label(narrow ? left + 67 : left, y + (narrow ? 103 : 132), meaning, 14, ink)}
    </g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${paper}"/>${panels.join("")}</svg>`
}
