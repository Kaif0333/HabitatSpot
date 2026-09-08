// Stage 4 audit gate: JS transfer budget (Performance API), axe accessibility (axe-core loaded from cdnjs),
// reduced-motion screenshots per mode. Usage: node scripts/audit.mjs [baseUrl] [outDir] (default outDir: habitatspot/reports/audit). Needs a running server.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? resolve(dirname(fileURLToPath(import.meta.url)), "..", "reports", "audit");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const AXE = "https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js";
// Product routes get the poster assertion too, as they ship. /gallery is covered in step 3.
const PRODUCT_ROUTES = [];
/** Anything pushed here fails the run at the end. */
const failures = [];
/** Every <video> must carry a poster (shared-poster-and-manifest-rule). */
const countVideos = () => {
  const vs = [...document.querySelectorAll("video")];
  return { total: vs.length, playing: vs.filter((v) => !v.paused).length, noPoster: vs.filter((v) => !v.getAttribute("poster")).length };
};
async function ctxFor({ mode, theme, reduce, vp }) {
  const ctx = await browser.newContext({ viewport: vp ?? { width: 1440, height: 900 }, colorScheme: theme, reducedMotion: reduce ? "reduce" : "no-preference" });
  await ctx.addInitScript(({ mode, theme }) => { localStorage.setItem("hs:mode", mode); localStorage.setItem("hs:theme", theme); }, { mode, theme });
  return ctx;
}
// 1) JS transfer budget on / and /gallery (transferSize from the Performance API; product pages must stay under 250 KB of JS)
for (const path of ["/", "/gallery"]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const resp = await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  const r = await page.evaluate(() => {
    const es = performance.getEntriesByType("resource");
    const sum = (f) => es.filter(f).reduce((a, e) => a + (e.transferSize || 0), 0);
    const dec = (f) => es.filter(f).reduce((a, e) => a + (e.decodedBodySize || 0), 0);
    const isJs = (e) => e.initiatorType === "script" || /\.m?js(\?|$)/.test(e.name);
    const big = es.filter(isJs).map((e) => [e.name.split("/").pop().slice(0, 40), Math.round((e.transferSize || 0) / 1024), Math.round((e.decodedBodySize || 0) / 1024)]).sort((a, b) => b[1] - a[1]).slice(0, 6);
    return { js: Math.round(sum(isJs) / 1024), jsDecoded: Math.round(dec(isJs) / 1024), css: Math.round(sum((e) => /\.css/.test(e.name)) / 1024), media: Math.round(sum((e) => /\.(mp4|webp|png|jpg|svg)/.test(e.name)) / 1024), fonts: Math.round(sum((e) => /\.woff2?/.test(e.name)) / 1024), n: es.length, big };
  });
  console.log(`${path} [${resp?.status()}] JS ${r.js} KB transferred (${r.jsDecoded} KB decoded), CSS ${r.css} KB, media ${r.media} KB, fonts ${r.fonts} KB, ${r.n} requests\n   top JS: ${r.big.map((b) => `${b[0]} ${b[1]}/${b[2]}KB`).join(" · ")}`);
  await ctx.close();
}
// 2) axe on /gallery in stay light and jobs dark, and on /
for (const [path, mode, theme] of [["/", "stay", "light"], ["/gallery", "stay", "light"], ["/gallery", "jobs", "dark"]]) {
  const ctx = await ctxFor({ mode, theme });
  const page = await ctx.newPage();
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.evaluate(async () => { const step = Math.max(400, Math.floor(innerHeight * 0.8)); for (let y = 0; y < document.body.scrollHeight; y += step) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); } scrollTo(0, 0); });
  await page.addScriptTag({ url: AXE });
  const res = await page.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] } }); return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, targets: v.nodes.slice(0, 4).map((n) => n.target.join(" ")) })); });
  console.log(`AXE ${path} ${mode}/${theme}: ${res.length} violation types`);
  for (const v of res) console.log(`  [${v.impact}] ${v.id} x${v.n}: ${v.help} -> ${v.targets.join(" | ").slice(0, 300)}`);
  // Poster rule, checked here because this pass runs with motion allowed, so the videos exist.
  const vids = await page.evaluate(countVideos);
  console.log(`POSTER ${path} ${mode}/${theme}: ${vids.total} video elements, ${vids.noPoster} without a poster`);
  if (vids.noPoster > 0) failures.push(`${path} ${mode}/${theme}: ${vids.noPoster} of ${vids.total} video elements have no poster`);
  await ctx.close();
}
// 3) reduced-motion screenshots per mode (desktop, light) + page errors
for (const mode of ["stay", "buy", "jobs"]) {
  const ctx = await ctxFor({ mode, theme: mode === "jobs" ? "dark" : "light", reduce: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(base + "/gallery", { waitUntil: "networkidle" });
  await page.evaluate(async () => { const step = Math.max(400, Math.floor(innerHeight * 0.8)); for (let y = 0; y < document.body.scrollHeight; y += step) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
  await page.waitForTimeout(1200);
  const v = await page.evaluate(countVideos);
  await page.screenshot({ path: join(out, `reduced-${mode}.png`), fullPage: true });
  console.log(`REDUCED ${mode}: videos playing=${v.playing} errors=${errors.length ? errors.join(" | ").slice(0, 300) : "none"}`);
  // Under reduced motion LoopVideo renders no <video> at all, so this should read 0 of 0.
  console.log(`POSTER /gallery ${mode} (reduced): ${v.total} video elements, ${v.noPoster} without a poster`);
  if (v.noPoster > 0) failures.push(`/gallery ${mode} (reduced): ${v.noPoster} of ${v.total} video elements have no poster`);
  await ctx.close();
}
// 4) The same poster rule on every product route, once they exist.
for (const path of PRODUCT_ROUTES) {
  for (const mode of ["stay", "buy", "jobs"]) {
    const ctx = await ctxFor({ mode, theme: "light" });
    const page = await ctx.newPage();
    await page.goto(base + path, { waitUntil: "networkidle" });
    const v = await page.evaluate(countVideos);
    console.log(`POSTER ${path} ${mode}: ${v.total} video elements, ${v.noPoster} without a poster`);
    if (v.noPoster > 0) failures.push(`${path} ${mode}: ${v.noPoster} of ${v.total} video elements have no poster`);
    await ctx.close();
  }
}
await browser.close();
if (failures.length > 0) {
  console.log(`\naudit: ${failures.length} failure${failures.length === 1 ? "" : "s"}`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exitCode = 1;
}
