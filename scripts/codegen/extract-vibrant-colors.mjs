#!/usr/bin/env node
/**
 * Playwright script to extract Vibrant color hex values from Figma dev mode.
 *
 * Usage:
 *   node scripts/codegen/extract-vibrant-colors.mjs
 *
 * What it does:
 *   1. Opens Chromium (headed — you log in manually)
 *   2. Waits for you to sign into Figma
 *   3. Navigates to each preview frame in dev mode
 *   4. Extracts computed CSS background-color from color swatches in the inspect panel
 *   5. Writes tmp/refs/vibrant-colors.json
 */

import { chromium } from "playwright";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..", "..");
const OUT = resolve(ROOT, "tmp", "refs", "vibrant-colors.json");

const FIGMA_FILE = "V2YfCNVISELl1QO2SxELwE";

// Dev-mode URLs for each preview frame that contains vibrant color swatches.
const FRAMES = {
  // Ultrathin has 3 fills + 3 labels (no Quaternary)
  "ultrathin-dark":  { nodeId: "224-56307", mode: "dark",  label: "Ultrathin Dark" },
  "ultrathin-light": { nodeId: "224-56301", mode: "light", label: "Ultrathin Light" },
  // Regular has 4 fills + 4 labels (includes Quaternary)
  "regular-dark":    { nodeId: "224-56638", mode: "dark",  label: "Regular Dark" },
  "regular-light":   { nodeId: "224-56632", mode: "light", label: "Regular Light" },
};

function devUrl(nodeId) {
  return `https://www.figma.com/design/${FIGMA_FILE}?node-id=${nodeId}&m=dev`;
}

/** Poll until the user is logged into Figma. */
async function waitForLogin(page, timeoutMs = 300_000) {
  console.log("Waiting for Figma login...");
  console.log("  (Log in manually in the browser window that opened.)\n");

  const deadline = Date.now() + timeoutMs;

  // First, navigate to Figma to trigger the auth wall.
  await page.goto("https://www.figma.com/login", { waitUntil: "domcontentloaded" });

  while (Date.now() < deadline) {
    // Check if we've been redirected away from /login (implies logged in).
    const url = page.url();
    if (!url.includes("/login")) {
      console.log("Login detected.\n");
      // Small pause to let the editor fully initialise.
      await page.waitForTimeout(3000);
      return true;
    }
    await page.waitForTimeout(2000);
  }

  console.error("Timeout waiting for login. Make sure you signed in within 5 minutes.");
  return false;
}

/** Navigate to a frame in dev mode and wait for the canvas + inspect panel. */
async function openFrame(page, nodeId, label) {
  console.log(`  Opening: ${label} (${nodeId})`);
  await page.goto(devUrl(nodeId), { waitUntil: "domcontentloaded" });

  // Wait for the Figma editor shell to appear (canvas loads asynchronously).
  await page.waitForSelector('[class*="editor"]', { timeout: 30_000 }).catch(() => {});
  // Give the canvas and inspect panel time to render.
  await page.waitForTimeout(8000);
}

/**
 * Extract color swatch info from the inspect panel.
 *
 * Figma dev mode renders color fills in the inspect panel as styled elements.
 * We look for elements whose computed background-color is a non-transparent value,
 * then match them to position-based label arrays.
 */
