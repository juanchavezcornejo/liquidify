// Number lines show where the minimum and maximum fall in each reading direction.
export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const paper = dark ? "#17242e" : "#f2f6f7"
  const ink = dark ? "#f2f6f6" : "#20313c"
  const accent = dark ? "#8be5d8" : "#126559"
  const narrow = width < 480
  const pad = 20
  const column = narrow ? width - pad * 2 : (width - 3 * pad) / 2

  function scale(x, y, rtl) {
    const left = x + 18
    const right = x + column - 18
    const mid = (left + right) / 2
    const start = rtl ? right : left
    const end = rtl ? left : right
    const head = end + (rtl ? 8 : -8)
    return `<g fill="${ink}">
      <text x="${x}" y="${y}" font-size="18" font-weight="700">${rtl ? "Right to left" : "Left to right"}</text>
      <path d="M${start} ${y + 34}H${end} M${head} ${y + 28}L${end} ${y + 34} ${head} ${y + 40}" fill="none" stroke="${accent}" stroke-width="3"/>
      <g text-anchor="middle" font-size="15">
        <text x="${left}" y="${y + 64}">${rtl ? "100%" : "0%"}</text>
        <text x="${mid}" y="${y + 64}">50%</text>
        <text x="${right}" y="${y + 64}">${rtl ? "0%" : "100%"}</text>
      </g></g>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${paper}"/>
    <g font-family="Arial, Helvetica, sans-serif">${scale(pad, 33, false)}${scale(narrow ? pad : 2 * pad + column, narrow ? 146 : 33, true)}</g>
  </svg>`
}
