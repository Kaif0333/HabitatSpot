// Icon, favicon, map-sprite, placeholder and splash export: every generated file
// in public/ that comes from the one master mark is written by this script from
// the stages on /icon-export. The sheet (src/app/icon-export/IconExportSheet.tsx)
// owns the list of files and sizes; this script only captures and encodes them.
//
// Three kinds of stage:
//   [data-export-text]  written straight out as a text file (public/logo.svg,
//                       public/favicon.svg) — no screenshot, no drift.
//   [data-export]       screenshotted pixel-for-pixel at data-w x data-h.
//   [data-webp]         the same, but the PNG goes to a scratch folder and only
//                       the WebP lands in public/ (needs Python + Pillow, the
//                       same pair scripts/video_prep.py and export-og.mjs use).
// Finally the 16 / 32 / 48 px favicon PNGs are packed into public/favicon.ico,
// so browsers that ask for /favicon.ico get the brand mark rather than a 404.
//
// Usage: node scripts/export-icons.mjs [baseUrl]
//   e.g. node scripts/export-icons.mjs http://localhost:3000
// Needs a running `next dev` (or `next start`) at baseUrl. See docs/icon-export.md.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(root, "public");
const scratch = join(tmpdir(), "hs-icon-export");
const MAX_BYTES = 2 * 1024 * 1024;
/** Email and OG fallbacks travel in a message, so the tiles keep a tight budget. */
const WEBP_BYTES = 300 * 1024;

// Big enough that the largest stage (2732 x 2048 landscape iPad) fits the viewport,
// so each capture is a plain viewport clip: no full-page stitching, no scaling.
const VIEWPORT = { width: 2800, height: 2800 };

/* Playwright writes PNG only, and its encoder cannot walk quality down to a byte
   budget, so Pillow does the WebP. Alpha is kept: the tiles have rounded corners. */
const ENCODE_PY = `
import os, sys
from PIL import Image

src, dst, budget = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = Image.open(src).convert("RGBA")
for q in (92, 86, 80, 74, 68, 62):
    im.save(dst, "WEBP", quality=q, method=6)
    if os.path.getsize(dst) <= budget:
        break
print(os.path.getsize(dst))
`;

let python = null;
function encodeWebp(src, dst, budget) {
  const candidates = python ? [python] : ["python", "python3", "py"];
  let last = null;
  for (const bin of candidates) {
    try {
      const out = execFileSync(bin, ["-c", ENCODE_PY, src, dst, String(budget)], { encoding: "utf8" });
      python = bin;
      return Number(out.trim());
    } catch (err) {
      last = err;
    }
  }
  throw new Error(`Could not run Python with Pillow (tried ${candidates.join(", ")}): ${last?.message ?? last}`);
}

