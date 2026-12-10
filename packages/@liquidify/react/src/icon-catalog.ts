import type { ReactNode } from "react"
import { REVIEWED_ICON_GLYPHS } from "./icon-reviewed"

// Original Liquidify outlines on a 24 × 24 viewBox. Paths use the shared
// Icon stroke and currentColor. Concept references live in docs/icons/catalog.tsv.
export const REDRAWN_ICON_OUTLINES = {
  bold: REVIEWED_ICON_GLYPHS.bold,
  italic: REVIEWED_ICON_GLYPHS.italic,
  underline: "M6.5 4.5V12a5.5 5.5 0 0 0 11 0V4.5M5 20h14",
  strikethrough: REVIEWED_ICON_GLYPHS.strikethrough,
  "doc-text":
    "M5 5a1.5 1.5 0 0 1 1.5-1.5H14L19 8v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5Zm9-1.5V8h5M8 12h8m-8 4.2h6",
  gear: "m10 3.5-.9 2.7-2.8.6-2.2-.5L3 8.6l1.9 2-.1 2.9L3 15.3l1.2 2.5 2.7-.5 2.2.9 1 2.3h3.8l1-2.3 2.2-.9 2.7.5 1.2-2.5-1.8-1.8-.1-2.9 1.9-2-1.1-2.3-2.2.5-2.8-.6-.9-2.7h-4Zm2 5.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  image:
    "M4 6a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18V6Zm.3 10.5 4.4-4 3.4 3 4.5-4.5 3.1 3m-8-5.6h.1",
  bookmark: "M7 4.5h10a.7.7 0 0 1 .7.7v14.5L12 16l-5.7 3.7V5.2a.7.7 0 0 1 .7-.7Z",
  search: "M10.5 4.2a6.3 6.3 0 1 0 0 12.6 6.3 6.3 0 0 0 0-12.6Zm4.8 10.6 4.5 4.6",
  house: "M3.5 11 12 4l8.5 7m-2-1.3V19h-4.1v-5.5H9.6V19H5.5V9.7",
  person: "M12 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM4.5 19c.9-3.4 3.7-5.3 7.5-5.3s6.6 1.9 7.5 5.3",
  tray: "M4.3 12 6 6h12l1.7 6v6.5H4.3V12Zm0 .5h4.5l1.2 2.2h4l1.2-2.2h4.5",
  paperplane: REVIEWED_ICON_GLYPHS.paperplane,
  bell: "M4.5 16.5c1.2-.8 2.1-2 2.1-3.9v-2a5.4 5.4 0 0 1 10.8 0v2c0 1.9.9 3.1 2.1 3.9h-15ZM10 19a2.3 2.3 0 0 0 4 0m-2-14V3.5",
} satisfies Record<string, ReactNode>

