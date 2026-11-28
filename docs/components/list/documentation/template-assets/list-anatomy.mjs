// Conceptual DOM/ref diagram checked against list.tsx and the compiled examples.
export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark", small = width < 600
  const bg = dark ? "#111820" : "#f4f7fa", surface = dark ? "#1d2935" : "#ffffff"
  const ink = dark ? "#f0f6fc" : "#152637", muted = dark ? "#c2d0dd" : "#41556a"
  const line = dark ? "#71889d" : "#8da3b7", accent = dark ? "#79d4dd" : "#006c78"
  const escape = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  const text = (x, y, value, size = 18, fill = ink, mono = false) => `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-family="${mono ? "ui-monospace, monospace" : "system-ui, sans-serif"}">${escape(value)}</text>`
  const box = (x, y, w, h, title, lines) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${surface}" stroke="${line}"/>${text(x + 18, y + 30, title, 18, accent, true)}${lines.map((v, i) => text(x + 18, y + 58 + i * 25, v, 16, muted)).join("")}`
  let content = text(24, 36, small ? "Structure and refs" : "Structure and ref ownership", small ? 21 : 26)
  content += text(24, 64, "Conceptual DOM diagram", 16, muted)
  const w = width - 48
  content += box(24, 88, w, 88, "List → div", [small ? "Root ref / className → div." : "Root ref and className target this div."])
  content += box(24, 192, w, 112, "List.Section → div", [small ? "Section ref / className → div." : "Section ref and className → wrapper.", "Section ARIA → inner ul."])
  content += text(42, 336, "Header / labelProps", 17, muted, true)
  content += `<rect x="24" y="352" width="${w}" height="${small ? 570 : 204}" rx="12" fill="none" stroke="${accent}" stroke-width="2"/>`
  content += text(42, 384, "ul → native list", 18, accent, true)
  const rows = [
    ["Navigation row", ["li contains a native anchor", "Item ref → a"]],
    ["Action row", ["li contains a native button", "Item ref → button"]],
    ["Selection row", ["li contains label + radio", "Item ref → input"]],
    ["Static row", ["li presents read-only content", "Item ref → li"]],
  ]
  rows.forEach(([title, lines], i) => {
    const x = small ? 40 : 40 + (i % 2) * ((w - 48) / 2 + 16)
    const y = small ? 404 + i * 126 : 402 + Math.floor(i / 2) * 72
    if (small) content += box(x, y, w - 32, 112, title, lines)
    else content += text(x, y + 12, title, 17, accent) + text(x, y + 36, lines.join("; "), 14, muted)
  })
  const footerY = small ? 956 : 590
  content += text(42, footerY, "Footer / footerProps", 17, muted, true)
  const notes = small ? ["Header/footer sit outside ul.", "Every Item className → li.", "Interactive refs → control."] : ["Header and footer sit outside ul. Every Item className targets li; interactive refs target the native control."]
  content += notes.map((v, i) => text(24, footerY + 42 + i * 25, v, 16, muted)).join("")
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"><rect width="${width}" height="${height}" fill="${bg}"/>${content}</svg>`
}
