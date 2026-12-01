const associations = [
  { member: "Form.Header", result: "Group name", text: "Email digest" },
  { member: "Form.Body → Toggle", result: "Switch name", text: "Send digest" },
  { member: "Form.Footer", result: "Group description", text: "Uses the account email." },
];

export function renderFigure({ theme, width, height }) {
  const narrow = width < 480;
  const dark = theme === "dark";
  const background = dark ? "#192629" : "#eaf2f2";
  const card = dark ? "#24373b" : "#ffffff";
  const ink = dark ? "#f0f6f5" : "#142e33";
  const accent = dark ? "#97ded6" : "#21675e";
  const rowHeight = narrow ? 112 : 72;
  const gap = 8;
  const cards = associations.map(({ member, result, text }, index) => {
    const x = narrow ? 16 : Math.round(width * 0.49);
    const y = narrow ? 56 : 29;
    return `<g transform="translate(12,${12 + index * (rowHeight + gap)})">
      <rect width="${width - 24}" height="${rowHeight}" rx="9" fill="${card}"/>
      <text x="16" y="${narrow ? 28 : 44}" font-size="17" font-weight="600" fill="${ink}">${member}</text>
      <text x="${x}" y="${y}" font-size="14" font-weight="600" fill="${accent}">${result}</text>
      <text x="${x}" y="${y + 25}" font-size="17" fill="${ink}">${text}</text>
    </g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>Names and description in the email digest example</title>
    <desc>The adjacent header and footer label the body group. The switch inside the body has its own accessible name.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${background}"/>
    <g font-family="system-ui, sans-serif">${cards.join("")}</g>
  </svg>`;
}
