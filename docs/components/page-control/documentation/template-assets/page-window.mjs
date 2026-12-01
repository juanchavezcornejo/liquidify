export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const ink = dark ? "#e7edf3" : "#182630"
  const secondary = dark ? "#b9c5ce" : "#455767"
  const background = dark ? "#17242e" : "#f2f6f8"
  const paper = dark ? "#21333e" : "#fff"
  const accent = dark ? "#a0e1ce" : "#125645"
  const onAccent = dark ? "#122e24" : "#fff"
  const compact = width < 500
  const margin = compact ? 18 : 32
  const step = compact ? 39 : 48
  const boxWidth = compact ? 32 : 40
  const label = (x, y, value, size, fill, weight = 400, anchor = "start") =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${value}</text>`
  function row(y, title, first, last) {
    const start = compact ? margin : 225
    const boxY = compact ? y + 14 : y - 21
    let result = label(margin, y, title, 17, ink, 600)
    for (let page = first; page <= last; page++) {
      const x = start + (page - first) * step
      const selected = page === 12
      result += `<rect x="${x}" y="${boxY}" width="${boxWidth}" height="35" rx="6" fill="${selected ? accent : paper}" stroke="${selected ? accent : secondary}"/>`
      result += label(x + boxWidth / 2, boxY + 24, page, 17, selected ? onAccent : ink, selected ? 700 : 400, "middle")
    }
    return result
  }
  const rows = compact ? [94, 174] : [106, 160]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" rx="14" fill="${background}"/>
    <g font-family="system-ui, sans-serif">
      ${label(margin, 35, "Exposure 12 of 24", 22, ink, 650)}
      ${label(margin, 61, "Original page numbers", 16, secondary)}
      ${row(rows[0], "When seven fit", 9, 15)}
      ${row(rows[1], "When three fit", 11, 13)}
      ${label(margin, height - 20, "Selected index in both rows: 11", 16, secondary)}
    </g>
  </svg>`
}
