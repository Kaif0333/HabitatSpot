// Style gate: three rules about the words and the units we write into the site.
// Usage: node scripts/check-style.mjs [--why] [--self-test]
//   --why        also prints the allow-list, with the reason for every line
//   --self-test  proves each rule still bites, using fixtures written in this file
//
// Plain English, because a founder may well read this file:
//
//   1. NO TYPED MILLISECOND. Every speed on the site is written down once, in
//      src/app/globals.css (--hs-dur-fast and friends). A "300ms" typed into a
//      page is invisible to that one file, so the site can never be slowed down
//      or calmed down in one place again.
//   2. NO BANNED INTERFACE WORD. The anti-slop checklist in the design brief
//      bans urgency theatre ("hurry", "only 2 left"), fake anchoring ("most
//      popular"), praise we cannot prove ("award-winning") and placeholder copy
//      ("lorem ipsum"). It also bans the marketing filler that makes a page read
//      like every other page on the internet ("seamless", "supercharge").
//   3. NO LEFT OR RIGHT WHERE START OR END EXISTS. `pl-4` means "padding on the
//      left"; `ps-4` means "padding at the start of the line". They look the
//      same in English and they are opposites in Arabic or Urdu. Writing start
//      and end everywhere is what lets a right-to-left language be switched on
//      later without rebuilding every page.
//
// Reads only; nothing is written and no server is needed. Exits 1 on a hit, so
// it sits in the gate line beside tsc, eslint and check-colours.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = join(APP_DIR, "src");

/** The one file where a speed may be written as a number. */
const TOKEN_FILE = "src/app/globals.css";

/** File types worth reading. Everything else under src/ is skipped. */
const EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css", ".md", ".mdx"];

/* ---------------------------------------------------------------------------
   Rule 1 — a typed millisecond
   ------------------------------------------------------------------------ */

/**
 * What counts as a typed time value.
 *
 * Deliberately NOT included: a number of seconds handed to the animation
 * library (`{ duration: 0.25 }`). Those numbers already come from the tokens —
 * src/lib/motion.ts reads globals.css at runtime and converts — so banning the
 * shape would only push people into writing the same number somewhere worse.
 * What is banned is a time value the stylesheet cannot reach.
 */
const TIME_PATTERNS = [
  {
    // "300ms", "0ms", "16.7ms" — anywhere at all.
    re: /(?<![\w.-])\d+(?:\.\d+)?ms(?![\w-])/g,
    fix: 'use a token: the class hs-dur-fast / -base / -slow / -mode, or var(--hs-dur-base) in a style',
  },
  {
    // "transition: opacity 0.3s", "animation: sweep 1.6s linear infinite".
    // The ${…} branch keeps the match alive through a template placeholder,
    // which is how the drawn visuals write their own tiny stylesheets.
    re: /(?:transition|animation)(?:-duration|-delay)?\s*:\s*(?:[^;{}]|\$\{[^}]*\})*?(?<![\w.-])\d+(?:\.\d+)?s(?![\w-])/g,
    fix: "use a token: var(--hs-dur-slow) in the declaration, or the hs-dur-* class",
  },
  {
    // Tailwind's own speeds: duration-200, delay-75, duration-[420ms].
    // duration-[var(--hs-dur-slow)] is fine — that IS the token.
    re: /(?<![\w-])(?:duration|delay)-(?:\[(?![^\]]*var\(--hs-)[^\]\s]+\]|\d+)(?![\w-])/g,
    fix: "use the hs-dur-* class, or duration-[var(--hs-dur-…)], instead of Tailwind's own scale",
  },
  {
    // A timer with a number typed into it. Zero is allowed: that is "next tick",
    // not a duration.
    re: /(?<![\w$])set(?:Timeout|Interval)\s*\([^;]{0,200}?,\s*(?!0\s*[),])\d+(?:\.\d+)?\s*[),]/g,
    fix: "take the delay from motionTokens() in src/lib/motion.ts, or name the constant and say why it is not a motion speed",
  },
];

/* ---------------------------------------------------------------------------
   Rule 2 — a banned interface word
   ------------------------------------------------------------------------ */

