export function renderFigure({ theme, width, height }) {
  const compact = width < 420;
  const dark = theme === "dark";
  const ink = dark ? "#f1f5ff" : "#192e4c";
  const accent = dark ? "#a5d6ff" : "#245785";
  const paper = dark ? "#142335" : "#eff5fc";
  const card = dark ? "#21374d" : "#ffffff";
  const line = dark ? "#6694b9" : "#799bb9";

  function box(x, y, w, lines) {
    return `<rect x="${x}" y="${y}" width="${w}" height="70" rx="8" fill="${card}" stroke="${line}"/>
      <text x="${x+14}" y="${y+27}" fill="${accent}" font-weight="650" font-size="14">${lines[0]}</text>
      <text x="${x+14}" y="${y+51}" fill="${ink}" font-size="17">${lines[1]}</text>`;
  }

  const left = box(16, 14, compact ? width - 32 : 220, ["HTML label contains Label", "“Collection name”"]);
  const right = box(compact ? 16 : width - 220, compact ? 138 : 14, compact ? width - 32 : 204,
    ["TextField renders an input", "Editable name"]);
  const arrow = compact ? "M38 86 V129 M33 123 l5 6 5-6" : `M240 49 H${width-225} M${width-232} 44 l7 5 -7 5`;
  const relationship = compact
    ? '<text x="53" y="115">htmlFor matches id</text>'
    : `<text x="${width/2}" y="110" text-anchor="middle">The label’s htmlFor matches the input’s id</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <title>Connecting a visible field label to its input</title>
    <desc>The HTML label contains the visible Label component. Matching the label’s htmlFor to the TextField input’s id gives the input its name and makes clicking the label focus it.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${paper}"/>
    <g font-family="system-ui, sans-serif">${left}${right}
      <path d="${arrow}" stroke="${accent}" fill="none" stroke-width="2" stroke-linecap="round"/>
      <g fill="${accent}" font-size="15" font-weight="600">${relationship}</g>
    </g>
  </svg>`;
}