async function extractColors(page, labelCount = 4) {
  return page.evaluate((expectedLabels) => {
    const colors = [];

    // Figma's inspect panel uses specific class patterns for color swatches.
    // We scan for elements that look like color chips (small, square, with background).
    const allElements = document.querySelectorAll("*");

    for (const el of allElements) {
      const style = getComputedStyle(el);
      const bg = style.backgroundColor;

      // Skip transparent / not-a-color
      if (!bg || bg === "rgba(0, 0, 0, 0)" || bg === "transparent") continue;

      // Parse into a consistent hex-like format
      // We want only small swatches — skip large area fills
      const rect = el.getBoundingClientRect();
      if (rect.width > 64 || rect.height > 64) continue;
      if (rect.width < 8 || rect.height < 8) continue;

      // Extract numerical RGB(A)
      const match = bg.match(
        /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/
      );
      if (!match) continue;

      const r = parseInt(match[1], 10);
      const g = parseInt(match[2], 10);
      const b = parseInt(match[3], 10);
      const a = match[4] !== undefined ? parseFloat(match[4]) : 1;

      // Convert to hex (skip near-transparent for swatch detection)
      if (a < 0.5) continue;

      const hex = "#" + [r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("");

      colors.push({
        hex,
        rgba: bg,
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        w: Math.round(rect.width),
        h: Math.round(rect.height),
      });
    }

    // Deduplicate by hex
    const seen = new Set();
    const unique = colors.filter((c) => {
      if (seen.has(c.hex)) return false;
      seen.add(c.hex);
      return true;
    });

    // Sort top-to-bottom, left-to-right within the right panel area
    unique.sort((a, b) => a.y - b.y || a.x - b.x);

    // Extract text labels near the swatches
    const labels = [];
    for (const el of allElements) {
      const text = el.textContent?.trim();
      if (!text) continue;
      const rect = el.getBoundingClientRect();
      // Look for label text in the right panel area
      if (rect.x < window.innerWidth * 0.65) continue; // Left of right panel
      if (rect.width > 200 || rect.height > 40) continue; // Not a label

      const m = text.match(
        /^(Vibrant (?:Primary|Secondary|Tertiary|Quaternary)(?: Label)?)$/
      );
      if (!m) continue;

      labels.push({ name: m[1], x: rect.x, y: rect.y });
    }

    // Match colors to labels by vertical proximity
    const matched = [];
    for (const lbl of labels) {
      // Find nearest color below this label
      let nearest = null;
      let minDist = 30;
      for (const c of unique) {
        // Color should be at similar x and below the label
        const dy = c.y - lbl.y;
        if (dy < 0 || dy > 40) continue;
        const dx = Math.abs(c.x - lbl.x);
        if (dx > 50) continue;
        const dist = dy * dy + dx * dx;
        if (dist < minDist) {
          minDist = dist;
          nearest = c;
        }
      }
      if (nearest) matched.push({ ...lbl, hex: nearest.hex, rgba: nearest.rgba });
    }

    return { swatches: unique, labels, matched };
  }, labelCount);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  console.log("╔══════════════════════════════════════════╗");
  console.log("║  Vibrant Color Extractor — Figma Dev    ║");
  console.log("╚══════════════════════════════════════════╝\n");

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // --- Step 1: Login ---
  const loggedIn = await waitForLogin(page);
  if (!loggedIn) {
    await browser.close();
    process.exit(1);
  }

  // --- Step 2: Extract per frame ---
  const result = { fills: { light: {}, dark: {} }, labels: { light: {}, dark: {} } };

  for (const [key, frame] of Object.entries(FRAMES)) {
    await openFrame(page, frame.nodeId, frame.label);

    // Determine how many swatch items to expect
    const isUltrathin = key.startsWith("ultrathin");
    const count = isUltrathin ? 3 : 4;

    const data = await extractColors(page, count);

    console.log(`  Found ${data.matched.length} matched labels for ${frame.label}:`);
    for (const m of data.matched) {
      console.log(`    ${m.name}: ${m.hex} (${m.rgba})`);

      // Classify: fills or labels
      if (m.name.includes("Label")) {
        const tier = m.name.replace(" Label", "").replace("Vibrant ", "").toLowerCase();
        result.labels[frame.mode][tier] = m.hex;
      } else if (!m.name.includes("Label")) {
        const tier = m.name.replace("Vibrant ", "").toLowerCase();
        result.fills[frame.mode][tier] = m.hex;
      }
    }

    // Fallback: if structured matching failed, try raw swatches
    if (data.matched.length === 0 && data.swatches.length >= (isUltrathin ? 3 : 4)) {
      console.log("  Structured match failed — using raw swatch positions.");
      const swatches = data.swatches.slice(0, count);
      const tierNames = ["primary", "secondary", "tertiary"];
      if (count === 4) tierNames.push("quaternary");

      for (let i = 0; i < Math.min(swatches.length, tierNames.length); i++) {
        const tier = tierNames[i];
        if (key.includes("label")) {
          result.labels[frame.mode][tier] = swatches[i].hex;
        } else {
          result.fills[frame.mode][tier] = swatches[i].hex;
        }
        console.log(`    [raw] ${tier}: ${swatches[i].hex}`);
      }
    }
  }

  // Regular frames carry labels too — extract them specifically
  // If labels were found, keep them; otherwise note missing
  if (Object.keys(result.labels.dark).length === 0) {
    console.log("\n⚠  No label colors extracted. You may need to focus the inspect panel.");
    console.log("   Re-run and click on a Vibrant Label element after the frame loads.\n");
  }

  // --- Step 3: Write output ---
  if (!existsSync(dirname(OUT))) mkdirSync(dirname(OUT), { recursive: true });

  writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(`\n✅ Wrote ${OUT}`);

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