/**
 * Straight from the anti-slop checklist in the design brief (02, section 6).
 * Each row of that checklist that can be caught by reading words is here, with
 * the checklist row it comes from and what to write instead.
 */
const BANNED_WORDS = [
  // "A pricing page with a 'most popular' ribbon … no urgency theatre, no fake anchoring"
  { word: "most popular", why: "fake anchoring", instead: "name what the plan actually includes" },
  { word: "best value", why: "fake anchoring", instead: "show the price and let it speak" },
  { word: "limited time", why: "urgency theatre", instead: "give the real date, or nothing" },
  { word: "limited offer", why: "urgency theatre", instead: "give the real date, or nothing" },
  { word: "today only", why: "urgency theatre", instead: "give the real date, or nothing" },
  { word: "while stocks last", why: "urgency theatre", instead: "say how many are left, honestly" },
  { word: "hurry", why: "urgency theatre", instead: "state the fact plainly" },
  { word: "act now", why: "urgency theatre", instead: "name the action: 'Send a message'" },
  { word: "don't miss out", why: "urgency theatre", instead: "state the fact plainly" },
  { word: "last chance", why: "urgency theatre", instead: "give the real closing date" },
  { word: "ends soon", why: "urgency theatre", instead: "give the real closing date" },
  // "A 'trust' section built from stock badges and invented review scores … No score we cannot prove"
  { word: "trusted by thousands", why: "a number we cannot prove", instead: "show the real count, or say nothing" },
  { word: "trusted by millions", why: "a number we cannot prove", instead: "show the real count, or say nothing" },
  { word: "award-winning", why: "praise we cannot prove", instead: "name the award, or drop it" },
  { word: "world-class", why: "praise we cannot prove", instead: "say what it does" },
  { word: "industry-leading", why: "praise we cannot prove", instead: "say what it does" },
  { word: "best-in-class", why: "praise we cannot prove", instead: "say what it does" },
  { word: "rated #1", why: "praise we cannot prove", instead: "show the real rating, or nothing" },
  { word: "loved by", why: "praise we cannot prove", instead: "show the real count" },
  // "Placeholder text, 'your title here', invented testimonials or numbers"
  { word: "lorem ipsum", why: "placeholder copy", instead: "write the real sentence" },
  { word: "your title here", why: "placeholder copy", instead: "write the real sentence" },
  { word: "your text here", why: "placeholder copy", instead: "write the real sentence" },
  { word: "placeholder text", why: "placeholder copy", instead: "write the real sentence" },
  { word: "coming soon", why: "vague placeholder", instead: "say what is missing and when: 'Photos arrive at the 50 % checkpoint'" },
  { word: "click here", why: "a link must say where it goes", instead: "put the destination in the link text" },
  // "would a designer at Apple or Airbnb ship this?" — the filler that gives the game away
  { word: "seamless", why: "marketing filler", instead: "say what happens" },
  { word: "seamlessly", why: "marketing filler", instead: "say what happens" },
  { word: "effortless", why: "marketing filler", instead: "say how many steps it takes" },
  { word: "supercharge", why: "marketing filler", instead: "say what it does" },
  { word: "unleash", why: "marketing filler", instead: "say what it does" },
  { word: "revolutionary", why: "marketing filler", instead: "say what is new" },
  { word: "game changer", why: "marketing filler", instead: "say what changed" },
  { word: "game-changer", why: "marketing filler", instead: "say what changed" },
  { word: "cutting-edge", why: "marketing filler", instead: "say what it does" },
  { word: "state-of-the-art", why: "marketing filler", instead: "say what it does" },
  { word: "next-generation", why: "marketing filler", instead: "say what it does" },
  { word: "one-stop shop", why: "marketing filler", instead: "list what is here" },
  { word: "delve", why: "marketing filler", instead: "use 'look at' or 'read'" },
  { word: "leverage", why: "marketing filler", instead: "use 'use'" },
  { word: "utilise", why: "marketing filler", instead: "use 'use'" },
  { word: "utilize", why: "marketing filler", instead: "use 'use'" },
  { word: "empower", why: "marketing filler", instead: "say what the person can do" },
  { word: "streamline", why: "marketing filler", instead: "say what got shorter" },
  { word: "elevate", why: "marketing filler", instead: "say what improves" },
  { word: "embark", why: "marketing filler", instead: "use 'start'" },
  { word: "in today's world", why: "marketing filler", instead: "start with the point" },
  { word: "at the end of the day", why: "marketing filler", instead: "start with the point" },
];

