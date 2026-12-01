// Conceptual ownership diagram, not a capture of rendered component behavior.
export function renderFigure({ theme, width, height }) {
  const small = width < 600, dark = theme === "dark"
  const bg = dark ? "#121a23" : "#f2f6fa", surface = dark ? "#1c2a38" : "#ffffff"
  const ink = dark ? "#eef5fc" : "#142536", muted = dark ? "#c4d1df" : "#44576b"
  const accent = dark ? "#7edbe2" : "#006978", line = dark ? "#728a9e" : "#91a6b8"
  const txt = (x, y, text, size = 17, color = ink) => `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-family="system-ui, sans-serif">${text}</text>`
  const box = (x, y, w, h, title, lines) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${surface}" stroke="${line}"/>${txt(x + 18, y + 30, title, 19, accent)}${lines.map((s, i) => txt(x + 18, y + 62 + i * 26, s, 16, muted)).join("")}`
  let content = txt(24, 38, small ? "Who owns what?" : "Disclosure and application ownership", small ? 24 : 28)
  content += txt(24, 68, "Conceptual structure", 16, muted)
  if (small) {
    content += `<rect x="24" y="92" width="312" height="354" rx="16" fill="none" stroke="${accent}" stroke-width="2"/>`
    content += txt(40, 122, "AppBar.ExpandableRegion", 20, accent)
    content += box(40, 144, 280, 106, "Named trigger", ["Requests open or close.", "Links to the item group."])
    content += txt(164, 274, "↓", 25, accent)
    content += box(40, 290, 280, 136, "Persistent items", ["Hidden + inert when closed.", "Stable ids retain child state.", "Placement does not reset it."])
    content += box(24, 488, 312, 174, "Your application", ["Runs each child action.", "Calls close when appropriate.", "Chooses a focus destination.", "Owns durable data storage."])
    content += txt(24, 698, "Save durable drafts in application storage.", 15, muted)
  } else {
    content += `<rect x="24" y="92" width="912" height="206" rx="16" fill="none" stroke="${accent}" stroke-width="2"/>`
    content += txt(44, 126, "AppBar.ExpandableRegion", 21, accent)
    content += box(44, 146, 300, 130, "Named trigger", ["Requests open or close.", "Links to the persistent item group."])
    content += txt(369, 215, "→", 32, accent)
    content += box(418, 146, 498, 130, "Persistent items", ["Closed items are hidden and inert.", "Stable ids retain state through placement changes."])
    content += box(24, 330, 912, 110, "Your application", ["Runs child actions, decides when to close, chooses focus and owns durable storage."])
    content += txt(24, 468, "Save durable drafts in application storage.", 15, muted)
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description"><title id="title">AppBar.ExpandableRegion and application ownership</title><desc id="description">The region links a disclosure trigger to retained controls. The application runs actions, chooses when to close and saves drafts.</desc><rect width="${width}" height="${height}" fill="${bg}"/>${content}</svg>`
}
