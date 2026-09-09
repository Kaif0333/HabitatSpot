// The audit gate: the last gate before a stage is shown to the founder.
// Usage: node scripts/audit.mjs [baseUrl] [outDir]   (default outDir: habitatspot/reports/audit). Needs a running server.
//        node scripts/audit.mjs --self-test          proves each browser rule still bites, using its own fixtures. No server needed.
//
// What it checks, in plain English:
//   0. the two reading gates first - scripts/check-colours.mjs (no colour typed in by hand)
//      and scripts/check-style.mjs (no typed millisecond, no banned interface word, no left/right spacing)
//   1. how many bytes of script each page really costs
//   2. accessibility on the gallery and the front door, with axe
//   3. every video carries a poster still, and reduced motion is honoured
//   4. every public page: nothing on it is fetched from a company that is not us
//      (a font, a map tile or a script from a foreign domain fails the run)
//   5. every tappable thing is at least 44 x 44 pixels
//   6. never more than two videos able to play at the same time
//   7. every public page read with scripting switched off still shows its
//      headline, and its price where the page type promises one
import { chromium } from "playwright";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SELF_TEST = process.argv.includes("--self-test");
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const base = args[0] ?? "http://localhost:3000";
const out = args[1] ?? resolve(HERE, "..", "reports", "audit");
mkdirSync(out, { recursive: true });
const AXE = "https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js";

/** Anything pushed here fails the run at the end. */
const failures = [];

/* ---------------------------------------------------------------------------
   The pages this gate reads
   ------------------------------------------------------------------------ */

/**
 * One line per public page type, not per page: the point is to read one of
 * each shape, not all 69 addresses.
 *
 * `price` marks a page type that must show a price. While the page is still
 * the interim shell it holds the ticket that finishes it, and the run says so
 * out loud instead of failing; the ticket that writes the real page changes
 * the value to `true` and the assertion switches on.
 */
const PUBLIC_PAGES = [
  { path: "/", label: "chooser" },
  { path: "/stay", label: "mode home · stay" },
  { path: "/buy", label: "mode home · buy" },
  { path: "/jobs", label: "mode home · jobs" },
  { path: "/stay/search", label: "results", price: "HS-040" },
  { path: "/stay/listing/demo-room-1", label: "listing detail", price: "HS-043" },
  { path: "/jobs/job/demo-job-1", label: "job detail", price: "HS-046" },
  { path: "/jobs/company/demo-company", label: "company page" },
  { path: "/stay/categories/rooms", label: "category page" },
  { path: "/stay/near/demo-landmark", label: "landmark page" },
  { path: "/stay/in/demo-city", label: "area page", price: "HS-048" },
  { path: "/stay/guides", label: "guides" },
  { path: "/stay/spotlight", label: "spotlight" },
  { path: "/pricing", label: "pricing", price: "HS-026" },
  { path: "/how-it-works", label: "how it works" },
  { path: "/help", label: "help" },
  { path: "/about", label: "about" },
  { path: "/contact", label: "contact" },
  { path: "/region", label: "region" },
  { path: "/trust", label: "trust centre" },
  { path: "/legal/privacy", label: "a legal document" },
];

/** Product routes that also get the poster rule, as they ship. */
const PRODUCT_ROUTES = [];

/**
 * Pages that exist only for review and are cut from the live build.
 *
 * A fetch from an outside company here is printed as a warning rather than a
 * failure: the gallery is a workbench where every visual is shown at once, and
 * no visitor ever loads it. The warning is still printed every run, because the
 * fix — pointing the map at our own /api/tiles proxy — belongs to the visual,
 * not to this gate.
 */
const REVIEW_ROUTES = ["/gallery"];

/**
 * The domains that are ours.
 *
 * The promise on the privacy page (spec 4.5) is that fonts and map tiles come
 * from our own domain, so no outside company learns who is reading a listing.
 * Anything else the browser is asked to fetch for a font, a script or a map
 * tile fails this gate.
 */
function ourHosts() {
  const hosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
  for (const candidate of [base, process.env.NEXT_PUBLIC_SITE_URL]) {
    if (!candidate) continue;
    try {
      hosts.add(new URL(candidate).hostname);
    } catch {
      /* not a web address; ignore */
    }
  }
  return hosts;
}
const OUR_HOSTS = ourHosts();

/* ---------------------------------------------------------------------------
   The checks themselves, each written so the self-test can run it too
   ------------------------------------------------------------------------ */

