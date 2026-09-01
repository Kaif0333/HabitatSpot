// App icon + splash export: screenshots every [data-export] stage on /icon-export
// into public/. The sheet (src/app/icon-export/IconExportSheet.tsx) owns the list
// of files and sizes; this script only captures them.
//
// Usage: node scripts/export-icons.mjs [baseUrl]
//   e.g. node scripts/export-icons.mjs http://localhost:3000
// Needs a running `next dev` (or `next start`) at baseUrl. See docs/icon-export.md.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(root, "public");
const MAX_BYTES = 2 * 1024 * 1024;

// Big enough that the largest stage (2732 x 2048 landscape iPad) fits the viewport,
// so each capture is a plain viewport clip: no full-page stitching, no scaling.
const VIEWPORT = { width: 2800, height: 2800 };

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

await page.goto(`${base}/icon-export`, { waitUntil: "networkidle" });
// Keep the Next dev badge out of the clips.
await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
// Let the token colour transitions settle.
await page.waitForTimeout(800);

const stages = await page.$$("[data-export]");
if (!stages.length) {
  console.error("No [data-export] stages found on /icon-export. Is the dev server serving this tree?");
  await browser.close();
  process.exit(1);
}

let failed = 0;
for (const stage of stages) {
  const file = await stage.getAttribute("data-export");
  const w = Number(await stage.getAttribute("data-w"));
  const h = Number(await stage.getAttribute("data-h"));
  await stage.scrollIntoViewIfNeeded();
  await page.waitForTimeout(80);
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
  // keeps the page transparent so squircle icons get clear corners; splash stages
  // paint their own ground.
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
console.log(`${stages.length - failed}/${stages.length} exports written to ${publicDir}`);
process.exit(failed ? 1 : 0);
