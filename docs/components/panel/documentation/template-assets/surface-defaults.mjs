export function renderFigure({ theme, width, height }) {
  const compact = width < 450
  const dark = theme === "dark"
  const ink = dark ? "#ebf1ed" : "#1c332b"
  const muted = dark ? "#c1d1c8" : "#445a50"
  const rule = dark ? "#61786e" : "#91a39a"
  const paper = dark ? "#182923" : "#eef3ef"
  const surface = dark ? "#243a31" : "#ffffff"
  const margin = compact ? 16 : 24
  const gap = 12
  const cardWidth = compact ? width - margin * 2 : (width - margin * 2 - gap) / 2
  const cards = [
    { name: "Material", rows: ["Panel material", "Nearest Material default", "regular"] },
    { name: "Rendering budget", rows: ["Panel perf", "Enclosing Backdrop type*", "low"] },
  ]
  function text(x, y, value, size, color, weight = 400) {
    return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}">${value}</text>`
  }
  const panels = cards.map(({ name, rows }, index) => {
    const x = margin + (compact ? 0 : index * (cardWidth + gap))
    const y = 60 + (compact ? 166 * index : 0)
    const labels = rows.map((value, row) => {
      const center = y + 60 + 34 * row
      return `<circle cx="${x + 27}" cy="${center}" r="11" fill="${paper}" stroke="${rule}"/>
        ${text(x + 23, center + 5, row + 1, 14, muted, 600)}
        ${text(x + 49, center + 5, value, 16, ink)}`
    }).join("")
    return `<rect x="${x}" y="${y}" width="${cardWidth}" height="151" rx="12" fill="${surface}"/>
      ${text(x + 16, y + 29, name, 19, ink, 650)}
      <path d="M${x + 27} ${y + 60}v68" stroke="${rule}" stroke-width="2"/>${labels}`
  }).join("")
  const foot = compact
    ? text(margin, height - 32, "* A high backdrop selects high.", 15, muted) + text(margin, height - 12, "Other backdrop types select low.", 15, muted)
    : text(margin, height - 18, "* A high backdrop selects high. Other backdrop types select low.", 15, muted)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" rx="14" fill="${paper}"/>
    <g font-family="system-ui, sans-serif">
      ${text(margin, 35, "Read each column from the top", compact ? 18 : 22, ink, 650)}
      ${panels}${foot}
    </g></svg>`
}