/** Every <video> must carry a poster (shared-poster-and-manifest-rule). */
const countVideos = () => {
  const vs = [...document.querySelectorAll("video")];
  return {
    total: vs.length,
    playing: vs.filter((v) => !v.paused).length,
    // "Able to play": set to start on its own, whether or not it has begun yet.
    autoplaying: vs.filter((v) => v.autoplay || v.hasAttribute("autoplay")).length,
    noPoster: vs.filter((v) => !v.getAttribute("poster")).length,
  };
};

/**
 * Everything a finger has to hit, with the size it really offers.
 *
 * Two things stop this being a nuisance: a link sitting inside a sentence is
 * sized by the text around it and is exempt (WCAG 2.5.8), and our own trick of
 * growing the target with an invisible ::before / ::after box is measured, so a
 * 32px switch with a 44px hit area passes, which is exactly right.
 */
const smallTargets = () => {
  const MIN = 44;
  const SELECTOR = [
    "a[href]",
    "button",
    "input:not([type=hidden])",
    "select",
    "textarea",
    "summary",
    '[role="button"]',
    '[role="link"]',
    '[role="checkbox"]',
    '[role="switch"]',
    '[role="tab"]',
    '[role="menuitem"]',
    '[tabindex]:not([tabindex="-1"])',
  ].join(",");
  const pseudo = (el, which) => {
    const cs = getComputedStyle(el, which);
    if (!cs || cs.content === "none" || cs.position === "static") return { w: 0, h: 0 };
    return { w: parseFloat(cs.width) || 0, h: parseFloat(cs.height) || 0 };
  };
  const small = [];
  let checked = 0;
  for (const el of document.querySelectorAll(SELECTOR)) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || cs.pointerEvents === "none") continue;
    if (el.hasAttribute("disabled") || el.getAttribute("aria-hidden") === "true") continue;
    // A link inside a run of text is sized by the sentence; WCAG exempts it.
    const parent = el.parentElement;
    const inSentence =
      cs.display === "inline" &&
      parent !== null &&
      [...parent.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 0);
    if (inSentence) continue;
    checked += 1;
    const before = pseudo(el, "::before");
    const after = pseudo(el, "::after");
    let width = Math.max(rect.width, before.w, after.w);
    let height = Math.max(rect.height, before.h, after.h);
    // A form control inside a <label> is tapped through the label: pressing
    // anywhere on the label activates the control (that is what a label is
    // for), so the label's box is the real target and is what gets measured.
    // This is how a hidden radio under a full-size pill, or a small native
    // radio beside a paragraph of choice text, is judged.
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      const label = el.closest("label");
      if (label) {
        const lr = label.getBoundingClientRect();
        width = Math.max(width, lr.width);
        height = Math.max(height, lr.height);
      }
    }
    if (width >= MIN && height >= MIN) continue;
    small.push({
      tag: el.tagName.toLowerCase(),
      text: (el.textContent ?? "").trim().slice(0, 40) || el.getAttribute("aria-label") || "",
      cls: (typeof el.className === "string" ? el.className : "").slice(0, 60),
      w: Math.round(width),
      h: Math.round(height),
    });
  }
  return { checked, small };
};

/**
 * The headline and the price, as a browser with no scripting sees them.
 *
 * A price is a currency mark next to a number. "Free" is not counted: the
 * pricing page has to show what the paid things cost, not only what is free.
 */
const readableWithoutScripting = () => {
  const h1s = [...document.querySelectorAll("h1")].map((h) => (h.textContent ?? "").trim()).filter(Boolean);
  const text = document.body ? (document.body.innerText || document.body.textContent || "") : "";
  const price = /(?:₹|\$|€|£|₨|AED|USD|INR|EUR|GBP|SAR)\s?\d/.test(text);
  return { headline: h1s[0] ?? "", price };
};

/** Is this request one of the three kinds the promise covers? */
function watchedKind(request) {
  const type = request.resourceType();
  if (type === "font") return "a font";
  if (type === "script") return "a script";
  // A stylesheet from somewhere else is how a font from somewhere else arrives.
  if (type === "stylesheet") return "a stylesheet";
  const url = request.url();
  if (/(?:\/tiles?\/|\.pbf(?:\?|$)|\.mvt(?:\?|$)|\/\d+\/\d+\/\d+\.(?:png|jpg|webp|pbf)|style\.json|sprite(?:@2x)?\.(?:json|png))/i.test(url)) {
    return "a map tile";
  }
  return null;
}

