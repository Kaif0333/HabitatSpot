// Colour gate: no typed-in colour anywhere under src/, except globals.css.
// Usage: node scripts/check-colours.mjs [--why]   (--why also lists the allow-list)
//
// Plain English: the whole site takes its colours from one file,
// src/app/globals.css. A colour typed straight into a page or a component
// (a "#e76f51", an "rgba(...)", an "hsl(...)") is invisible to the mode
// switch and to the dark theme, so it is the one thing that quietly breaks
// the design system. This script reads every file under src/ and fails if
// it finds one.
//
// Reads only; nothing is written and no server is needed. Exits 1 on a hit,
// so it can sit in the gate line beside tsc and eslint.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = join(APP_DIR, "src");

/** The one file where a raw colour value is allowed to live. */
const TOKEN_FILE = "src/app/globals.css";

/** File types worth reading. Everything else under src/ is skipped. */
const EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css"];

/**
 * What counts as a typed-in colour.
 *  - a hex value: #fff, #ffff, #ffffff, #ffffffff
 *  - a colour function: rgb() rgba() hsl() hsla() oklch() oklab()
 * The look-behind blocks a letter directly in front of the function name, so
 * "srgb(" is not mistaken for "rgb(" — but an underscore is allowed, because
 * that is how a colour is written inside a Tailwind square-bracket value
 * (shadow-[0_6px_16px_rgba(...)]).
 */
const COLOUR_PATTERN =
  /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|(?<![a-zA-Z])(?:rgba?|hsla?|oklch|oklab)\s*\(/g;

/**
 * The allow-list, written out file by file on purpose: a folder-wide pass
 * would let a new file slip in unnoticed, and this list is meant to shrink.
 *
 * Nearly all of it is `src/components/visuals/**` — the 34 approved code
 * visuals. Those are artwork, not interface: a canvas, a WebGL material and
 * an SVG master shape all take a colour value, and none of them can read a
 * Tailwind class. Several of them read the token first and keep the brand
 * value only as the fallback for the very first frame.
 *
 * Each entry says why. An entry marked "temporary" has a ticket that removes
 * it; when that lands, the entry is deleted from this list. Run this script
 * with --why to see the list, and it warns about any entry that no longer
 * has a colour in it, so stale lines do not pile up.
 */
const ALLOWED = [
  // --- outside the visuals folder ------------------------------------------
  {
    file: "src/app/layout.tsx",
    why: "the browser tab colour: the tab bar is painted before any stylesheet loads, so it must be a plain value",
  },
  {
    file: "src/lib/mode.ts",
    why: "the mode registry keeps each mode's three brand values for code that cannot read a class (the tab colour, the share images, the canvas visuals)",
  },
  {
    file: "src/app/(export)/icon-export/IconExportSheet.tsx",
    why: "the app-icon export sheet: it forces one mode's values on the sheet so an exported PNG never depends on what the visitor last picked",
  },
  {
    file: "src/app/(export)/spot-export/SpotExportSheet.tsx",
    why: "the mascot export sheet: one value named in a comment, for the same reason",
  },
  {
    file: "src/gallery/registries/svg.tsx",
    why: "a value quoted inside the plain-English note the founder reads in the gallery",
  },
  {
    file: "src/gallery/GalleryClient.tsx",
    why: "the gallery's own dark review stage, which is deliberately not one of the three modes",
  },

  // --- visuals/brand: glass, clay shading and the share-image composer ------
  { file: "src/components/visuals/brand/LiquidGlassToggle.tsx", why: "glass: translucent layers and the toggle's own icon fills" },
  { file: "src/components/visuals/brand/MaskedContactChip.tsx", why: "glass: translucent layers" },
  { file: "src/components/visuals/brand/OgComposer.tsx", why: "share images are drawn on a canvas, which takes values, not classes" },
  {
    file: "src/components/brand/ogTemplate.tsx",
    why: "the flat twin of that composer: the share-picture renderer has no stylesheet at all, so it is handed the same token values as plain numbers",
  },
  { file: "src/components/visuals/brand/PricingHeroCard.tsx", why: "clay shading: translucent highlight and shadow layers" },
  { file: "src/components/visuals/brand/StoryVideoDemo.tsx", why: "the translucent scrim over the video still" },
  { file: "src/components/visuals/brand/ToggleIcons.tsx", why: "vector artwork: the three mode icons carry their own fills" },

  // --- visuals/stay, buy, jobs --------------------------------------------
  { file: "src/components/visuals/stay/SunCalendarMorph.tsx", why: "the sun-to-calendar drawing: gradient stops and translucent light" },
  { file: "src/components/visuals/buy/ComparePlotSlabs.tsx", why: "clay shading on the land slabs" },
  { file: "src/components/visuals/jobs/ApplyPhone.tsx", why: "the phone mock-up: screen glass and bezel shading" },
  { file: "src/components/visuals/jobs/EmployerPostIllustration.tsx", why: "clay shading on the drawn objects" },
  { file: "src/components/visuals/jobs/GlassStreaksBackdrop.tsx", why: "the glass streaks backdrop is built entirely from translucent layers" },
  { file: "src/components/visuals/jobs/NeverPayCard.tsx", why: "clay shading and the translucent warning wash" },

  // --- visuals/maps --------------------------------------------------------
  { file: "src/components/visuals/maps/mapShared.tsx", why: "the map style sheet: the map library is handed colour values, never classes" },
  { file: "src/components/visuals/maps/PlotOutliner.tsx", why: "the plot outline is drawn on a canvas" },

  // --- visuals/spot (the mascot) ------------------------------------------
  { file: "src/components/visuals/spot/SpotCanvas.tsx", why: "the mascot is painted on a canvas" },
  { file: "src/components/visuals/spot/SpotFlat.tsx", why: "the flat mascot artwork carries its own fills" },
  { file: "src/components/visuals/spot/useSpotTokens.ts", why: "reads the tokens at runtime and keeps the brand values as the first-frame fallback" },
  { file: "src/components/visuals/spot/scenes/SceneProps.tsx", why: "clay shading on the scene props" },
  { file: "src/components/visuals/spot/scenes/SpotScene.tsx", why: "the scene's translucent ground shadow" },

  // --- visuals/svg (vector masters) ---------------------------------------
  { file: "src/components/visuals/svg/AppIcon3D.tsx", why: "vector artwork: the app icon master" },
  { file: "src/components/visuals/svg/AppIconPreview.tsx", why: "vector artwork: the app icon preview and its shading" },
  { file: "src/components/visuals/svg/Badges.tsx", why: "temporary: an inline drop shadow. Replace with shadow-hs-rest, then delete this line" },
  { file: "src/components/visuals/svg/ChatBubbles.tsx", why: "the bubble's translucent shadow" },
  { file: "src/components/visuals/svg/ClayDefs.tsx", why: "the shared clay lighting definitions every drawn object reuses" },
  { file: "src/components/visuals/svg/DefaultAvatars.tsx", why: "vector artwork: the drawn default avatars" },
  { file: "src/components/visuals/svg/DocumentsFolder.tsx", why: "vector artwork: the documents folder" },
  { file: "src/components/visuals/svg/HowItWorksSteps.tsx", why: "vector artwork: the three step drawings" },
  { file: "src/components/visuals/svg/LogoMark.tsx", why: "vector artwork: the logo master, which is also printed on its own" },
  { file: "src/components/visuals/svg/LogoSystemDemo.tsx", why: "the logo card, which shows the printed-on-its-own values deliberately" },
  { file: "src/components/visuals/svg/MapPins.tsx", why: "vector artwork: the pin masters, exported to PNG as well as drawn" },
  { file: "src/components/visuals/svg/NoPhotoCard.tsx", why: "vector artwork: the no-photo placeholder" },

  // --- visuals/three (3D) --------------------------------------------------
  { file: "src/components/visuals/three/DeedCard3D.tsx", why: "a 3D material takes a colour value, not a class" },
  { file: "src/components/visuals/three/RootTriptych.tsx", why: "a 3D material takes a colour value, not a class" },
  { file: "src/components/visuals/three/deedTexture.ts", why: "the deed texture is painted on a canvas and handed to the 3D scene" },
  { file: "src/components/visuals/three/useHsTokens.ts", why: "reads the tokens at runtime and keeps the brand values as the first-frame fallback" },
];

const ALLOWED_SET = new Set(ALLOWED.map((entry) => entry.file));

/** Every readable file under src/, as a path with forward slashes. */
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

/** Every typed-in colour in one file, with its line and column. */
function findColours(text) {
  const hits = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    COLOUR_PATTERN.lastIndex = 0;
    let match;
    while ((match = COLOUR_PATTERN.exec(line)) !== null) {
      hits.push({ line: index + 1, column: match.index + 1, text: match[0], source: line.trim() });
    }
  });
  return hits;
}