export const ICON_OUTLINES = {
  // Navigation
  "zoom-in": "M15.9 9.7a6.3 6.3 0 1 1-12.6 0 6.3 6.3 0 0 1 12.6 0Zm-1.8 4.5 6.3 6.3M7 9.7h5.2M9.6 7.1v5.2",
  "zoom-out": "M15.9 9.7a6.3 6.3 0 1 1-12.6 0 6.3 6.3 0 0 1 12.6 0Zm-1.8 4.5 6.3 6.3M7 9.7h5.2",
  "arrow-back": "M20 12H4m7-7-7 7 7 7",
  "arrow-forward": "M4 12h16m-7-7 7 7-7 7",
  "arrow-up": "M12 20V4m-7 7 7-7 7 7",
  "arrow-down": "M12 4v16m-7-7 7 7 7-7",
  "chevron-forward": "m9 5 7 7-7 7",
  "chevron-down": "m5 9 7 7 7-7",
  "arrow-up-to-line": "M4 4h16m-8 16V8m-5 5 5-5 5 5",
  "arrow-down-to-line": "M4 20h16m-8-16v12m-5-5 5 5 5-5",
  "arrow-clockwise": "M20 4v6h-6m6-1a8 8 0 1 0-1 8",
  "arrow-up-right": "M7 17 17 7M8 7h9v9",
  minimize: "M4 4l6 6m-6 0h6V4m10 16-6-6m6 0h-6v6",
  maximize: "M10 10 4 4m0 6V4h6m4 10 6 6m0-6v6h-6",
  location: "m4 10 16-6-6 16-3.2-6.8L4 10Z",
  "map-pin": "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  map: "m3.5 6 5.7-2.5 5.6 2.6 5.7-2.3V18l-5.7 2.5-5.6-2.6-5.7 2.3V6Zm5.7-2.5V18m5.6-11.9v14.4",
  compass: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Zm3.8 4.7-2 5.6-5.6 2 2-5.6 5.6-2Z",

  // Editing
  scissors: "M6.5 13.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm11 0a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM8.5 14.3 17.5 4m-2 10.3L6.5 4",
  clipboard: "M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 4h6v3H9V4Zm-1 8h8m-8 4h5",
  undo: "M8 5 4 9l4 4M4 9h10.5a5 5 0 0 1 0 10H10",
  redo: "m16 5 4 4-4 4m4-4H9.5a5 5 0 0 0 0 10H14",
  "square-pencil":
    "M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5m-9 1 .7-3.1L17.6 4l2.4 2.4-6.9 6.9L10 14Z",
  duplicate:
    "M9 7V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-1M4 11a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7Zm3 3.5h5m-2.5-2.5v5",
  pencil: "m4.5 19.5 1-4.4L16.8 3.8l3.4 3.4L8.9 18.5l-4.4 1Zm10-13.4 3.4 3.4",
  plus: "M5 12h14m-7-7v14",
  minus: "M5 12h14",
  "document-search":
    "M11 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7l4 4v2m-4-6v4h4M7.5 11h4M7.5 15h2m7-3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm2.5 6 2 2",
  filter: "M4 6h16M7 12h10m-7 6h4",
  sort: "M8 19V5m-4 4 4-4 4 4m4-4v14m-4-4 4 4 4-4",
  eraser: REVIEWED_ICON_GLYPHS.eraser,
  crop: "M7 3v12a2 2 0 0 0 2 2h12M3 7h12a2 2 0 0 1 2 2v12",
  "rotate-left": "M4 11h5m-5 0V6m0 5a8 8 0 1 1 2 6",
  "flip-horizontal": REVIEWED_ICON_GLYPHS["flip-horizontal"],
  eyedropper: "m14 7 3-3a2.1 2.1 0 0 1 3 3l-3 3m-4-4 5 5m-4-4L5 16l-.6 3.6L8 19l9-9",
  superscript: REVIEWED_ICON_GLYPHS.superscript,
  subscript: REVIEWED_ICON_GLYPHS.subscript,
  "align-left": "M4 5h16M4 10h11M4 15h16M4 20h11",
  "align-center": "M4 5h16M7 10h10M4 15h16M7 20h10",
  "align-right": "M4 5h16M9 10h11M4 15h16M9 20h11",
  justify: "M4 5h16M4 10h16M4 15h16M4 20h16",
  "text-size": REVIEWED_ICON_GLYPHS["text-size"],
  command:
    "M8.5 8.5h7v7h-7v-7Zm0 0H5.8a2.7 2.7 0 1 1 2.7-2.7v2.7Zm7 0V5.8a2.7 2.7 0 1 1 2.7 2.7h-2.7Zm0 7h2.7a2.7 2.7 0 1 1-2.7 2.7v-2.7Zm-7 0v2.7a2.7 2.7 0 1 1-2.7-2.7h2.7Z",
  paintpalette: REVIEWED_ICON_GLYPHS.paintpalette,
  "list-number": REVIEWED_ICON_GLYPHS["list-number"],
  "list-number-rtl": REVIEWED_ICON_GLYPHS["list-number-rtl"],
  indent: "M4 5h16m-9 5h9m-9 4h9M4 19h16M4 12h4m-2-2 2 2-2 2",
  paragraph: REVIEWED_ICON_GLYPHS.paragraph,
  sidebar:
    "M4 6a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18V6Zm5-1.5v15M6 8h1m-1 3h1",
  table: REVIEWED_ICON_GLYPHS.table,

  // Files and sharing
  file: "M6 4h8l4 4v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4Zm8 0v4h4",
  "folder-plus": REVIEWED_ICON_GLYPHS["folder-plus"],
  paperclip: "m16 8-6.8 6.8a1.7 1.7 0 0 0 2.4 2.4l7.1-7.1a3.5 3.5 0 0 0-5-5l-8 8a5 5 0 0 0 7.1 7.1l6-6",
  printer: "M7 8V4h10v4m-10 8H4V9h16v7h-3M7 13h10v7H7v-7Zm9-2h1",
  download: "M12 4v10m-4-4 4 4 4-4M4 15v4h16v-4",
  upload: "M12 14V4m-4 4 4-4 4 4M4 15v4h16v-4",
  "import-file": REVIEWED_ICON_GLYPHS["import-file"],
  archive: "M4 5h16v4H4V5Zm1.5 4v10h13V9m-8.5 4.5h4",
  cloud: "M7.5 17.5a4 4 0 1 1 .3-8 4.8 4.8 0 0 1 9.2 1 3.5 3.5 0 1 1 .5 7h-10Z",
  "cloud-download": "M8 15H7a3.5 3.5 0 0 1 0-7 5 5 0 0 1 9.8.2 3.4 3.4 0 0 1 .2 6.8h-1m-4-2v7m-3-3 3 3 3-3",
  "cloud-upload": "M8 16H7a3.5 3.5 0 0 1 0-7 5 5 0 0 1 9.8.2 3.4 3.4 0 0 1 .2 6.8h-1m-4 4v-8m-3 3 3-3 3 3",
  "hard-drive": "m4 14 3-8h10l3 8v4H4v-4Zm0 0h16m-4 2h1",
  books: REVIEWED_ICON_GLYPHS.books,
  "document-scan": "M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M8.5 7.5h5l2 2v7h-7v-9Zm2 4h3m-3 2.5h3",
  "qr-code": "M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h2v3h-2v3m3-1h3v-5m-1 2h1M7 7h.1m9.9 0h.1M7 17h.1",
  barcode: REVIEWED_ICON_GLYPHS.barcode,
  "file-zip": REVIEWED_ICON_GLYPHS["file-zip"],

  // People and communication
  account:
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4.1a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4ZM6 18.3a6.5 6.5 0 0 1 12 0",
  "person-plus":
    "M9.2 5a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6ZM3.5 19v-1a5 5 0 0 1 5-4.5H10a5 5 0 0 1 5 4.5v1m1-9h5m-2.5-2.5v5",
  contact: "M4 6h16v12H4V6Zm5 3a1.6 1.6 0 1 0 0 3.2A1.6 1.6 0 0 0 9 9Zm-2.5 6a2.7 2.7 0 0 1 5 0m2.5-5h3m-3 4h3",
  mail: "M4 6h16v12H4V6Zm0 1 8 6 8-6",
  "mail-badge": REVIEWED_ICON_GLYPHS["mail-badge"],
  message: "M7 4.5h10A4 4 0 0 1 21 8.5v4a4 4 0 0 1-4 4h-5L6 20v-3.7a4 4 0 0 1-3-3.8v-4a4 4 0 0 1 4-4Z",
  messages:
    "M7 4h7a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-4l-5 3v-3.8A3 3 0 0 1 4 10V7a3 3 0 0 1 3-3Zm13 5a2.8 2.8 0 0 1 1 2.1v3.6a2.8 2.8 0 0 1-2.8 2.8H17V21l-5-3.5h-1",
  reply: "M10 5v4h3c5.5 0 7.5 3.3 7.5 9.5-1.7-3-4.1-4.5-7.5-4.5h-3v4L4 11.5 10 5Z",
  "forward-message": "M14 5v4h-3c-5.5 0-7.5 3.3-7.5 9.5C5.2 15.5 7.6 14 11 14h3v4l6-6.5L14 5Z",
  phone:
    "M5.5 4h3.2l1.8 4.5-2.3 2a12 12 0 0 0 5.3 5.3l2-2.3 4.5 1.8v3.2a1.6 1.6 0 0 1-1.8 1.5A16 16 0 0 1 4 5.8 1.6 1.6 0 0 1 5.5 4Z",
  video: "M4.5 7h10v10h-10V7Zm10 3 5-2.5v9l-5-2.5",
  "bell-off": "M4 4l16 16M6 7.5a6.1 6.1 0 0 0-.5 2.5v3.2L4 16h12M9.5 19a2.6 2.6 0 0 0 5 0M9.4 4.8a6 6 0 0 1 9.1 5.2v3",
  "thumbs-up": "M4 10h3v9H4v-9Zm3 1 4-6c1.5-2 3-.7 2.8 1.2l-.5 3.3H18a2 2 0 0 1 2 2.3l-1 5.8a2 2 0 0 1-2 1.4h-7l-3-.8",
  "thumbs-down": "M4 14h3V5H4v9Zm3-1 4 6c1.5 2 3 .7 2.8-1.2l-.5-3.3H18a2 2 0 0 0 2-2.3l-1-5.8A2 2 0 0 0 17 5h-7l-3 .8",
  heart: "M12 20 s-8-4.5-8-10a4.4 4.4 0 0 1 8-2.6A4.4 4.4 0 0 1 20 10c0 5.5-8 10-8 10Z",
  star: "m12 3.6 2.5 5.2 5.8.8-4.2 4.1 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.2-4.1 5.8-.8L12 3.6Z",
  translate: "M4 7h10M9 4v3m3 0c-.6 4.5-3 7.3-7 9.5M6 9c1.1 2.4 2.7 4.1 5 5.4m2 5.6 3.5-8.5L20 20m-5.8-2.7h4.6",

  // Media
  play: "M8 5v14l11-7L8 5Z",
  pause: "M7 5h2.5v14H7V5Zm7.5 0H17v14h-2.5V5Z",
  stop: "M6 6h12v12H6V6Z",
  record: REVIEWED_ICON_GLYPHS.record,
  "skip-next": "M6 5.5v13L16 12 6 5.5Zm12 0v13",
  "skip-previous": "M18 5.5v13L8 12l10-6.5Zm-12 0v13",
  "fast-forward": "M4 6v12l8-6-8-6Zm8 0v12l8-6-8-6Z",
  rewind: "M20 6v12l-8-6 8-6Zm-8 0v12l-8-6 8-6Z",
  repeat: "M20 10V6H8a4 4 0 0 0-4 4m13 0 3-4-3-3M4 14v4h12a4 4 0 0 0 4-4M7 14 4 18l3 3",
  shuffle: REVIEWED_ICON_GLYPHS.shuffle,
  "volume-off": "M4 10h3l4-3v10l-4-3H4v-4Zm11 0 5 5m0-5-5 5",
  microphone: "M9 7a3 3 0 1 1 6 0v5a3 3 0 0 1-6 0V7Zm-3 4.5v.5a6 6 0 0 0 12 0v-.5M12 18v3m-3 0h6",
  "microphone-off":
    "M4 4l16 16M9 6.5A3 3 0 0 1 15 7v4m-6-.5V12a3 3 0 0 0 4 2.8M6 11.5v.5a6 6 0 0 0 9.4 4.9M18 11.5v.5c0 .6-.1 1.2-.3 1.8M12 18v3m-3 0h6",
  headphones:
    "M4 14v-2a8 8 0 0 1 16 0v2M4 13h2a2 2 0 0 1 2 2v3a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2v-4Zm16 0h-2a2 2 0 0 0-2 2v3a1 1 0 0 0 1 1h1a2 2 0 0 0 2-2v-4Z",
  music:
    "M10 16V6l8-2v10m-8 2c0 1.8-1.5 3-3.5 3 s-3-1-3-2.1 1.3-2.6 3.5-2.6c1.4 0 2.6.5 3 1.7Zm8-2c0 1.8-1.5 3-3.5 3 s-3-1-3-2.1 1.3-2.6 3.5-2.6c1.4 0 2.6.5 3 1.7Z",
  camera: "M4 8h4l1.5-2.5h5L16 8h4v10H4V8Zm8 2.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z",
  images: "M7 6V4h13v13h-2M4 8h13v12H4V8Zm0 9 4-4 2.5 2.5 2-1.5 4.5 6m-3-9h.1",
  film: "M4 5h16v14H4V5Zm4 0v14m8-14v14M4 9h4m-4 6h4m8-6h4m-4 6h4",
  captions: "M4 6h16v11h-5l-4 3v-3H4V6Zm7 4a2 2 0 1 0 0 3m5-3a2 2 0 1 0 0 3",
  "picture-in-picture": "M11 17H4V5h16v6m-8 2h8v6h-8v-6Z",
  "screen-share": "M9 16H4V5h16v7m-9-2h8v8h-8v-8Zm3 10h2m-1-2v2",
  waveform: "M4 12h2m1.5-3v6m3-11v16m3-13v10m3-8v6m2-3h2",

  // Status and settings
  help: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1.1-1.5 2.1m0 3h.1",
  lightbulb: "M9.2 16.1c-.1-2.1-.8-3.5-1.8-5.1A5.5 5.5 0 1 1 16.6 11c-1 1.6-1.7 3-1.8 5.1H9.2Zm.2 2.5h5.2m-4 2.2h2.8",
  error: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Zm0 4.5v5m0 3h.1",
  lock: "M7.5 10V8a4.5 4.5 0 0 1 9 0v2M5.5 10h13v10h-13V10Zm6.5 4v2.5",
  unlock: REVIEWED_ICON_GLYPHS.unlock,
  key: REVIEWED_ICON_GLYPHS.key,
  eye: "M3.5 12S6.7 6.5 12 6.5 20.5 12 20.5 12 17.3 17.5 12 17.5 3.5 12 3.5 12Zm8.5-2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  "eye-off":
    "M4 4l16 16M6.2 8.3A13.3 13.3 0 0 0 3.5 12s3.2 5.5 8.5 5.5c1.3 0 2.5-.3 3.5-.9M9.3 7a8.4 8.4 0 0 1 2.7-.5c5.3 0 8.5 5.5 8.5 5.5a13 13 0 0 1-2.8 3.7",
  wifi: "M3.5 9a14 14 0 0 1 17 0M6 12.5a9.7 9.7 0 0 1 12 0M9 16a5 5 0 0 1 6 0m-3 3h.1",
  network:
    "M20.3 12a8.3 8.3 0 1 1-16.6 0 8.3 8.3 0 0 1 16.6 0ZM5.2 7.4c3.5 3.4 10.2 4.6 13.8 1.1M4.3 14.3c4.7 3.6 9.7 4.8 14.9 1.4M12.4 3.7C8.1 7.8 6.6 15.2 8.8 19.6m5.7-15.5c-1.3 5.2-.2 10.8 3.6 13.4M9.1 9.8a.65.65 0 1 0-1.3 0 .65.65 0 0 0 1.3 0Zm5.8.8a.65.65 0 1 0-1.3 0 .65.65 0 0 0 1.3 0Zm-5.1 6.1a.65.65 0 1 0-1.3 0 .65.65 0 0 0 1.3 0Z",
  cellular: "M5 19v-4m4.5 4v-7m4.5 7V9m4.5 10V5",
  battery: REVIEWED_ICON_GLYPHS.battery,
  power: "M12 3.5v8m4.5-5a7.5 7.5 0 1 1-9 0",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2m9-9h-2M5 12H3m15.4-6.4L17 7m-10 10-1.4 1.4m12.8 0L17 17M7 7 5.6 5.6",
  moon: "M20 14.5a7.5 7.5 0 0 1-10.5-10 8.2 8.2 0 1 0 10.5 10Z",

  // Tools and utilities
  clock: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Zm0 4v5l3 2",
  alarm: "M12 6a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM7 4 4 7m13-3 3 3M7 18l-1.5 2m11.5-2 1.5 2M12 9v4l2 1",
  timer: "M10 3.5h4m-2 0v3m4.8 1.8 1.7-1.8M12 6.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm0 3.5v4l2.3 1.3",
  hourglass:
    "M7 4.2h10v.9c0 3-2.2 4.4-3.8 5.9a1.4 1.4 0 0 0 0 2c1.6 1.5 3.8 2.9 3.8 5.9v.9H7v-.9c0-3 2.2-4.4 3.8-5.9a1.4 1.4 0 0 0 0-2C9.2 9.5 7 8.1 7 5.1v-.9Zm2 3h6m-3 6.1v2.3m-2.8 3.9 2.8-3.1 2.8 3.1",
  ruler:
    "M3.5 7.5h17a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Zm2.8 0v4m2.8-4v2.5m2.9-2.5v4.5m2.9-4.5v2.5m2.8-2.5v4",
  flag: "M5 20V5c4-2.5 6.5 3 11 .7L19 4.5v9l-3 1.2C11.5 17 9 11.5 5 14",
  pin: "M14 4 20 10l-2.5 1.3-2.3 3.4-.7 2.3-7.5-7.5 2.3-.7 3.4-2.3L14 4Zm-3 9-6 6",
  "arrow-uturn-backward-circle": REVIEWED_ICON_GLYPHS["arrow-uturn-backward-circle"],
  "chart-line": "M4 5v14h16M7 15l4-5 3 2.5 5-6m-4 0h4v4",
  "chart-pie": "M10.5 4a8 8 0 1 0 9.5 9.5h-9.5V4ZM14 4v6h6a6 6 0 0 0-6-6Z",
  calculator: "M6 4h12v16H6V4Zm3 3h6v3H9V7Zm0 6h.1m2.9 0h.1m2.9 0h.1M9 16h.1m2.9 0h.1m2.9 0h.1",
  cart: "M3.5 5h2l2.3 9.5h9.7L20 8H6.3m2.2 10.2h.1m8.4 0h.1",
  "credit-card": "M4 6h16v12H4V6Zm0 4h16M7 15h3",
  gift: "M4 9h16v4H4V9Zm1.5 4v7h13v-7M12 9v11m0-11C7.5 9 6.5 7.9 7 6.3c.5-2 3.3-2.2 5 2.7Zm0 0c4.5 0 5.5-1.1 5-2.7-.5-2-3.3-2.2-5 2.7Z",
  briefcase: "M4 8h16v11H4V8Zm5 0V5h6v3M4 12.5c4.8 1.4 11.2 1.4 16 0m-8-.3v2",
  "book-open": "M4 5c3.2 0 5.4.6 8 2.4C14.6 5.6 16.8 5 20 5v13c-3.2 0-5.4.6-8 2.4C9.4 18.6 7.2 18 4 18V5Zm8 2.4v13",
  terminal: "M4 5h16v14H4V5Zm3.5 4 3 3-3 3m5 0h4",
  display: "M4 5h16v11H4V5Zm8 11v3m-4 0h8",
  smartphone:
    "M8 3.5h8A1.5 1.5 0 0 1 17.5 5v14A1.5 1.5 0 0 1 16 20.5H8A1.5 1.5 0 0 1 6.5 19V5A1.5 1.5 0 0 1 8 3.5Zm2.5 14h3",
  airplane: REVIEWED_ICON_GLYPHS.airplane,
  rain: REVIEWED_ICON_GLYPHS.rain,
} satisfies Record<string, ReactNode>