/** Foreign fetches seen while a page loaded. */
function watchRequests(page) {
  const foreign = [];
  page.on("request", (request) => {
    const url = request.url();
    // The accessibility library is ours to inject, not the page asking for it.
    if (url === AXE) return;
    if (/^(?:data|blob|about):/.test(url)) return;
    const kind = watchedKind(request);
    if (!kind) return;
    let host;
    try {
      host = new URL(url).hostname;
    } catch {
      return;
    }
    if (OUR_HOSTS.has(host)) return;
    // The invisible bot check is the one outside company a visitor's browser
    // reaches on an ordinary journey (founder answer 10). Our own content
    // policy allows exactly this script and nothing else from that host.
    if (host === "challenges.cloudflare.com" && /script/.test(kind)) return;
    foreign.push(`${kind} from ${host} (${url.slice(0, 90)})`);
  });
  return foreign;
}

/**
 * Read something out of a page, surviving a navigation.
 *
 * A page that redirects itself the moment it loads (the region rule does this)
 * throws away whatever was running. One retry after the new page has settled is
 * enough, and it keeps the gate from falling over on a page that behaves
 * perfectly well.
 */
async function readFromPage(page, fn) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await page.evaluate(fn);
    } catch (e) {
      const navigated = /Execution context was destroyed|Target closed|navigation/i.test(e.message);
      if (!navigated || attempt === 1) throw e;
      await page.waitForLoadState("domcontentloaded").catch(() => {});
      await page.waitForTimeout(300);
    }
  }
}

/** The first line of an error, which is the useful one. */
function firstLine(e) {
  return String(e && e.message ? e.message : e).split("\n")[0].trim();
}

/** Walk the whole page so lazy pictures, videos and in-view motion start. */
const scrollThrough = async () => {
  const step = Math.max(400, Math.floor(innerHeight * 0.8));
  for (let y = 0; y < document.body.scrollHeight; y += step) {
    scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 90));
  }
  scrollTo(0, 0);
};

/* ---------------------------------------------------------------------------
   The self-test: fixtures that must fail, and one that must pass
   ------------------------------------------------------------------------ */

const FIXTURES = {
  "/no-headline": {
    expect: "headline",
    html: `<h2>This page has no heading of the first rank</h2><p>₹ 4,500 per month</p>`,
  },
  "/no-price": {
    expect: "price",
    html: `<h1>Premium and Spotlight</h1><p>Cheaper than you think.</p>`,
    price: true,
  },
  "/small-target": {
    expect: "tap target",
    html: `<h1>Small target</h1><p>₹ 100</p><button style="width:32px;height:32px">x</button>`,
  },
  "/three-videos": {
    expect: "videos",
    html: `<h1>Three videos</h1><p>₹ 100</p>
      <video autoplay muted loop poster="/p.webp"></video>
      <video autoplay muted loop poster="/p.webp"></video>
      <video autoplay muted loop poster="/p.webp"></video>`,
  },
  "/foreign": {
    expect: "foreign domain",
    html: `<h1>Foreign fetches</h1><p>₹ 100</p>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">
      <script src="https://cdn.example.com/tracker.js"></script>
      <img src="https://tiles.example.com/12/34/56.png" alt="">`,
  },
  "/clean": {
    expect: null,
    html: `<h1>A clean page</h1><p>Premium is ₹ 499 a month.</p>
      <a href="/somewhere" style="display:block;width:120px;height:48px">Read the guide</a>
      <p>A <a href="/inline">link inside a sentence</a> is exempt, and rightly so.</p>`,
  },
};

