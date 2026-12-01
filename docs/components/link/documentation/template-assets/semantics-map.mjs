export function renderFigure({ theme, width, height }) {
  const compact = width < 400
  const dark = theme === "dark"
  const paper = dark ? "#171b22" : "#f4f6f9"
  const panel = dark ? "#222a35" : "#ffffff"
  const ink = dark ? "#edf3fa" : "#182330"
  const secondary = dark ? "#c0cfde" : "#43576a"
  const edge = dark ? "#526b89" : "#9bafc4"
  const accent = dark ? "#8dc9ff" : "#075ea8"

  function text(x, y, words, size, color = ink, weight = 450) {
    return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}">${words}</text>`
  }

  function row(y, purpose, prop, element, keys, inline, surface) {
    const rowHeight = compact ? 122 : 86
    const detailY = y + (compact ? 80 : 40)
    const left = compact ? 22 : 203
    const right = compact ? 162 : 420
    return `<rect x="9" y="${y}" width="${width - 18}" height="${rowHeight}" rx="10" fill="${panel}" stroke="${edge}"/>
      ${text(22, y + 26, purpose, 18, ink, 650)}
      ${text(22, y + 49, prop, 15, accent, 600)}
      ${compact ? text(left, detailY - 6, "Inline", 13, secondary, 600) + text(right, detailY - 6, "Button surface", 13, secondary, 600) : ""}${text(left, detailY + (compact ? 14 : -3), element, 16, ink, 650)}
      ${text(right, detailY + (compact ? 14 : -3), element, 16, ink, 650)}
      ${text(left, detailY + (compact ? 33 : 19), inline, 14, secondary)}
      ${text(right, detailY + (compact ? 33 : 19), surface, 14, secondary)}
      ${text(compact ? 156 : 22, compact ? y + 33 : y + 71, keys, 14, secondary)}`
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>Semantics and appearance are separate choices</title>
    <desc>The href determines the element and keyboard behavior on both surfaces.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${paper}"/>
    <g font-family="system-ui, sans-serif">
      ${text(16, 28, "Choose a purpose, then a surface", compact ? 17 : 20, ink, 650)}
      ${compact ? "" : text(203, 62, "Inline", 15, accent, 600) + text(420, 62, "Button surface", 15, accent, 600)}${row(compact ? 38 : 73, "Navigate", "href supplied", "Native anchor", "Enter", "Text in a passage", "Standalone link")}
      ${row(compact ? 166 : 169, "Act", "href omitted", "Native button", "Enter or Space", "Inline action", "Standalone action")}
    </g>
  </svg>`
}
