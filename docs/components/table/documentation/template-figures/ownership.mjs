const stages = [
  ["Current order", "Field guide · 42", "Atlas · 120", "Research notes · 18"],
  ["Sort request", "Column: Pages", "Direction: ascending", "Selected ID: guide"],
  ["Next render", "Research notes · 18", "Field guide · 42", "Atlas · 120"],
]

export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const mobile = width < 600
  const surface = dark ? "#16222c" : "#eef4f7"
  const card = dark ? "#21333e" : "#ffffff"
  const ink = dark ? "#f2f7fa" : "#192d36"
  const accent = dark ? "#83d7c6" : "#096b60"
  const line = dark ? "#526b76" : "#adc3c9"
  const tint = dark ? "#234940" : "#ddf3eb"
  const text = (x, y, value, size, weight = 450, color = ink) =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}">${value}</text>`

  const inset = mobile ? 16 : 24
  const boxWidth = mobile ? width - 2 * inset : 282
  const boxHeight = mobile ? 146 : 164
  const cards = stages.map(([title, ...lines], i) => {
    const x = mobile ? inset : inset + i * 315
    const y = mobile ? 59 + i * 164 : 72
    const rows = lines.map((label, index) => {
      const rowY = y + (mobile ? 64 : 78) + index * 31
      const selected = label.startsWith("Field guide")
      const highlight = selected
        ? `<rect x="${x + 9}" y="${rowY - 22}" width="${boxWidth - 18}" height="29" rx="5" fill="${tint}"/>`
        : ""
      return highlight + text(x + 16, rowY, label, 19, selected ? 650 : 450, selected ? accent : ink)
    }).join("")
    return `<rect x="${x}" y="${y}" width="${boxWidth}" height="${boxHeight}" rx="12" fill="${card}" stroke="${line}"/>` +
      text(x + 16, y + 30, title, 18, 700) + rows
  }).join("")

  const connectors = mobile ? ["M180 208v9", "M180 372v9"] : ["M309 154h24", "M624 154h24"]
  const note = mobile
    ? text(inset, 560, "Selection stays with Field guide.", 19, 650, accent) + text(inset, 585, "Its ID stays the same in both orders.", 18)
    : text(inset, 282, "Selection stays with Field guide. Its ID stays the same in both orders.", 21, 600, accent)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="system-ui, sans-serif"><defs><marker id="tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${accent}"/></marker></defs><rect width="100%" height="100%" fill="${surface}"/>${text(inset, 39, "Sorting by page count", mobile ? 24 : 28, 700)}${cards}${connectors.map(d => `<path d="${d}" stroke="${accent}" stroke-width="3" marker-end="url(#tip)"/>`).join("")}${note}</svg>`
}
