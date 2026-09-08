// Media gate: every hero loop in public/media must ship a complete, honest set of files,
// and no picture anywhere in public/ may be heavier than 400 KB.
// Usage: node scripts/check-media.mjs [mediaDir] [publicDir]
//        (defaults: habitatspot/public/media and habitatspot/public)
//
// Reads only; nothing is written and no server is needed. For every manifest.json it checks:
//   1. all four videos exist  - desktop.mp4, desktop.av1.mp4, mobile.mp4, mobile.av1.mp4
//   2. both posters exist     - poster.webp, poster-mobile.webp
//   3. no video file is over the 1.5 MB budget (1,572,864 bytes)
//   4. every byte count written in the manifest matches the file on disk
//   5. a 16:9 / 9:16 pairing, if declared, points at folders that exist and agree
// Any aspect ratio is fine (16:9, 9:16, 1:1) - only the file set and the numbers are checked.
// Then, separately:
//   6. every picture served from public/ is 400 KB or less (build plan, 7.4)
// Exits 1 if anything fails, so it can sit in the gate line beside tsc and eslint.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mediaDir = process.argv[2] ? resolve(process.argv[2]) : join(APP_DIR, "public", "media");
const publicDir = process.argv[3] ? resolve(process.argv[3]) : join(APP_DIR, "public");

/** The Blueprint budget: 1.5 MB per video file, H.264 and AV1 alike. */
const BUDGET_BYTES = 1_572_864;

/**
 * The picture budget: 400 KB for anything served from public/.
 *
 * Plain English: a picture heavier than this is a picture nobody on a phone
 * will wait for. Masters live in ../assets and are converted on the way in,
 * so a fat file in public/ nearly always means a step was skipped.
 */
const IMAGE_BUDGET_BYTES = 409_600;
const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg"];
const REQUIRED_VIDEOS = ["desktop.mp4", "desktop.av1.mp4", "mobile.mp4", "mobile.av1.mp4"];
const REQUIRED_POSTERS = ["poster.webp", "poster-mobile.webp"];

/** Every manifest.json under `dir`, deepest folders included. */
function findManifests(dir) {
  let found = [];
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found = found.concat(findManifests(full));
    else if (entry.name === "manifest.json") found.push(full);
  }
  return found;
}

function bytesOnDisk(path) {
  try {
    const s = statSync(path);
    return s.isFile() ? s.size : null;
  } catch {
    return null;
  }
}

function kb(n) {
  return `${Math.round(n / 1024).toLocaleString("en-GB")} KB`;
}

/** Turn "…/public/media/stay/curtain-loop" into "/media/stay/curtain-loop". */
function webPath(dir) {
  const rel = relative(join(APP_DIR, "public"), dir).split("\\").join("/");
  return rel.startsWith("..") ? dir.split("\\").join("/") : `/${rel}`;
}

const manifests = findManifests(mediaDir);
if (manifests.length === 0) {
  console.error(`No manifest.json found under ${mediaDir}`);
  process.exit(1);
}

const failures = [];
const loops = new Map(); // web path -> parsed manifest, for the pairing check