function pngSize(buf) {
  // IHDR: width at byte 16, height at byte 20 (big-endian).
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

/**
 * Pack PNGs into an .ico. The container is a 6-byte header, one 16-byte entry
 * per image, then the PNG bytes verbatim — PNG-in-ICO, which every current
 * browser and Windows since Vista reads. A 0 in the size byte means 256.
 */
function packIco(files, out) {
  const images = files.map((f) => readFileSync(f));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // 1 = icon
  header.writeUInt16LE(images.length, 4);
  const dir = Buffer.alloc(16 * images.length);
  let offset = header.length + dir.length;
  images.forEach((buf, i) => {
    const { w, h } = pngSize(buf);
    const at = 16 * i;
    dir.writeUInt8(w >= 256 ? 0 : w, at);
    dir.writeUInt8(h >= 256 ? 0 : h, at + 1);
    dir.writeUInt8(0, at + 2); // palette entries
    dir.writeUInt8(0, at + 3); // reserved
    dir.writeUInt16LE(1, at + 4); // colour planes
    dir.writeUInt16LE(32, at + 6); // bits per pixel
    dir.writeUInt32LE(buf.length, at + 8);
    dir.writeUInt32LE(offset, at + 12);
    offset += buf.length;
  });
  writeFileSync(out, Buffer.concat([header, dir, ...images]));
  return statSync(out).size;
}

mkdirSync(scratch, { recursive: true });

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

let failed = 0;
let written = 0;

// ---- text stages: the vector files, straight from the master path ----
const texts = await page.$$eval("[data-export-text]", (nodes) =>
  nodes.map((n) => [n.getAttribute("data-export-text"), n.textContent ?? ""]),
);
for (const [file, source] of texts) {
  const out = join(publicDir, file);
  if (!source.trim()) {
    console.error(`  ${file}: stage is empty`);
    failed++;
    continue;
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, source, "utf8");
  written++;
  console.log(`ok   public/${file}  ${(Buffer.byteLength(source) / 1024).toFixed(1)} KB  (text)`);
}

// ---- pixel stages ----
const stages = await page.$$("[data-export]");
if (!stages.length) {
  console.error("No [data-export] stages found on /icon-export. Is the dev server serving this tree?");
  await browser.close();
  process.exit(1);
}

for (const stage of stages) {
  const file = await stage.getAttribute("data-export");
  const webp = await stage.getAttribute("data-webp");
  const w = Number(await stage.getAttribute("data-w"));
  const h = Number(await stage.getAttribute("data-h"));
  // Park the stage in the middle of the window. Scrolling it only "into view"
  // leaves a tall stage flush with the bottom edge, where a fraction of a pixel
  // of overhang costs the picture its last row.
  await stage.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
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
  // Every stage is shot into the scratch folder first. Nothing reaches public/
  // until it has passed the size check below, so a failed stage cannot leave a
  // wrong-sized picture behind. A WebP stage keeps its PNG out of public/ too:
  // only the encoded file ships.
  const shot = join(scratch, file.replace(/[\/]/g, "__"));
  mkdirSync(dirname(shot), { recursive: true });
  // Viewport-relative clip (the stage was scrolled into view above). omitBackground
  // keeps the page transparent so squircle icons get clear corners; splash stages
  // and the placeholder tiles paint their own ground.
  await page.screenshot({
    path: shot,
    clip: { x: box.x, y: box.y, width: w, height: h },
    omitBackground: true,
    animations: "disabled",
  });
  const size = pngSize(readFileSync(shot));
  if (size.w !== w || size.h !== h) {
    console.error(`  ${file}: wrote ${size.w}x${size.h}, expected ${w}x${h}`);
    failed++;
    continue;
  }

  const out = join(publicDir, webp ?? file);
  const budget = webp ? WEBP_BYTES : MAX_BYTES;
  mkdirSync(dirname(out), { recursive: true });
  if (webp) encodeWebp(shot, out, budget);
  else copyFileSync(shot, out);
  const bytes = statSync(out).size;
  const ok = bytes <= budget;
  if (ok) written++;
  else failed++;
  console.log(
    `${ok ? "ok  " : "FAIL"} public/${webp ?? file}  ${size.w}x${size.h}  ${(bytes / 1024).toFixed(0)} KB${
      ok ? "" : `  (> ${(budget / 1024).toFixed(0)} KB)`
    }`,
  );
}

// ---- favicon.ico, packed from the PNGs just written ----
const icoParts = [16, 32, 48].map((s) => join(publicDir, `icons/favicon-${s}.png`));
if (icoParts.every((f) => existsSync(f))) {
  const bytes = packIco(icoParts, join(publicDir, "favicon.ico"));
  written++;
  console.log(`ok   public/favicon.ico  16+32+48  ${(bytes / 1024).toFixed(1)} KB`);
} else {
  console.error("  favicon.ico: needs icons/favicon-16, -32 and -48.png");
  failed++;
}

await browser.close();
rmSync(scratch, { recursive: true, force: true });
if (errors.length) console.warn("page errors:", errors.join(" | ").slice(0, 600));
console.log(`${written} file${written === 1 ? "" : "s"} written to ${publicDir}${failed ? `, ${failed} failed` : ""}`);
process.exit(failed ? 1 : 0);
