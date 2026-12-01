const steps = [
  { action: "Browse December", result: "Nov 27", state: "still selected" },
  { action: "Choose December 2", result: "Dec 2", state: "selected" },
  { action: "Confirm delivery", result: "Dec 2", state: "confirmed locally" },
]

export function renderFigure({ theme, width, height }) {
  const narrow = width < 500
  const ink = theme === "dark" ? "#f2f5fb" : "#17273b"
  const secondary = theme === "dark" ? "#c2ccda" : "#485b73"
  const rule = theme === "dark" ? "#809bb9" : "#56718a"
  const accent = theme === "dark" ? "#91dcbd" : "#166045"
  const background = theme === "dark" ? "#152335" : "#f1f5f9"
  const panel = theme === "dark" ? "#20344c" : "#ffffff"
  const cardWidth = narrow ? width - 48 : (width - 88) / 3

  const cards = steps.map(({ action, result, state }, index) => {
    const x = narrow ? 24 : 20 + index * (cardWidth + 24)
    const y = narrow ? 20 + index * 115 : 36
    const activeInk = index === 2 ? accent : ink
    const connector = index === steps.length - 1 ? "" : narrow
      ? '<path d="M 20 90 v 18 m -4 -5 l 4 5 l 4 -5" />'
      : `<path d="M ${cardWidth} 65 h 21 m -5 -4 l 5 4 l -5 4" />`
    return `<g transform="translate(${x} ${y})">
      <g fill="none" stroke="${rule}" stroke-width="2">${connector}</g>
      <rect width="${cardWidth}" height="${narrow ? 90 : 132}" rx="12" fill="${panel}" />
      <text x="16" y="${narrow ? 23 : 31}" fill="${secondary}" font-size="15">${action}</text>
      <text x="16" y="${narrow ? 53 : 76}" fill="${activeInk}" font-size="${narrow ? 25 : 29}" font-weight="650">${result}</text>
      <text x="16" y="${narrow ? 77 : 105}" fill="${activeInk}" font-size="15">${state}</text>
    </g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>From browsing to a confirmed date</title>
    <desc>Browsing December keeps November 27 selected. Choosing December 2 selects it. Confirm delivery records December 2 in application state.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${background}"/>
    <g font-family="system-ui, sans-serif">${cards.join("")}</g>
  </svg>`
}
