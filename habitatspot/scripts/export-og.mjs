// Social + email export: screenshots every [data-export] stage on /og-export into
// public/og and public/email. The sheet (src/app/og-export/page.tsx) owns the list
// of files, formats and budgets; this script only captures and re-encodes them.
//
// Usage: node scripts/export-og.mjs [baseUrl]
//   e.g. node scripts/export-og.mjs http://localhost:3000
// Needs a running `next dev` (or `next start`) at baseUrl, plus Python + Pillow
// (the same pair scripts/video_prep.py already uses) for the WebP/JPG/PNG encode.
//
// Budgets come from the Blueprint card: 300 KB per social image, 80 KB per email
// header. A file that will not fit fails the run, so nothing oversized ships.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(root, "public");
const scratch = join(tmpdir(), "hs-og-export");

const VARIANTS = ["root", "stay", "buy", "jobs"];
/** Root is brand-neutral but still composes on the Stay tokens. */
const MODE_FOR = { root: "stay", stay: "stay", buy: "buy", jobs: "jobs" };

// Big enough that both stages (630 px + 400 px plus the sheet's chrome) fit the
// viewport, so each capture is a plain viewport clip: no stitching, no scaling.
const VIEWPORT = { width: 1440, height: 2000 };

/* Pillow does the encoding: Playwright only writes PNG and JPEG, and neither of
   its encoders lets us walk the quality down to a byte budget. */
const ENCODE_PY = `
import sys
from PIL import Image

src, dst, fmt, budget = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
im = Image.open(src).convert("RGB")

def size():
    import os
    return os.path.getsize(dst)

if fmt == "png":
    im.save(dst, "PNG", optimize=True)
    if size() > budget:
        full = size()
        im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(
            dst, "PNG", optimize=True
        )
        if size() > full:
            im.save(dst, "PNG", optimize=True)
else:
    for q in (86, 80, 74, 68, 62, 56, 50):
        if fmt == "webp":
            im.save(dst, "WEBP", quality=q, method=6)
        else:
            im.save(dst, "JPEG", quality=q, optimize=True, progressive=True, subsampling=1)
        if size() <= budget:
            break

print(size())
`;

let python = null;
function encode(src, dst, fmt, budget) {
  const args = [src, dst, fmt, String(budget)];
  const candidates = python ? [python] : ["python", "python3", "py"];
  let last = null;
  for (const bin of candidates) {
    try {
      const out = execFileSync(bin, ["-c", ENCODE_PY, ...args], { encoding: "utf8" });
      python = bin;
      return Number(out.trim());
    } catch (err) {
      last = err;
    }
  }
  throw new Error(`Could not run Python with Pillow (tried ${candidates.join(", ")}): ${last?.message ?? last}`);
}

mkdirSync(scratch, { recursive: true });

const browser = await chromium.launch();
const errors = [];
let failed = 0;
let written = 0;

for (const variant of VARIANTS) {
  const ctx = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    colorScheme: "light",
    // The card's exports are light-theme and still.
    reducedMotion: "reduce",
  });
  // The mode tokens live on <html data-mode>; the layout's boot script reads these
  // before first paint, so the composer is already in the right colours.
  await ctx.addInitScript(
    ([mode]) => {
      localStorage.setItem("hs:mode", mode);
      localStorage.setItem("hs:theme", "light");
    },
    [MODE_FOR[variant]],
  );

  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${variant}: ${e}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`${variant}: ${m.text()}`);
  });

  await page.goto(`${base}/og-export?variant=${variant}`, { waitUntil: "networkidle" });
  // Keep the Next dev badge out of the clips.
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete));
  const broken = await page.evaluate(() =>
    Array.from(document.images)
      .filter((i) => !i.naturalWidth)
      .map((i) => i.currentSrc || i.src),
  );
  for (const src of broken) {
    console.error(`  ${variant}: image did not load — ${src}`);
    failed++;
  }
  // Let the mascot's first frame and the token transitions settle.
  await page.waitForTimeout(900);

  const stages = await page.$$("[data-export]");
  if (!stages.length) {
    console.error(`No [data-export] stages found on /og-export?variant=${variant}. Is the dev server serving this tree?`);
    failed++;
  }

  for (const stage of stages) {
    const file = await stage.getAttribute("data-export");
    const w = Number(await stage.getAttribute("data-w"));
    const h = Number(await stage.getAttribute("data-h"));
    const formats = (await stage.getAttribute("data-formats") ?? "png").split(",");
    const budget = Number(await stage.getAttribute("data-max-kb")) * 1024;

    await stage.scrollIntoViewIfNeeded();
    await page.waitForTimeout(120);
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

    const shot = join(scratch, `${file.replace(/[\\/]/g, "-")}.png`);
    await page.screenshot({
      path: shot,
      clip: { x: box.x, y: box.y, width: w, height: h },
      animations: "disabled",
    });

    for (const fmt of formats) {
      const out = join(publicDir, `${file}.${fmt}`);
      mkdirSync(dirname(out), { recursive: true });
      encode(shot, out, fmt === "jpg" ? "jpeg" : fmt, budget);
      const bytes = statSync(out).size;
      const ok = bytes <= budget;
      if (!ok) failed++;
      else written++;
      console.log(
        `${ok ? "ok  " : "FAIL"} public/${file}.${fmt}  ${w}x${h}  ${(bytes / 1024).toFixed(0)} KB${
          ok ? "" : `  (> ${(budget / 1024).toFixed(0)} KB)`
        }`,
      );
    }
  }

  await ctx.close();
}

await browser.close();
rmSync(scratch, { recursive: true, force: true });
if (errors.length) console.warn("page errors:", errors.join(" | ").slice(0, 600));
console.log(`${written} file${written === 1 ? "" : "s"} written to ${publicDir}${failed ? `, ${failed} failed` : ""}`);
process.exit(failed ? 1 : 0);