async function runSelfTest() {
  const server = createServer((req, res) => {
    const fixture = FIXTURES[(req.url ?? "/").split("?")[0]];
    res.writeHead(fixture ? 200 : 404, { "content-type": "text/html; charset=utf-8" });
    res.end(fixture ? `<!doctype html><meta charset="utf-8"><title>fixture</title>${fixture.html}` : "not found");
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const port = server.address().port;
  const root = `http://127.0.0.1:${port}`;
  OUR_HOSTS.add("127.0.0.1");

  const browser = await chromium.launch();
  let wrong = 0;
  for (const [path, fixture] of Object.entries(FIXTURES)) {
    const found = [];

    // The scripted pass: foreign fetches, tap targets, videos.
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const foreign = watchRequests(page);
    await page.goto(root + path, { waitUntil: "domcontentloaded" }).catch(() => {});
    await page.waitForTimeout(300);
    if (foreign.length > 0) found.push("foreign domain");
    if ((await page.evaluate(smallTargets)).small.length > 0) found.push("tap target");
    const v = await page.evaluate(countVideos);
    if (Math.max(v.playing, v.autoplaying) > 2) found.push("videos");
    await ctx.close();

    // The no-scripting pass: headline and price.
    const plain = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
    const plainPage = await plain.newPage();
    await plainPage.goto(root + path, { waitUntil: "domcontentloaded" }).catch(() => {});
    const read = await plainPage.evaluate(readableWithoutScripting);
    if (!read.headline) found.push("headline");
    if (fixture.price && !read.price) found.push("price");
    await plain.close();

    const wanted = fixture.expect;
    const ok = wanted === null ? found.length === 0 : found.includes(wanted);
    if (!ok) wrong += 1;
    console.log(`${ok ? "ok  " : "WRONG"} ${path.padEnd(15)} expected ${wanted ?? "nothing"}, caught ${found.length ? found.join(", ") : "nothing"}`);
  }
  await browser.close();
  server.close();
  console.log("");
  if (wrong > 0) {
    console.error(`audit --self-test: ${wrong} fixture${wrong === 1 ? "" : "s"} behaved wrongly.`);
    process.exit(1);
  }
  console.log(`audit --self-test: all ${Object.keys(FIXTURES).length} fixtures behaved as expected.`);
  process.exit(0);
}

if (SELF_TEST) await runSelfTest();

/* ---------------------------------------------------------------------------
   0. The two reading gates, run first: they need no server and cost a second
   ------------------------------------------------------------------------ */

for (const script of ["check-colours.mjs", "check-style.mjs"]) {
  const run = spawnSync(process.execPath, [join(HERE, script)], { encoding: "utf8" });
  const output = `${run.stdout ?? ""}${run.stderr ?? ""}`.trimEnd();
  console.log(`--- ${script} ---\n${output}\n`);
  if (run.status !== 0) failures.push(`${script} failed (see its own output above)`);
}

const browser = await chromium.launch();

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
//
// The accessibility library is fetched here, in Node, and handed to the page
// before it loads. It used to be pulled in by the page itself, which the site's
// own security policy now refuses — quite rightly: our pages may run our own
// scripts and nobody else's. This way the rule stays strict and the gate still
// runs.
let axeSource = null;
try {
  const response = await fetch(AXE);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  axeSource = await response.text();
} catch (e) {
  failures.push(`could not download the accessibility library from ${AXE} (${e.message}) — the accessibility pass did not run`);
}
for (const [path, mode, theme] of [["/", "stay", "light"], ["/gallery", "stay", "light"], ["/gallery", "jobs", "dark"]]) {
  const ctx = await ctxFor({ mode, theme });
  if (axeSource) await ctx.addInitScript({ content: axeSource });
  const page = await ctx.newPage();
  const landed = await page.goto(base + path, { waitUntil: "networkidle" });
  if (landed?.status() !== 200) {
    // The gallery is cut from the live build on purpose, so run this gate
    // against a preview build if you want these three passes to mean anything.
    console.log(`NOTE ${path} answered ${landed?.status()} — not in this build, so the accessibility and poster pass did not run for it`);
    await ctx.close();
    continue;
  }
  await page.evaluate(scrollThrough);
  const res = axeSource
    ? await page.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] } }); return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, targets: v.nodes.slice(0, 4).map((n) => n.target.join(" ")) })); })
    : [];
  console.log(`AXE ${path} ${mode}/${theme}: ${axeSource ? `${res.length} violation types` : "not run"}`);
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
  const landed = await page.goto(base + "/gallery", { waitUntil: "networkidle" });
  if (landed?.status() !== 200) {
    console.log(`NOTE /gallery answered ${landed?.status()} — not in this build, so the reduced-motion pass did not run`);
    await ctx.close();
    continue;
  }
  await page.evaluate(scrollThrough);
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

/* ---------------------------------------------------------------------------
   5, 6, 7. Every public page type: foreign fetches, tap targets, videos,
   and then the same page again with scripting switched off.
   ------------------------------------------------------------------------ */

