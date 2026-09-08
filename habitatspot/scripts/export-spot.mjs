// Spot sprite export: screenshots every [data-export] stage on /spot-export into
// public/spot. The sheet (src/app/spot-export/SpotExportSheet.tsx) owns the list
// of files and sizes; this script only captures them.
//
// Usage: node scripts/export-spot.mjs [baseUrl]
//   e.g. node scripts/export-spot.mjs http://localhost:3000
// Needs a running `next dev` (or `next start`) at baseUrl, in a browser with
// WebGL: the sprites are screenshots of the live 3D scene, not a redraw.
//
// Writes public/spot/spot-{neutral,happy,curious,thinking,sleepy,oops}-1024.png
// on a transparent background. The OG / email composites and the no-WebGL
// fallback both read these files.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(root, "public");
const MAX_BYTES = 2 * 1024 * 1024;

// Big enough that a 1024 stage fits the viewport, so each capture is a plain
// viewport clip: no full-page stitching, no scaling.
const VIEWPORT = { width: 1400, height: 1400 };

function pngSize(file) {
  const buf = readFileSync(file);
  // IHDR: width at byte 16, height at byte 20 (big-endian).
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: VIEWPORT,
  deviceScaleFactor: 1,
  colorScheme: "light",
  // Spot reads this as "hold a still pose", which is what a sprite needs.
  reducedMotion: "reduce",
});
// Belt and braces: the sheet pins Stay + light itself; this stops any first-paint flash.
await ctx.addInitScript(() => {
  localStorage.setItem("hs:mode", "stay");
  localStorage.setItem("hs:theme", "light");
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});

await page.goto(`${base}/spot-export`, { waitUntil: "networkidle" });
// Keep the Next dev badge out of the clips.
await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
// Let the canvases mount and settle on their still pose.
await page.waitForTimeout(1500);

const stages = await page.$$("[data-export]");
if (!stages.length) {
  console.error("No [data-export] stages found on /spot-export. Is the dev server serving this tree?");
  await browser.close();
  process.exit(1);
}

const live = await page.$$('[data-spot-render="canvas"] canvas');
if (live.length < stages.length) {
  console.error(
    `Only ${live.length}/${stages.length} stages rendered the live 3D scene. WebGL is probably unavailable in this browser; the sprites would be wrong, so nothing was written.`,
  );
  await browser.close();
  process.exit(1);
}

let failed = 0;
for (const stage of stages) {
  const file = await stage.getAttribute("data-export");
  const w = Number(await stage.getAttribute("data-w"));
  const h = Number(await stage.getAttribute("data-h"));
  await stage.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  const box = await stage.boundingBox();
  if (!box) {
    console.error(`  skip ${file}: no bounding box`);
    failed++;
    continue;
  }
  if (Math.round(box.width) !== w || Math.round(box.height) !== h) {
    console.error(`  ${file}: stage is ${box.width}x${box.height}, expected ${w}x${h}`);
    failed++;
    continue;
  }
  const out = join(publicDir, file);
  mkdirSync(dirname(out), { recursive: true });
  // Viewport-relative clip (the stage was scrolled into view above). omitBackground
  // keeps the page transparent, so the sprite drops onto any composite.
  await page.screenshot({
    path: out,
    clip: { x: box.x, y: box.y, width: w, height: h },
    omitBackground: true,
    animations: "disabled",
  });
  const size = pngSize(out);
  const bytes = statSync(out).size;
  const ok = size.w === w && size.h === h && bytes <= MAX_BYTES;
  if (!ok) failed++;
  console.log(
    `${ok ? "ok  " : "FAIL"} public/${file}  ${size.w}x${size.h}  ${(bytes / 1024).toFixed(0)} KB${bytes > MAX_BYTES ? "  (> 2 MB)" : ""}`,
  );
}

await browser.close();
if (errors.length) console.warn("page errors:", errors.join(" | ").slice(0, 600));
console.log(`${stages.length - failed}/${stages.length} sprites written to ${publicDir}`);
console.log("Then flip SPRITES_READY to true in src/components/visuals/spot/SpotMascot.tsx.");
process.exit(failed ? 1 : 0);
