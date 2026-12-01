// The two routes through the action click handler, including controlled ownership.
export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const background = dark ? "#172528" : "#f2f7f6"
  const ink = dark ? "#f2faf8" : "#142d2c"
  const line = dark ? "#74c1ad" : "#25634f"
  const card = dark ? "#24393b" : "#ffffff"
  const small = width < 500
  const mid = width / 2
  const gap = small ? 6 : 10
  const half = mid - 3 * gap
  const box = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${card}" stroke="${line}" stroke-width="1.5"/>`
  const label = (x, y, value, size, weight = 450) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}">${value}</text>`
  const left = half / 2 + gap * 2
  const right = width - left
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${background}"/>
    ${label(mid, 29, "After an enabled action runs", small ? 17 : 21, 700)}
    ${label(mid, 54, "Did its click handler call preventDefault()?", small ? 14 : 17)}
    <path d="M ${mid} 65 V 78 H ${left} V 93 M ${mid} 78 H ${right} V 93" fill="none" stroke="${line}" stroke-width="2"/>
    ${box(gap * 2, 93, half, 97)}${box(width - gap * 2 - half, 93, half, 97)}
    ${label(left, 119, "Yes", 16, 700)}${label(right, 119, "No", 16, 700)}
    ${label(left, 146, "Skip automatic", small ? 15 : 19)}${label(left, 168, "dismissal", small ? 15 : 19)}
    ${label(right, 146, "Request", small ? 15 : 19)}${label(right, 168, "dismissal", small ? 15 : 19)}
  </svg>`
}