function main() {
  const explain = process.argv.includes("--why");

  try {
    statSync(SRC_DIR);
  } catch {
    console.error(`No src folder at ${SRC_DIR}. Run this from the app, or pass the right path.`);
    process.exit(1);
  }

  if (explain) {
    console.log(`Allow-list (${ALLOWED.length} files):`);
    for (const entry of ALLOWED) console.log(`  ${entry.file}\n      ${entry.why}`);
    console.log("");
  }

  const files = collect(SRC_DIR);
  const failures = [];
  const stillNeeded = new Set();
  let checked = 0;

  for (const full of files) {
    const repoPath = asRepoPath(full);
    if (repoPath === TOKEN_FILE) continue;

    const hits = findColours(readFileSync(full, "utf8"));
    if (hits.length === 0) continue;

    if (ALLOWED_SET.has(repoPath)) {
      stillNeeded.add(repoPath);
      continue;
    }
    checked += 1;
    failures.push({ repoPath, hits });
  }

  // An allow-list line that no longer has a colour behind it is dead weight.
  const stale = ALLOWED.filter((entry) => !stillNeeded.has(entry.file));
  if (stale.length > 0) {
    console.warn("Allow-list lines that are no longer needed — please delete them:");
    for (const entry of stale) console.warn(`  ${entry.file}`);
    console.warn("");
  }

  if (failures.length === 0) {
    console.log(
      `Colour gate passed. ${files.length} files read, ${ALLOWED.length} on the allow-list, no typed-in colour outside ${TOKEN_FILE}.`,
    );
    process.exit(0);
  }

  console.error("Typed-in colours found. Colour comes from a token, never from a value:\n");
  for (const failure of failures) {
    console.error(`  ${failure.repoPath}`);
    for (const hit of failure.hits) {
      console.error(`    ${hit.line}:${hit.column}  ${hit.text}   ${hit.source.slice(0, 100)}`);
    }
    console.error("");
  }
  console.error(
    `${checked} file${checked === 1 ? "" : "s"} with a typed-in colour.\n` +
      `Fix it one of two ways:\n` +
      `  1. Use a class: bg-hs-accent, text-hs-ink, shadow-hs-lift, border-hs-line, …\n` +
      `     If the setting you need has no class, add it to ${TOKEN_FILE} (both halves:\n` +
      `     the --hs-… value and the matching --color-hs-… / --radius-hs-… line).\n` +
      `  2. If it is artwork that genuinely cannot read a class — a canvas, a 3D material,\n` +
      `     an SVG master — add the file to the allow-list in this script with the reason.`,
  );
  process.exit(1);
}

main();