console.log("\n--- public pages ---");
for (const entry of PUBLIC_PAGES) {
  // The scripted pass.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const foreign = watchRequests(page);
  // "load" first, then a bounded wait for the network to go quiet: a page
  // carrying the bot check keeps a connection open, so waiting for silence
  // alone would time out and count a working page as "not built yet".
  const resp = await page.goto(base + entry.path, { waitUntil: "load" }).catch(() => null);
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  const status = resp?.status() ?? 0;
  if (status !== 200) {
    // A page type whose ticket has not run yet is not a failure; a broken one is.
    console.log(`skip ${entry.path} (${entry.label}) [${status}] — not built yet`);
    if (status >= 500) failures.push(`${entry.path} (${entry.label}) answered ${status}`);
    await ctx.close();
    continue;
  }
  let targetsChecked = 0;
  let small = [];
  let vids = { total: 0, playing: 0, autoplaying: 0, noPoster: 0 };
  let read = { headline: "", price: false };
  try {
    await readFromPage(page, scrollThrough);
    await page.waitForTimeout(700);
    ({ checked: targetsChecked, small } = await readFromPage(page, smallTargets));
    vids = await readFromPage(page, countVideos);
  } catch (e) {
    failures.push(`${entry.path}: could not be read with scripting on (${firstLine(e)})`);
  }
  const playable = Math.max(vids.playing, vids.autoplaying);
  await ctx.close();

  // The no-scripting pass: the same address read by a browser with scripting off.
  const plain = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const plainPage = await plain.newPage();
  await plainPage.goto(base + entry.path, { waitUntil: "domcontentloaded" }).catch(() => null);
  try {
    read = await readFromPage(plainPage, readableWithoutScripting);
  } catch (e) {
    failures.push(`${entry.path}: could not be read with scripting off (${firstLine(e)})`);
  }
  await plain.close();

  const notes = [];
  if (foreign.length > 0) {
    failures.push(`${entry.path}: fetched ${foreign.length} thing${foreign.length === 1 ? "" : "s"} from outside our own domain — ${foreign.slice(0, 3).join("; ")}`);
    notes.push(`${foreign.length} foreign`);
  }
  if (small.length > 0) {
    failures.push(
      `${entry.path}: ${small.length} tap target${small.length === 1 ? "" : "s"} under 44px — ` +
        small.slice(0, 4).map((s) => `<${s.tag}> ${s.w}x${s.h} "${s.text}"`).join("; "),
    );
    notes.push(`${small.length} small targets`);
  }
  if (playable > 2) {
    failures.push(`${entry.path}: ${playable} videos can play at once; the budget is 2`);
    notes.push(`${playable} videos`);
  }
  if (!read.headline) {
    failures.push(`${entry.path}: no headline with scripting switched off`);
    notes.push("no headline");
  }
  if (entry.price === true && !read.price) {
    failures.push(`${entry.path}: no price with scripting switched off`);
    notes.push("no price");
  }
  const pricePending = typeof entry.price === "string" ? `, price check waits for ${entry.price}` : "";
  console.log(
    `${notes.length === 0 ? "ok  " : "FAIL"} ${entry.path} (${entry.label}) — headline "${read.headline.slice(0, 40)}", ` +
      `${vids.total} video${vids.total === 1 ? "" : "s"} (${playable} able to play), ${small.length} of ${targetsChecked} tap targets too small, ` +
      `${foreign.length} foreign fetch${foreign.length === 1 ? "" : "es"}${pricePending}` +
      `${notes.length ? ` — ${notes.join(", ")}` : ""}`,
  );
}

// The review-only pages: same watch, printed rather than enforced.
for (const path of REVIEW_ROUTES) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const foreign = watchRequests(page);
  const landed = await page.goto(base + path, { waitUntil: "networkidle" }).catch(() => null);
  await readFromPage(page, scrollThrough).catch(() => {});
  await page.waitForTimeout(700);
  await ctx.close();
  if (landed?.status() !== 200) console.log(`NOTE ${path} (review only) answered ${landed?.status()} — not in this build, so it was not read`);
  else if (foreign.length === 0) console.log(`ok   ${path} (review only) — nothing fetched from outside our own domain`);
  else {
    console.log(`WARN ${path} (review only) — ${foreign.length} fetch${foreign.length === 1 ? "" : "es"} from outside our own domain, which the live pages may never do:`);
    for (const line of [...new Set(foreign)].slice(0, 6)) console.log(`       ${line}`);
  }
}

await browser.close();
if (failures.length > 0) {
  console.log(`\naudit: ${failures.length} failure${failures.length === 1 ? "" : "s"}`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exitCode = 1;
} else {
  console.log("\naudit: everything passed.");
}
