export function renderFigure({ theme, width, height }) {
  const compact = width < 420
  const dark = theme === "dark"
  const ink = dark ? "#f3f5fa" : "#152434"
  const muted = dark ? "#c4cedb" : "#42556b"
  const paper = dark ? "#181f28" : "#f4f7fa"
  const panel = dark ? "#232e3a" : "#ffffff"
  const line = dark ? "#526478" : "#a6b5c3"
  const accent = dark ? "#9fd3f2" : "#175b80"

  function label(x, y, value, size, color, weight = 450) {
    return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}">${value}</text>`
  }

  const outcomes = [
    ["No Web Share API", "onShare(item)", "Runs during the click."],
    ["Share promise fulfills", "onShare(item)", "Runs after the handoff."],
    ["User dismisses chooser¹", "No callback", "Leave the page as it was."],
    ["Other share rejection", "onError(error)", "Offer a way to recover."],
  ]
  const pad = 12
  const gap = 8
  const cellWidth = compact ? width - pad * 2 : (width - pad * 2 - gap) / 2
  const cellHeight = compact ? 68 : 82
  const cards = outcomes.map(([condition, callback, timing], index) => {
    const x = pad + (compact ? 0 : index % 2) * (cellWidth + gap)
    const y = 54 + (compact ? index : Math.floor(index / 2)) * (cellHeight + gap)
    return `<rect x="${x}" y="${y}" width="${cellWidth}" height="${cellHeight}" rx="7" fill="${panel}" stroke="${line}"/>
      ${label(x + 12, y + 20, condition, 14, muted, 550)}
      ${label(x + 12, y + (compact ? 40 : 46), callback, 18, accent, 650)}
      ${label(x + 12, y + (compact ? 58 : 68), timing, 14, ink)}`
  }).join("")
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>Outcomes after an uncancelled click</title>
    <desc>Fallback and native fulfillment call the same handler at different times. Dismissing produces no callback for AbortError, while other rejections use the error handler.</desc>
    <rect width="${width}" height="${height}" rx="10" fill="${paper}"/>
    <g font-family="system-ui, sans-serif">
      ${label(pad, 24, "What reaches your callback?", compact ? 18 : 21, ink, 680)}
      ${label(pad, 43, "After onClick allows sharing", 14, muted)}
      ${cards}
      ${label(pad, height - 13, "¹ The browser reports AbortError.", 13, muted)}
    </g>
  </svg>`
}