for (const manifestPath of manifests) {
  const dir = dirname(manifestPath);
  const label = webPath(dir);
  const failuresBefore = failures.length;
  const fail = (message) => failures.push(`${label}: ${message}`);

  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch (e) {
    fail(`manifest.json cannot be read (${e.message})`);
    console.log(`FAIL ${label}  unreadable manifest`);
    continue;
  }
  loops.set(label, manifest);

  const listed = manifest.files && typeof manifest.files === "object" ? manifest.files : {};
  if (Object.keys(listed).length === 0) fail("manifest.json lists no files");

  // 1 + 2: the required set is on disk and named in the manifest.
  const missing = new Set();
  for (const name of [...REQUIRED_VIDEOS, ...REQUIRED_POSTERS]) {
    if (bytesOnDisk(join(dir, name)) === null) {
      missing.add(name);
      fail(`${name} is missing from the folder`);
    } else if (!(name in listed)) {
      fail(`${name} is on disk but not listed in manifest.json`);
    }
  }

  // 3 + 4: every listed file exists, matches its recorded size, and stays under budget.
  let biggest = 0;
  for (const [name, entry] of Object.entries(listed)) {
    const size = bytesOnDisk(join(dir, name));
    if (size === null) {
      if (!missing.has(name)) fail(`manifest.json lists ${name}, which is not in the folder`);
      continue;
    }
    if (typeof entry?.bytes !== "number") fail(`${name} has no byte count in manifest.json`);
    else if (entry.bytes !== size) fail(`${name} is ${kb(size)} on disk but manifest.json says ${kb(entry.bytes)}`);
    const isVideo = name.endsWith(".mp4");
    if (isVideo) {
      biggest = Math.max(biggest, size);
      if (size > BUDGET_BYTES) fail(`${name} is ${kb(size)}, over the ${kb(BUDGET_BYTES)} budget`);
    }
  }

  // The script that writes the manifest records anything it could not squeeze; that list must be empty.
  if (Array.isArray(manifest.overBudget) && manifest.overBudget.length > 0) {
    fail(`manifest.json still reports over-budget files: ${manifest.overBudget.join(", ")}`);
  }

  const shape = manifest.sizes?.desktop ? `${manifest.sizes.desktop.width}x${manifest.sizes.desktop.height}` : "?";
  const verdict = failures.length === failuresBefore ? "ok  " : "FAIL";
  console.log(`${verdict} ${label}  ${shape}  largest video ${kb(biggest)}`);
}

// 5: a declared pairing must point at a folder that exists and names the same two folders back.
for (const [label, manifest] of loops) {
  const pair = manifest.pair;
  if (!pair) continue;
  const fail = (message) => failures.push(`${label}: ${message}`);
  if (!pair.desktop || !pair.mobile) {
    fail("manifest.pair must name both a desktop and a mobile folder");
    continue;
  }
  if (pair.desktop !== label && pair.mobile !== label) {
    fail(`manifest.pair names ${pair.desktop} and ${pair.mobile}, neither of which is this folder`);
    continue;
  }
  const otherLabel = pair.desktop === label ? pair.mobile : pair.desktop;
  const other = loops.get(otherLabel);
  if (!other) {
    fail(`manifest.pair points at ${otherLabel}, which has no manifest.json`);
    continue;
  }
  if (other.pair?.desktop !== pair.desktop || other.pair?.mobile !== pair.mobile) {
    fail(`manifest.pair disagrees with ${otherLabel}; re-run video_prep.py with --pair on both folders`);
  }
}

// 6: no picture served from public/ is over the 400 KB budget.
/** Every picture under `dir`, however deep. */
function findImages(dir) {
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
      found = found.concat(findImages(full));
      continue;
    }
    const lower = entry.name.toLowerCase();
    if (IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext))) found.push(full);
  }
  return found;
}

const images = findImages(publicDir);
const heavy = [];
let heaviest = 0;
for (const path of images) {
  const size = bytesOnDisk(path);
  if (size === null) continue;
  heaviest = Math.max(heaviest, size);
  if (size > IMAGE_BUDGET_BYTES) heavy.push({ path, size });
}
heavy.sort((a, b) => b.size - a.size);
for (const { path, size } of heavy) {
  failures.push(`${webPath(path)}: picture is ${kb(size)}, over the ${kb(IMAGE_BUDGET_BYTES)} budget`);
}
console.log(
  `${heavy.length === 0 ? "ok  " : "FAIL"} pictures in public/  ${images.length} checked  largest ${kb(heaviest)}  budget ${kb(IMAGE_BUDGET_BYTES)}`,
);

console.log("");
if (failures.length > 0) {
  console.log(`check-media: ${failures.length} problem${failures.length === 1 ? "" : "s"} in ${manifests.length} loop${manifests.length === 1 ? "" : "s"} and ${images.length} picture${images.length === 1 ? "" : "s"}`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log(
  `check-media: ${manifests.length} loop${manifests.length === 1 ? "" : "s"} checked, all complete and under ${kb(BUDGET_BYTES)}; ` +
    `${images.length} picture${images.length === 1 ? "" : "s"} in public/, all under ${kb(IMAGE_BUDGET_BYTES)}.`,
);
