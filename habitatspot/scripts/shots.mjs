// Screenshot gate: renders /gallery in 3 modes x 2 themes x 2 viewports.
// Usage: node scripts/shots.mjs [baseUrl] [outDir]   (default outDir: habitatspot/reports/shots)   (default outDir: habitatspot/reports/shots)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? resolve(dirname(fileURLToPath(import.meta.url)), "..", "reports", "shots");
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
        // The review bar is sticky, so it floats over whichever card is on screen and
        // would be baked into every clip. Hide it for the close-up shots only.
        await page.addStyleTag({ content: "header.sticky{visibility:hidden !important}" });
        const cards = await page.$$("article[id]");
        for (const card of cards) {
          const id = await card.getAttribute("id");
          await card.scrollIntoViewIfNeeded();
          await page.waitForTimeout(250);
          // A card holding a map is blank until the tiles are drawn; wait for the
          // component to mark itself ready (or failed) before clipping.
          const maps = await card.$$("[data-hs-map]");
          if (maps.length > 0) {
            await page
              .waitForFunction(
                (cardId) =>
                  [...document.querySelectorAll(`#${CSS.escape(cardId)} [data-hs-map]`)].every(
                    (el) => el.getAttribute("data-hs-map") !== "loading",
                  ),
                id,
                { timeout: 15000 },
              )
              .catch(() => console.log(`  ${id}: map still loading after 15 s`));
            await page.waitForTimeout(600);
          }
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
