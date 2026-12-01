export function renderFigure({ width, height, theme }) {
  const dark = theme === "dark"
  const background = dark ? "#19242c" : "#f1f5f8"
  const ink = dark ? "#f0f7ff" : "#172a39"
  const line = dark ? "#82bad3" : "#327891"
  const card = dark ? "#223340" : "#ffffff"
  const compact = width < 450
  const panelWidth = compact ? width - 24 : (width - 36) / 2
  function tree(x, y, title, top, bottom) {
    const left = x + 17
    return `<rect x="${x}" y="${y}" width="${panelWidth}" height="110" rx="10" fill="${card}"/>
      <g font-family="Arial, sans-serif" fill="${ink}">
        <text x="${left}" y="${y+26}" font-size="17" font-weight="700">${title}</text>
        <text x="${left}" y="${y+58}" font-size="17">${top}</text>
        <path d="M ${left+6} ${y+66} v16 h15" fill="none" stroke="${line}" stroke-width="2"/>
        <text x="${left+30}" y="${y+88}" font-size="17">${bottom}</text>
      </g>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${background}"/>
    ${tree(12,12,"React ancestry","AdaptiveLayoutProvider","NoteEditor")}
    ${tree(compact ? 12 : panelWidth+24, compact ? 132 : 12,"DOM placement","Portal destination","Draft note input")}
  </svg>`
}