/* ---------------------------------------------------------------------------
   Rule 3 — a left or right where a start or end exists
   ------------------------------------------------------------------------ */

const DIRECTION_PATTERNS = [
  { re: /(?<![\w-])-?ml-(?=[\w[])/g, fix: "ms-" },
  { re: /(?<![\w-])-?mr-(?=[\w[])/g, fix: "me-" },
  { re: /(?<![\w-])-?pl-(?=[\w[])/g, fix: "ps-" },
  { re: /(?<![\w-])-?pr-(?=[\w[])/g, fix: "pe-" },
  { re: /(?<![\w-])border-l(?:-(?=[\w[])|(?![\w-]))/g, fix: "border-s" },
  { re: /(?<![\w-])border-r(?:-(?=[\w[])|(?![\w-]))/g, fix: "border-e" },
  { re: /(?<![\w-])rounded-(?:l|tl|bl)(?:-(?=[\w[])|(?![\w-]))/g, fix: "rounded-s / -ss / -es" },
  { re: /(?<![\w-])rounded-(?:r|tr|br)(?:-(?=[\w[])|(?![\w-]))/g, fix: "rounded-e / -se / -ee" },
  { re: /(?<![\w-])text-(?:left|right)(?![\w-])/g, fix: "text-start / text-end" },
  { re: /(?<![\w-])float-(?:left|right)(?![\w-])/g, fix: "float-start / float-end" },
  // Deliberately NOT here: the positioning offsets (`left-1/2`, `right-3`,
  // `left:`, `right:`). Those are not spacing — they place a thing on a
  // drawing or centre it, usually paired with a -translate-x that has no
  // logical twin, so swapping them for start/end would break the very layout
  // it is meant to protect. This rule is about the space around content.
  // Plain CSS and style objects follow.
  { re: /(?<![\w-])(?:margin|padding|border)-(?:left|right)\s*:/g, fix: "the -inline-start / -inline-end property" },
  { re: /(?<![\w-])(?:margin|padding|border)(?:Left|Right)\s*:/g, fix: "marginInlineStart / marginInlineEnd, and so on" },
  { re: /(?<![\w-])text-align\s*:\s*(?:left|right)/g, fix: "text-align: start / end" },
  { re: /(?<![\w-])textAlign\s*:\s*["'`](?:left|right)["'`]/g, fix: 'textAlign: "start" / "end"' },
];

/* ---------------------------------------------------------------------------
   The allow-list
   ------------------------------------------------------------------------ */

/**
 * Written out file by file, and rule by rule, on purpose: a folder-wide pass
 * would let a new file slip in unnoticed, and this list is meant to shrink.
 *
 * An entry marked "temporary" has a ticket that removes it; when that ticket
 * lands, the line is deleted from here. Run with --why to read the list, and
 * the script warns about any line that no longer has anything behind it, so
 * stale lines do not pile up.
 */
const ALLOWED = [
  // --- rule 1: a typed millisecond ----------------------------------------
  {
    file: "src/components/visuals/brand/LiquidGlassToggle.tsx",
    rule: "time",
    why: 'temporary: the still version writes "0ms" inline. Use the reduced-motion token instead, then delete this line',
  },
  {
    file: "src/components/visuals/brand/SkeletonCard.tsx",
    rule: "time",
    why: "temporary: the shimmer sweep types its own 1.6s. Needs a --hs-dur-shimmer token in globals.css",
  },
  {
    file: "src/components/visuals/maps/NeighbourhoodMap.tsx",
    rule: "time",
    why: "a network give-up time, not a motion speed: how long we wait for map tiles before showing the plain fallback",
  },
  {
    file: "src/components/visuals/maps/PlotOutliner.tsx",
    rule: "time",
    why: "temporary: an inline 300ms fade on the drawn outline. Move it to a token, then delete this line",
  },
  {
    file: "src/components/visuals/spot/SpotFlat.tsx",
    rule: "time",
    why: "artwork: the mascot's blink loop is part of the drawing and never changes with the interface speeds",
  },
  {
    file: "src/components/visuals/spot/SpotMascot.tsx",
    rule: "time",
    why: "artwork: the mascot's breathing loop, same reason",
  },
  {
    file: "src/components/visuals/svg/LogoMark.tsx",
    rule: "time",
    why: "the logo carries its own tiny stylesheet so it still animates when printed on its own, away from our stylesheet",
  },
  {
    file: "src/components/visuals/svg/MapPins.tsx",
    rule: "time",
    why: "artwork: the pin's pulse ring is part of the drawing, and the pin is also exported as a picture",
  },
  {
    file: "src/components/visuals/svg/NoPhotoCard.tsx",
    rule: "time",
    why: "temporary: an inline 200ms fade. Move it to a token, then delete this line",
  },
  {
    file: "src/components/visuals/three/RootTriptych.tsx",
    rule: "time",
    why: "temporary: a timer that clears the chosen door after the 3D flight. HS-019 replaces this page",
  },
  {
    file: "src/components/visuals/jobs/GlassStreaksBackdrop.tsx",
    rule: "time",
    why: "temporary: a Tailwind duration-200 on the arrow. Swap for hs-dur-fast, then delete this line",
  },

  // --- rule 3: left and right ---------------------------------------------
  {
    file: "src/components/visuals/brand/MaskedContactChip.tsx",
    rule: "direction",
    why: "temporary: the chip's own padding is written pl-/pr-. Swap for ps-/pe-, then delete this line",
  },
  {
    file: "src/components/visuals/brand/OgComposer.tsx",
    rule: "direction",
    why: "the share image is a fixed picture drawn at one size, not a page that reflows",
  },
  {
    file: "src/components/visuals/brand/PosterManifestDemo.tsx",
    rule: "direction",
    why: "the gallery workbench, which the founder reads in English only",
  },
  {
    file: "src/components/visuals/jobs/ApplyPhone.tsx",
    rule: "direction",
    why: "artwork: a drawn phone mock-up whose insides are a picture, not a layout that mirrors",
  },
  {
    file: "src/components/visuals/jobs/GlassStreaksBackdrop.tsx",
    rule: "direction",
    why: "temporary: md:text-left on real copy. Swap for md:text-start, then delete this line",
  },
  {
    file: "src/components/visuals/jobs/StopwatchFill.tsx",
    rule: "direction",
    why: "artwork: the unit label sits inside the drawn stopwatch face",
  },
  {
    file: "src/components/visuals/spot/scenes/SpotScene.tsx",
    rule: "direction",
    why: "temporary: sm:text-left on real copy. Swap for sm:text-start, then delete this line",
  },
  {
    file: "src/components/visuals/svg/Badges.tsx",
    rule: "direction",
    why: "temporary: the badge's own padding is written pr-/pl-. Swap for pe-/ps-, then delete this line",
  },
  {
    file: "src/gallery/GalleryClient.tsx",
    rule: "direction",
    why: "the gallery workbench, which the founder reads in English only",
  },
  {
    file: "src/components/visuals/brand/PricingHeroCard.tsx",
    rule: "direction",
    why: "centring a drawn object by half its own width (marginLeft: -size / 2) — geometry that pairs with an absolute position, not spacing around content",
  },
  {
    file: "src/components/visuals/buy/ComparePlotSlabs.tsx",
    rule: "direction",
    why: "the same half-width centring idiom inside the drawn land slabs",
  },
  {
    file: "src/components/visuals/stay/SunCalendarMorph.tsx",
    rule: "direction",
    why: "the same half-width centring idiom inside the sun-to-calendar drawing",
  },
];

/* ---------------------------------------------------------------------------
   Reading the files
   ------------------------------------------------------------------------ */

/** Every readable file under `dir`. */
function collect(dir) {
  let found = [];
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      found = found.concat(collect(full));
      continue;
    }
    if (!EXTENSIONS.some((ext) => entry.name.endsWith(ext))) continue;
    found.push(full);
  }
  return found;
}

/** Path as it is written in the allow-list above. */
function asRepoPath(fullPath) {
  return relative(APP_DIR, fullPath).split(sep).join("/");
}

/**
 * Blank out comments, keeping the line and column of everything else.
 *
 * Why: comments are where we explain the rules to each other, and a comment
 * saying "no 'most popular' ribbon on this page" must not fail the very gate
 * it is describing. Blanking rather than deleting keeps every line number
 * honest in the report.
 */
function stripComments(text) {
  let out = "";
  let mode = "code";
  for (let i = 0; i < text.length; i += 1) {
    const two = text.slice(i, i + 2);
    if (mode === "code" && two === "/*") {
      mode = "block";
      out += "  ";
      i += 1;
      continue;
    }
    if (mode === "block" && two === "*/") {
      mode = "code";
      out += "  ";
      i += 1;
      continue;
    }
    // A line comment, but not the "//" inside https://…
    if (mode === "code" && two === "//" && text[i - 1] !== ":") {
      mode = "line";
    }
    const ch = text[i];
    if (ch === "\n") {
      if (mode === "line") mode = "code";
      out += ch;
      continue;
    }
    out += mode === "code" ? ch : " ";
  }
  return out;
}

/** Every hit for one rule in one file, with its line and column. */
function findHits(text, run) {
  const hits = [];
  const lines = stripComments(text).split(/\r?\n/);
  lines.forEach((line, index) => {
    for (const hit of run(line)) {
      hits.push({ line: index + 1, column: hit.column, text: hit.text, fix: hit.fix, source: line.trim() });
    }
  });
  return hits;
}

function patternRunner(patterns) {
  return (line) => {
    const found = [];
    for (const { re, fix } of patterns) {
      re.lastIndex = 0;
      let match;
      while ((match = re.exec(line)) !== null) {
        found.push({ column: match.index + 1, text: match[0].slice(0, 60), fix });
      }
    }
    return found;
  };
}

const WORD_RUNNER = (line) => {
  const found = [];
  const lower = line.toLowerCase();
  for (const entry of BANNED_WORDS) {
    let from = 0;
    for (;;) {
      const at = lower.indexOf(entry.word, from);
      if (at === -1) break;
      from = at + entry.word.length;
      const before = lower[at - 1] ?? " ";
      const after = lower[from] ?? " ";
      const isWordChar = (c) => /[a-z0-9]/.test(c);
      // A whole word or phrase only: "elevate" yes, "elevated" no.
      if (isWordChar(before) || isWordChar(after)) continue;
      found.push({ column: at + 1, text: line.slice(at, from), fix: `${entry.why} — ${entry.instead}` });
    }
  }
  return found;
};

const RULES = [
  { id: "time", title: "a typed time value outside globals.css", run: patternRunner(TIME_PATTERNS) },
  { id: "word", title: "a banned interface word", run: WORD_RUNNER },
  { id: "direction", title: "a left/right spacing property where a start/end one exists", run: patternRunner(DIRECTION_PATTERNS) },
];

/* ---------------------------------------------------------------------------
   The self-test: proof that each rule still bites
   ------------------------------------------------------------------------ */

const FIXTURES = [
  { rule: "time", source: 'const s = { transitionDuration: "300ms" };' },
  { rule: "time", source: ".x { animation: sweep 1.6s linear infinite; }" },
  { rule: "time", source: '<div className="transition duration-200" />' },
  { rule: "time", source: "setTimeout(() => close(), 900);" },
  { rule: "word", source: "<p>Most popular plan — hurry, limited time!</p>" },
  { rule: "word", source: "<p>A seamless, award-winning experience.</p>" },
  { rule: "direction", source: '<div className="ml-auto pr-3 text-right" />' },
  { rule: "direction", source: ".y { padding-left: 8px; text-align: right; }" },
];

/** Lines that must NOT trip any rule, so the gate stays usable. */
const CLEAN_FIXTURES = [
  '<div className="ps-4 pe-3 text-start ms-auto" />',
  'const t = { duration: tokens.base, ease: tokens.easeOut };',
  '<div className="hs-dur-fast transition-transform" />',
  "setTimeout(() => setStatus(\"failed\"), 0);",
  "<p>Unlock this contact to see the number.</p>",
  "<p>Elevated ground floor, no lift.</p>",
];

function selfTest() {
  let bad = 0;
  for (const fixture of FIXTURES) {
    const rule = RULES.find((r) => r.id === fixture.rule);
    const hits = findHits(fixture.source, rule.run);
    const verdict = hits.length > 0 ? "caught" : "MISSED";
    if (hits.length === 0) bad += 1;
    console.log(`${verdict.padEnd(7)} [${fixture.rule}] ${fixture.source}`);
    for (const hit of hits) console.log(`        ${hit.text}  ->  ${hit.fix}`);
  }
  for (const source of CLEAN_FIXTURES) {
    const hits = RULES.flatMap((rule) => findHits(source, rule.run));
    const verdict = hits.length === 0 ? "clean " : "FALSE ALARM";
    if (hits.length > 0) bad += 1;
    console.log(`${verdict.padEnd(7)} [ok]   ${source}`);
    for (const hit of hits) console.log(`        ${hit.text}  ->  ${hit.fix}`);
  }
  console.log("");
  if (bad > 0) {
    console.error(`check-style --self-test: ${bad} fixture${bad === 1 ? "" : "s"} behaved wrongly.`);
    process.exit(1);
  }
  console.log(`check-style --self-test: all ${FIXTURES.length + CLEAN_FIXTURES.length} fixtures behaved as expected.`);
  process.exit(0);
}

/* ---------------------------------------------------------------------------
   The run
   ------------------------------------------------------------------------ */

function main() {
  if (process.argv.includes("--self-test")) selfTest();

  try {
    statSync(SRC_DIR);
  } catch {
    console.error(`No src folder at ${SRC_DIR}. Run this from the app, or pass the right path.`);
    process.exit(1);
  }

  if (process.argv.includes("--why")) {
    console.log(`Allow-list (${ALLOWED.length} lines):`);
    for (const entry of ALLOWED) console.log(`  [${entry.rule}] ${entry.file}\n      ${entry.why}`);
    console.log("");
  }

  const allowed = new Set(ALLOWED.map((entry) => `${entry.rule}:${entry.file}`));
  const stillNeeded = new Set();
  const files = collect(SRC_DIR);
  const failures = [];

  for (const full of files) {
    const repoPath = asRepoPath(full);
    const text = readFileSync(full, "utf8");
    for (const rule of RULES) {
      // globals.css is where the speeds live, so rule 1 does not apply to it.
      if (rule.id === "time" && repoPath === TOKEN_FILE) continue;
      const hits = findHits(text, rule.run);
      if (hits.length === 0) continue;
      const key = `${rule.id}:${repoPath}`;
      if (allowed.has(key)) {
        stillNeeded.add(key);
        continue;
      }
      failures.push({ repoPath, rule, hits });
    }
  }

  // An allow-list line with nothing behind it any more is dead weight.
  const stale = ALLOWED.filter((entry) => !stillNeeded.has(`${entry.rule}:${entry.file}`));
  if (stale.length > 0) {
    console.warn("Allow-list lines that are no longer needed — please delete them:");
    for (const entry of stale) console.warn(`  [${entry.rule}] ${entry.file}`);
    console.warn("");
  }

  if (failures.length === 0) {
    console.log(
      `Style gate passed. ${files.length} files read, ${ALLOWED.length} allow-list lines, ` +
        `no typed time value, no banned word and no left/right spacing outside them.`,
    );
    process.exit(0);
  }

  console.error("Style gate failed.\n");
  for (const failure of failures) {
    console.error(`  ${failure.repoPath}  —  ${failure.rule.title}`);
    for (const hit of failure.hits) {
      console.error(`    ${hit.line}:${hit.column}  ${hit.text}`);
      console.error(`        ${hit.fix}`);
      console.error(`        ${hit.source.slice(0, 100)}`);
    }
    console.error("");
  }
  console.error(
    `${failures.length} file/rule combination${failures.length === 1 ? "" : "s"} to fix.\n` +
      `If a line genuinely cannot follow the rule — artwork with its own geometry, a logo that\n` +
      `carries its own stylesheet — add it to the allow-list in this script with the reason.`,
  );
  process.exit(1);
}

main();
