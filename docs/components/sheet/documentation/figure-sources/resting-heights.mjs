// Compare the same viewport at the three stops in the ticket details example.
export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const paper = dark ? "#17232d" : "#f3f6f9"
  const ink = dark ? "#f1f5f8" : "#142b3a"
  const fill = dark ? "#63c5bd" : "#579f98"
  const border = dark ? "#abc3cf" : "#435866"
  const narrow = width < 480
  const stops = [
    { label: "Medium", description: "Opens here", fraction: 0.5 },
    { label: "Fraction", description: "Intermediate stop", fraction: 0.75 },
    { label: "Large", description: "Fully expanded", fraction: 1 },
  ]
  function label(x, y, value, size, weight = 400) {
    return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}">${value}</text>`
  }
  const stopsSvg = stops.map((stop, index) => {
    const x = narrow ? 18 : 22 + index * (width / 3)
    const y = narrow ? 22 + index * 94 : 22
    const w = narrow ? 94 : width / 3 - 50
    const h = narrow ? 68 : 100
    const textX = narrow ? x + w + 18 : x
    const textY = narrow ? y + 24 : y + h + 28
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${border}" stroke-width="2"/>
      <rect x="${x+2}" y="${y+h*(1-stop.fraction)+2}" width="${w-4}" height="${h*stop.fraction-4}" fill="${fill}"/>
      ${label(textX, textY, stop.label + " · " + stop.fraction * 100 + "%", 17, 700)}
      ${label(textX, textY + 24, stop.description, 15)}`
  }).join("")
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${paper}"/><g fill="${ink}" font-family="Arial, Helvetica, sans-serif">${stopsSvg}</g></svg>`
}
