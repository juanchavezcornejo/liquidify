// Schematic of the two scroll owners in a bounded Sidebar column.
export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const paper = dark ? "#18212c" : "#f6f8fb"
  const ink = dark ? "#f1f5fb" : "#152b3e"
  const quiet = dark ? "#29394b" : "#e3e8ef"
  const scroll = dark ? "#27545b" : "#c9ebe7"
  const accent = dark ? "#97eadf" : "#14665e"
  const narrow = width < 480
  function label(x, y, text, size, weight = 400) {
    return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}">${text}</text>`
  }
  function column(x, y, w, whole) {
    const h = 32
    const bands = ["Header", "Rows", "Footer"].map((name, i) => {
      const top = y + 14 + i * h
      return `<rect x="${x}" y="${top}" width="${w}" height="${h - 2}" rx="3" fill="${whole || i === 1 ? scroll : quiet}"/>${label(x + 12, top + 21, name, 15)}`
    }).join("")
    const edge = x + w - 18
    const start = y + (whole ? 19 : 51)
    const end = y + (whole ? 102 : 70)
    return `${label(x, y, whole ? "Whole sidebar scrolls" : "Only rows scroll", 17, 700)}${bands}
      <path d="M${edge} ${start}V${end} M${edge-4} ${start+4}L${edge} ${start}l4 4 M${edge-4} ${end-4}l4 4 4 -4" stroke="${accent}" stroke-width="2.5" fill="none"/>`
  }
  const w = narrow ? width - 40 : (width - 60) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${paper}"/>
    <g fill="${ink}" font-family="Arial, Helvetica, sans-serif">
      ${column(20, 29, w, false)}${column(narrow ? 20 : 40 + w, narrow ? 182 : 29, w, true)}
    </g></svg>`
}
