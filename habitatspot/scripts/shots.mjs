// Screenshot gate: renders /gallery in 3 modes x 2 themes x 2 viewports.
// Usage: node scripts/shots.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "shots";
mkdirSync(out, { recursive: true });

const modes = ["stay", "buy", "jobs"];
const themes = ["light", "dark"];
const viewports = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

const browser = await chromium.launch();
for (const [vpName, vp] of Object.entries(viewports)) {
  for (const theme of themes) {
    for (const mode of modes) {
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, colorScheme: theme, reducedMotion: "no-preference" });
      await ctx.addInitScript(({ mode, theme }) => {
        localStorage.setItem("hs:mode", mode);
        localStorage.setItem("hs:theme", theme);
      }, { mode, theme });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
      await page.goto(`${base}/gallery`, { waitUntil: "networkidle" });
      // Scroll through the page so lazy images and in-view animations load, then return to top.
      await page.evaluate(async () => {
        const step = Math.max(400, Math.floor(window.innerHeight * 0.8));
        for (let y = 0; y < document.body.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(1500);
      const file = join(out, `gallery-${vpName}-${theme}-${mode}.png`);
      await page.screenshot({ path: file, fullPage: true });
      // Per-card shots (desktop, light+dark, stay mode only) for close review.
      if (vpName === "desktop" && mode === "stay") {
        const cardsDir = join(out, `cards-${theme}`);
        mkdirSync(cardsDir, { recursive: true });
        const cards = await page.$$("article[id]");
        for (const card of cards) {
          const id = await card.getAttribute("id");
          await card.scrollIntoViewIfNeeded();
          await page.waitForTimeout(250);
          // Clip from the page instead of element.screenshot: element captures can stall
          // the WebGL loop (Spot) in headless Chromium and return stale frames.
          const box = await card.boundingBox();
          if (!box) continue;
          const sy = await page.evaluate(() => window.scrollY);
          await page.screenshot({
            path: join(cardsDir, `${id}.png`),
            fullPage: true,
            clip: { x: box.x, y: box.y + sy, width: box.width, height: box.height },
          });
        }
        console.log(`  ${cards.length} card shots -> ${cardsDir}`);
      }
      console.log(`${file} ${errors.length ? "ERRORS: " + errors.join(" | ").slice(0, 400) : "ok"}`);
      await ctx.close();
    }
  }
}
await browser.close();
