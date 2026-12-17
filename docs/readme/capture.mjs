// From the library root, run pnpm build, then node docs/readme/capture.mjs.
import { writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  validateCatalog,
  queryCatalog,
} from "../../packages/@liquidify/mcp/dist/catalog.js";
import catalog from "../../packages/@liquidify/mcp/dist/catalog.json" with { type: "json" };
const folder = fileURLToPath(new URL(".", import.meta.url));
const buttonMetadata = queryCatalog(validateCatalog(catalog), "get_component", {
  slug: "button",
}).data;
const bundle = (name) =>
  build({
    entryPoints: [resolve(folder, name + ".jsx")],
    nodePaths: [
      resolve("packages"),
      resolve("packages/@liquidify/react/node_modules"),
    ],
    bundle: true,
    jsx: "automatic",
    outdir: folder,
    write: false,
    define: { "process.env.NODE_ENV": '"production"' },
  });
const browser = await chromium.launch();
try {
  const editor = await bundle("editor");
  const showcases = await bundle("showcases");
  for (const name of ["editor", "react", "glass", "motion", "tokens", "mcp"]) {
    const app = name === "editor" ? editor : showcases;
    for (const mobile of [false, true]) {
      for (const colorScheme of ["light", "dark"]) {
        const page = await browser.newPage({
          colorScheme,
          viewport: mobile
            ? { width: 400, height: name === "editor" ? 490 : 422 }
            : { width: 960, height: 400 },
          deviceScaleFactor: 2,
        });
        const errors = [];
        page.on("pageerror", (error) => errors.push(error));
        await page.setContent(
          '<style>body{margin:0}</style><div id="root"></div>',
        );
        await page.evaluate(
          ({ name, buttonMetadata }) => {
            document.body.id = name;
            window.buttonMetadata = buttonMetadata;
          },
          { name, buttonMetadata },
        );
        await page.addStyleTag({
          content: app.outputFiles.find((f) => f.path.endsWith(".css")).text,
        });
        await page.addScriptTag({
          content: app.outputFiles.find((f) => f.path.endsWith(".js")).text,
        });
        await page
          .locator(name === "editor" ? ".editor" : "main > :first-child")
          .waitFor({ timeout: 5000 });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(500);
        if (errors.length) throw errors[0];
        if (name === "motion" && (await page.locator("polyline").count()) !== 1)
          throw Error("Missing spring trace");
        // Use Chromium's WebP encoder to keep the transparent corners without a native dependency.
        const png = await page.screenshot({
          animations: "disabled",
          omitBackground: true,
        });
        const encoded = await page.evaluate(async (data) => {
          const image = new Image();
          image.src = "data:image/png;base64," + data;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          canvas.getContext("2d").drawImage(image, 0, 0);
          return canvas.toDataURL("image/webp", 0.95).split(",")[1];
        }, png.toString("base64"));
        await writeFile(
          resolve(
            folder,
            `${name}-${mobile ? "mobile-" : ""}${colorScheme}.webp`,
          ),
          Buffer.from(encoded, "base64"),
        );
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
