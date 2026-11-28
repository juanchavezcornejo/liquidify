export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark", bg = dark ? "#15171c" : "#f5f7fa", fg = dark ? "#f5f7fb" : "#192332", muted = dark ? "#bec8d6" : "#4c5a6d", card = dark ? "#222834" : "#ffffff", accent = dark ? "#8fc7ff" : "#145a9e", stroke = dark ? "#45546a" : "#bccbdc"
  const mobile = width < 600
  const boxes = mobile ? [[20, 70, 320, 114], [20, 228, 320, 114], [20, 386, 320, 114]] : [[24, 76, 280, 144], [340, 76, 280, 144], [656, 76, 280, 144]]
  const text = (x, y, value, size = 18, color = fg, weight = 400) => `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" font-family="system-ui, sans-serif">${value}</text>`
  const labels = [["Table", "Selection and row identity", "Requests a change"], ["Application", "Validates and stores state", "Owns sorting and row data"], ["Next render", "Receives updated props", "Keeps surviving keyed cells"]]
  const cards = boxes.map(([x, y, w, h], i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${card}" stroke="${stroke}"/>${text(x + 18, y + 34, labels[i][0], 23, fg, 650)}${text(x + 18, y + 65, labels[i][1], 18, muted)}${text(x + 18, y + 92, labels[i][2], 18, muted)}`).join("")
  const arrows = mobile ? `<path d="M180 188v32"/><path d="M180 346v32"/>` : `<path d="M310 148h22"/><path d="M626 148h22"/>`
  const note = mobile ? text(20, 542, "Collapsed or removed rows unmount.", 17, muted) + text(20, 568, "Store durable drafts outside their cells.", 17, muted) : text(24, 270, "Collapsed or removed rows unmount. Store durable drafts outside their cells.", 19, muted)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${accent}"/></marker></defs><rect width="100%" height="100%" fill="${bg}"/>${text(mobile ? 20 : 24, 40, "Who owns a table change?", mobile ? 24 : 27, fg, 650)}${cards}<g fill="none" stroke="${accent}" stroke-width="3" marker-end="url(#arrow)">${arrows}</g>${note}</svg>`
}
