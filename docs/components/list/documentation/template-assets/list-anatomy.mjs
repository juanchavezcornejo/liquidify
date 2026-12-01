export function renderFigure({ theme, width, height }) {
  const compact = width < 500
  const dark = theme === "dark"
  const paper = dark ? "#15202b" : "#f4f7f9"
  const surface = dark ? "#20303d" : "#ffffff"
  const ink = dark ? "#f1f6f9" : "#1e3040"
  const secondary = dark ? "#c4d4df" : "#435b6e"
  const accent = dark ? "#98dfce" : "#176955"
  const line = dark ? "#5f7887" : "#adbdc6"
  const margin = compact ? 12 : 22
  const inner = margin + 20
  const panel = (y, h) => `<rect x="${margin}" y="${y}" width="${width - 2 * margin}" height="${h}" rx="10" fill="${surface}" stroke="${line}"/>`
  const label = (x, y, value, color = ink, size = 15, weight = 450) =>
    `<text x="${x}" y="${y}" fill="${color}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}">${value}</text>`
  const shapes = [
    `<rect width="${width}" height="${height}" fill="${paper}"/>`,
    label(margin, 31, "Where a ref points", ink, 22, 650),
    panel(49, compact ? 113 : 81),
    label(inner, 76, "List → div", accent, 17, 650),
    label(compact ? inner : width / 2, compact ? 103 : 76, "List.Section → div", accent, 17, 650),
    label(inner, compact ? 128 : 105, compact ? "The section header names its list." : "The section header names its list. The footer describes it.", secondary),
  ]
  if (compact) shapes.push(label(inner, 149, "The footer describes it.", secondary))
  const top = compact ? 181 : 150
  const spacing = compact ? 52 : 40
  shapes.push(panel(top, height - top - 14), label(inner, top + 29, "Inside each list item", ink, 17, 650))
  const rows = [["Navigation", "anchor"], ["Action", "button"], ["Selection", "radio input"], ["Read-only", "list item"]]
  for (const [i, [mode, element]] of rows.entries()) {
    const y = top + 44 + i * spacing
    shapes.push(`<path d="M ${inner} ${y} H ${width - inner}" stroke="${line}"/>`)
    shapes.push(label(inner, y + 24, mode, secondary), label(compact ? 156 : width / 2, y + 24, "ref → " + element, accent, 16, 600))
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">${shapes.join("")}</svg>`
}
