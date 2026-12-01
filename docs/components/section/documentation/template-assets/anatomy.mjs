// A relationship diagram of the first group in the profile example.
export function renderFigure({ theme, width, height }) {
  const narrow = width < 500;
  const palette = theme === "dark"
    ? { page: "#171c22", card: "#2b343e", text: "#f2f5f7", note: "#acd1ed", rule: "#8297aa" }
    : { page: "#f7f9fa", card: "#e5ebef", text: "#1b2936", note: "#245877", rule: "#74879a" };

  function label(x, y, text, { size = 16, weight = 450, note = false } = {}) {
    return `<text x="${x}" y="${y}" fill="${note ? palette.note : palette.text}" font-size="${size}" font-weight="${weight}">${text}</text>`;
  }

  const end = narrow ? 300 : 320;
  const top = narrow ? 78 : 61;
  const line = top + 49;
  const name = narrow
    ? label(22, 29, "Group name", { note: true, size: 14 }) + label(22, 54, "Profile", { weight: 650, size: 20 })
    : label(28, 39, "Profile", { weight: 650, size: 20 }) + label(358, 39, "Group name", { note: true });
  const separator = narrow
    ? label(24, 204, "One separator between two rows", { size: 15, note: true })
    : label(358, line + 5, "One separator between two rows", { size: 15, note: true });
  const description = narrow
    ? label(22, 247, "Group description", { note: true, size: 14 }) + label(22, 272, "Your team can see these details.")
    : label(28, 207, "Your team can see these details.") + label(358, 207, "Group description", { note: true });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" rx="14" fill="${palette.page}" />
    <g font-family="system-ui, sans-serif">
      ${name}
      <rect x="16" y="${top}" width="${end - 16}" height="98" rx="13" fill="${palette.card}" />
      ${label(30, top + 31, "Name", { weight: 600 })}
      ${label(128, top + 31, "Ada Lovelace")}
      <path d="M30 ${line} H${end - 14}" stroke="${palette.rule}" />
      ${label(30, top + 79, "Role", { weight: 600 })}
      ${label(128, top + 79, "Administrator")}
      ${separator}
      ${description}
    </g>
  </svg>`;
}
