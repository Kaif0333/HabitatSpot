// The gate line: one command that runs every gate, in order, and stops at the first failure.
// Usage: node scripts/gates.mjs [options]      (or: npm run gates)
//   --list           print the stages and what each one is for, then stop
//   --self-test      prove this runner's own two rules still bite, using fixtures. No build needed
//   --only=a,b       run only these stages
//   --skip=a,b       run everything except these stages
//   --base=<url>     run the browser gates against a server already running at this address
//   --port=<number>  which port this script's own server uses (default 3100, never 3000)
//   --no-serve       never start a server; the browser gates then run only if --base answers
//
// Plain English, because a founder may well read this file:
//
// Every rule this project has ever written down is only a rule if something
// checks it on every change. This file is that something. It runs, in order:
//
//   1. typecheck   every internal link and every type still adds up
//   2. eslint      the code rules, including "the full-rights database key may
//                  only be reached from our own API routes and nightly jobs"
//   3. build       the site actually builds
//   4. secrets     nothing a browser could receive contains a key that must
//                  stay on the server  (this file's own rule — see below)
//   5. exports     the seven review-only pages are not in a production build
//                  (this file's own rule — see below)
//   6. media       every hero loop is complete and inside its size budget
//   7. colours     no colour typed in by hand outside globals.css
//   8. style       no typed millisecond, no banned interface word, no left or
//                  right spacing where a start or end one exists
//   9. unit        the tests, including the seven security tests
//  10. e2e         the browser flows: a stranger's journey through the site,
//                  the keyboard, and every page read by an accessibility
//                  checker in both screens                    (needs a server)
//  11. audit       script budget, accessibility, tap targets, nothing fetched
//                  from a company that is not us              (needs a server)
//  12. shots       the review screenshots                     (needs a server)
//
// Stages 10, 11 and 12 need a running copy of the site. After a successful build
// this script starts one on its own port, uses it, and stops it again. If the
// build did not run, they are skipped and say so rather than failing.
//
// Exits 1 if any stage fails, so the pipeline (.github/workflows/gates.yml)
// runs exactly this one command and needs to know nothing else.
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const APP_DIR = resolve(HERE, "..");
const BUILD_DIR = join(APP_DIR, ".next");

const NODE = process.execPath;
const TSC = join(APP_DIR, "node_modules", "typescript", "bin", "tsc");
const ESLINT = join(APP_DIR, "node_modules", "eslint", "bin", "eslint.js");
const NEXT = join(APP_DIR, "node_modules", "next", "dist", "bin", "next");
const VITEST = join(APP_DIR, "node_modules", "vitest", "vitest.mjs");
const PLAYWRIGHT = join(APP_DIR, "node_modules", "@playwright", "test", "cli.js");

/* ---------------------------------------------------------------------------
   What counts as "the live site" rather than a preview
   ------------------------------------------------------------------------ */

/**
 * Preview and production are two different builds of the same code.
 *
 * The hosting platform sets VERCEL_ENV to `production` only on the live site;
 * a preview deployment and this machine both leave it as something else. That
 * one value decides two things: whether the seven review-only pages are
 * allowed in the build (stage 5), and whether a live payment key is allowed to
 * be in browser code at all (stage 4).
 */
const IS_PRODUCTION_BUILD = process.env.VERCEL_ENV === "production";

/* ---------------------------------------------------------------------------
   Reading the command line
   ------------------------------------------------------------------------ */

const argv = process.argv.slice(2);
const SELF_TEST = argv.includes("--self-test");
const LIST_ONLY = argv.includes("--list");
const NO_SERVE = argv.includes("--no-serve");

function flagValue(name) {
  const found = argv.find((a) => a.startsWith(`--${name}=`));
  return found ? found.slice(name.length + 3) : null;
}

function nameList(name) {
  const raw = flagValue(name);
  if (!raw) return null;
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

const ONLY = nameList("only");
const SKIP = nameList("skip") ?? [];
const GIVEN_BASE = flagValue("base");
const GIVEN_PORT = Number(flagValue("port") ?? 3100) || 3100;

/* ===========================================================================
   Rule of this file, one — no key a browser could read
   ======================================================================== */

/**
 * Which settings hold something that must never leave the server.
 *
 * Matched on the NAME, so a new setting is covered the day it is added
 * without anybody remembering to come back here. `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
 * and `INDEXNOW_KEY` are deliberately not matched: both are public by design.
 */
const SECRET_SETTING_NAME = /(SECRET|SERVICE_ROLE|PRIVATE|PASSWORD|PASSPHRASE|_TOKEN|API_KEY|ACCESS_KEY|_SALT)/i;

/** A NEXT_PUBLIC_ setting reaches the browser, so its name must never say "secret". */
const PUBLIC_NAME_THAT_MUST_NOT_EXIST = /^NEXT_PUBLIC_.*(SECRET|SERVICE_ROLE|PRIVATE|PASSWORD|PASSPHRASE|_SALT|ACCESS_KEY)/i;

/** Too short to search for: a two-letter value would match every file on earth. */
const SHORTEST_SEARCHABLE_VALUE = 12;

/**
 * Shapes that are a key no matter which setting they came from.
 *
 * `preview` on a row means the shape is only a failure when this is NOT the
 * live build — the payment company's live *publishable* key is meant to be in
 * the live site's browser code, and is meant to be nowhere near a preview.
 */
const KEY_SHAPES = [
  { what: "a new-style database secret key (sb_secret_…)", re: /\bsb_secret_[A-Za-z0-9_-]{10,}/g },
  { what: "a live payment secret (sk_live_ / rk_live_)", re: /\b[sr]k_live_[A-Za-z0-9]{10,}/g },
  { what: "a payment webhook secret (whsec_…)", re: /\bwhsec_[A-Za-z0-9]{10,}/g },
  { what: "a cloud storage access key (AKIA…)", re: /\bAKIA[0-9A-Z]{16}\b/g },
  { what: "a private key file", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { what: "a live payment key, in a build that is not the live site", re: /\brzp_live_[A-Za-z0-9]{8,}/g, preview: true },
];

/** A three-part token of the kind the database hands out. */
const TOKEN_SHAPE = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{8,}/g;

/** The two roles a token in browser code is allowed to carry. */
const HARMLESS_TOKEN_ROLES = new Set(["anon", "authenticated"]);

/** Reads the role out of a database token without trusting it for anything. */
function tokenRole(token) {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof json?.role === "string" ? json.role : null;
  } catch {
    return null;
  }
}

/** Every setting this machine or this pipeline can see, as name and value. */
function readSettings() {
  const settings = new Map();
  for (const [name, value] of Object.entries(process.env)) {
    if (typeof value === "string" && value.length > 0) settings.set(name, value);
  }
  // On a developer's machine the real values are in .env.local, which a plain
  // node process does not load. Read it here so the search knows what to look
  // for. Nothing from it is ever printed.
  for (const file of [".env.local", ".env"]) {
    const path = join(APP_DIR, file);
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const match = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
      if (!match) continue;
      const name = match[1];
      let value = match[2].trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (value.length > 0 && !settings.has(name)) settings.set(name, value);
    }
  }
  return settings;
}

/** Every file in the build that a browser could be handed. */
function browserReachableFiles(buildDir) {
  const found = [];
  const walk = (dir, keepAll) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, keepAll);
        continue;
      }
      // Everything under static/ is served to a browser as it stands. Under
      // server/app only the finished pages are: the pre-built HTML and the
      // data the page streams with it.
      if (keepAll || /\.(html|rsc|json|txt|body)$/i.test(entry.name)) found.push(full);
    }
  };
  walk(join(buildDir, "static"), true);
  walk(join(buildDir, "server", "app"), false);
  return found;
}

/**
 * The search itself.
 *
 * Returns a list of plain sentences. A finding names the setting and the file
 * and nothing else — printing the value would put the key in the pipeline's
 * log, which is the very thing this stage exists to prevent.
 */
function findKeysInBrowserFiles({ buildDir, settings, isProduction }) {
  const findings = [];

  // 1. A setting whose name says "secret" must never appear in the browser
  //    part of the build, whatever it is called elsewhere.
  const secretValues = [];
  for (const [name, value] of settings) {
    if (name.startsWith("NEXT_PUBLIC_")) continue;
    if (!SECRET_SETTING_NAME.test(name)) continue;
    if (value.length < SHORTEST_SEARCHABLE_VALUE) continue;
    secretValues.push({ name, value });
  }

  // 2. A NEXT_PUBLIC_ setting is sent to the browser by definition, so one
  //    named like a secret is a mistake before anything is even built.
  for (const [name, value] of settings) {
    if (PUBLIC_NAME_THAT_MUST_NOT_EXIST.test(name)) {
      findings.push(`${name} is a NEXT_PUBLIC_ setting, and everything with that prefix is sent to the browser. Rename it, or move the value to a server-only setting.`);
    }
    if (!name.startsWith("NEXT_PUBLIC_")) continue;
    for (const shape of KEY_SHAPES) {
      if (shape.preview && isProduction) continue;
      if (new RegExp(shape.re.source).test(value)) {
        findings.push(`${name} holds what looks like ${shape.what}, and NEXT_PUBLIC_ settings reach the browser.`);
      }
    }
    for (const token of value.match(TOKEN_SHAPE) ?? []) {
      const role = tokenRole(token);
      if (role && !HARMLESS_TOKEN_ROLES.has(role)) {
        findings.push(`${name} holds a database token whose role is "${role}", and NEXT_PUBLIC_ settings reach the browser. Only anon may be public.`);
      }
    }
  }

  // 3. The build output itself.
  const files = browserReachableFiles(buildDir);
  for (const path of files) {
    let text;
    try {
      text = readFileSync(path, "utf8");
    } catch {
      continue;
    }
    const where = relative(buildDir, path).split("\\").join("/");

    for (const { name } of secretValues) {
      // Compared, never printed.
      const value = settings.get(name);
      if (value && text.includes(value)) {
        findings.push(`the value of ${name} appears in .next/${where}, which a browser can download. Rotate that key today, then find what put it there.`);
      }
    }

    for (const shape of KEY_SHAPES) {
      if (shape.preview && isProduction) continue;
      if (new RegExp(shape.re.source).test(text)) {
        findings.push(`.next/${where} contains ${shape.what}, and a browser can download it.`);
      }
    }

    for (const token of text.match(TOKEN_SHAPE) ?? []) {
      const role = tokenRole(token);
      if (role && !HARMLESS_TOKEN_ROLES.has(role)) {
        findings.push(`.next/${where} contains a database token whose role is "${role}". Only anon may reach a browser — rotate that key today.`);
      }
    }
  }

  return { findings: [...new Set(findings)], filesRead: files.length, settingsWatched: secretValues.length };
}

/* ===========================================================================
   Rule of this file, two — the review pages are not in the live build
   ======================================================================== */

/**
 * The seven pages that exist so the founder can approve a stage, and for no
 * other reason: the visual register, the three export sheets, the token
 * sheet, the motion sheet and the primitives sheet.
 *
 * They are preview-only. Asking a search engine not to index them is a
 * request; leaving them out of the build is a fact.
 */
const REVIEW_ONLY_ROUTES = ["gallery", "icon-export", "og-export", "spot-export", "tokens", "motion", "primitives", "search-bar", "sections"];

/** Which of the review-only pages this build actually contains. */
function reviewPagesInBuild(buildDir) {
  const manifest = join(buildDir, "server", "app-paths-manifest.json");
  const inBuild = new Set();
  if (existsSync(manifest)) {
    let paths = [];
    try {
      paths = Object.keys(JSON.parse(readFileSync(manifest, "utf8")));
    } catch {
      paths = [];
    }
    for (const route of REVIEW_ONLY_ROUTES) {
      if (paths.some((p) => p === `/${route}/page` || p.endsWith(`)/${route}/page`))) inBuild.add(route);
    }
    return { known: true, inBuild: [...inBuild] };
  }
  return { known: false, inBuild: [] };
}

/* ===========================================================================
   Running one stage
   ======================================================================== */

/** Runs a command and lets its own output through, so a failure explains itself. */
function run(command, args, { env } = {}) {
  const result = spawnSync(command, args, {
    cwd: APP_DIR,
    stdio: "inherit",
    env: env ? { ...process.env, ...env } : process.env,
  });
  if (result.error) return { ok: false, note: result.error.message };
  return { ok: result.status === 0, note: result.status === 0 ? "" : `exit code ${result.status}` };
}

/* ---------------------------------------------------------------------------
   A server for the last three stages
   ------------------------------------------------------------------------ */

/** Is anything listening there? */
async function answers(base) {
  try {
    const response = await fetch(base, { redirect: "manual", signal: AbortSignal.timeout(4_000) });
    return response.status > 0;
  } catch {
    return false;
  }
}

/** The first free port at or after `from`. Never 3000 — that is where a developer's own copy runs. */
function freePortFrom(from) {
  const tryPort = (port) =>
    new Promise((done) => {
      const probe = createServer();
      probe.once("error", () => done(false));
      probe.once("listening", () => probe.close(() => done(true)));
      probe.listen(port, "127.0.0.1");
    });
  return (async () => {
    for (let port = Math.max(from, 3100); port < from + 40; port += 1) {
      if (await tryPort(port)) return port;
    }
    return null;
  })();
}

/** Starts the built site, waits for it to answer, and hands back how to stop it. */
async function startBuiltSite(port) {
  // This copy of the site is a PREVIEW, never the live site, and it is
  // reached by the name "localhost". Both matter, and both were measured:
  //
  //  · The last two stages exist to look at the review pages. `src/proxy.ts`
  //    answers a real "page not found" for /gallery and the export sheets
  //    whenever the environment says production, and `next start` on its own
  //    means exactly that. Without the line below the audit skipped those
  //    pages and the twelve review screenshots were pictures of the "page
  //    not found" screen — and both stages still reported ok.
  //
  //  · The map proxy rewrites its style document to our own address, taken
  //    from the request it is answering. A page opened on the other spelling
  //    of this machine counts that address as somebody else's domain, so our
  //    own safety policy refuses the map tiles. One spelling, everywhere.
  const child = spawn(NODE, [NEXT, "start", "-p", String(port)], {
    cwd: APP_DIR,
    stdio: "ignore",
    env: { ...process.env, PORT: String(port), VERCEL_ENV: "preview" },
  });
  const base = `http://localhost:${port}`;
  const giveUpAt = Date.now() + 90_000;
  while (Date.now() < giveUpAt) {
    if (child.exitCode !== null) return { base: null, stop: () => {} };
    if (await answers(base)) {
      return {
        base,
        stop: () => {
          if (process.platform === "win32" && child.pid) {
            spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
          } else {
            child.kill("SIGTERM");
          }
        },
      };
    }
    await new Promise((r) => setTimeout(r, 1_000));
  }
  if (process.platform === "win32" && child.pid) {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
  }
  return { base: null, stop: () => {} };
}

/* ===========================================================================
   The stages, in the order they run
   ======================================================================== */

/** Set by the build stage, read by the two stages that inspect its output. */
let buildRan = existsSync(join(BUILD_DIR, "BUILD_ID"));

const STAGES = [
  {
    name: "typecheck",
    what: "every type and every internal link still adds up",
    run: () => {
      // The framework writes the page and layout prop types (PageProps,
      // LayoutProps, the typed-link union) into .next/types. On a fresh
      // checkout — the pipeline, a new machine — that folder does not exist
      // yet, so the type check would fail on every page before it had a
      // chance. Generate them first; it takes a second.
      const typegen = run(NODE, [NEXT, "typegen"]);
      if (!typegen.ok) return typegen;
      return run(NODE, [TSC, "--noEmit", "-p", "."]);
    },
  },
  {
    name: "eslint",
    what: "the code rules, including where the full-rights database key may be used",
    run: () => run(NODE, [ESLINT]),
  },
  {
    name: "build",
    what: "the site builds",
    run: () => {
      const result = run(NODE, [NEXT, "build"]);
      buildRan = result.ok;
      return result;
    },
  },
  {
    name: "secrets",
    what: "nothing a browser could download contains a key that must stay on the server",
    run: () => {
      if (!buildRan) return { ok: true, skipped: true, note: "no build to read" };
      const { findings, filesRead, settingsWatched } = findKeysInBrowserFiles({
        buildDir: BUILD_DIR,
        settings: readSettings(),
        isProduction: IS_PRODUCTION_BUILD,
      });
      console.log(
        `read ${filesRead} browser file${filesRead === 1 ? "" : "s"} from .next, watching ${settingsWatched} server-only setting${settingsWatched === 1 ? "" : "s"} ` +
          `(${IS_PRODUCTION_BUILD ? "live build" : "preview build"})`,
      );
      for (const line of findings) console.log(`  - ${line}`);
      return { ok: findings.length === 0, note: findings.length === 0 ? "" : `${findings.length} thing${findings.length === 1 ? "" : "s"} found` };
    },
  },
  {
    name: "exports",
    what: "the seven review-only pages are not in a live build",
    run: () => {
      if (!buildRan) return { ok: true, skipped: true, note: "no build to read" };
      const { known, inBuild } = reviewPagesInBuild(BUILD_DIR);
      if (!known) return { ok: true, skipped: true, note: "this build wrote no page list" };
      if (!IS_PRODUCTION_BUILD) {
        console.log(`preview build: ${inBuild.length} of the ${REVIEW_ONLY_ROUTES.length} review pages are in it, which is how a stage gets approved`);
        return { ok: true, note: "" };
      }
      if (inBuild.length === 0) return { ok: true, note: "" };
      console.log(`a live build must not contain: ${inBuild.map((r) => `/${r}`).join(", ")}`);
      console.log("  rename each one's page.tsx to page.preview.tsx — next.config.ts only counts that ending outside the live build");
      return { ok: false, note: `${inBuild.length} review page${inBuild.length === 1 ? "" : "s"} in a live build` };
    },
  },
  {
    name: "media",
    what: "every hero loop is complete, and every picture is inside its budget",
    run: () => run(NODE, [join(HERE, "check-media.mjs")]),
  },
  {
    name: "colours",
    what: "no colour typed in by hand outside globals.css",
    run: () => run(NODE, [join(HERE, "check-colours.mjs")]),
  },
  {
    name: "style",
    what: "no typed millisecond, no banned interface word, no left or right spacing",
    run: () => run(NODE, [join(HERE, "check-style.mjs")]),
  },
  {
    name: "unit",
    what: "the tests, including the seven security tests",
    run: () => run(NODE, [VITEST, "run"]),
  },
  {
    name: "e2e",
    what: "the browser flows, the keyboard, and every page read by an accessibility checker",
    needsServer: true,
    // Against the copy of the site this script started, never one the runner
    // starts for itself — otherwise two builds would race for the same port.
    // Safari's engine is left out on a machine that does not have it; the
    // config says so once and the run carries on with the two Chromium ones.
    run: (base) =>
      run(NODE, [PLAYWRIGHT, "test"], {
        env: {
          PLAYWRIGHT_BASE_URL: base,
          PLAYWRIGHT_QUIET: "1",
          // The report and contact flows write a real ticket. They run only
          // where the database can be written to and the bot check can be
          // confirmed — a developer's machine with .env.local filled in. The
          // pipeline holds neither key on purpose, so there they skip.
          ...(readSettings().has("SUPABASE_SERVICE_ROLE_KEY") && readSettings().has("TURNSTILE_SECRET_KEY")
            ? { E2E_DATABASE_WRITES: "1" }
            : {}),
        },
      }),
  },
  {
    name: "audit",
    what: "script budget, accessibility, tap targets, nothing fetched from anybody but us",
    needsServer: true,
    run: (base) => run(NODE, [join(HERE, "audit.mjs"), base]),
  },
  {
    name: "shots",
    what: "the review screenshots",
    needsServer: true,
    run: (base) => run(NODE, [join(HERE, "shots.mjs"), base]),
  },
];

/* ===========================================================================
   The self-test: prove this file's own two rules still bite
   ======================================================================== */

/**
 * Both rules here are the kind that only ever fire on the worst day of the
 * project, which is exactly when nobody wants to find out they stopped
 * working. So they are run against made-up broken builds every time.
 */
function selfTest() {
  const root = join(APP_DIR, "reports", "gates-self-test");
  rmSync(root, { recursive: true, force: true });

  const write = (path, text) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text, "utf8");
  };

  // A token that says it is the full-rights one. Built here rather than typed
  // in, so this file never contains anything shaped like a real key.
  const part = (obj) => Buffer.from(JSON.stringify(obj), "utf8").toString("base64url");
  const fakeServiceToken = `${part({ alg: "HS256", typ: "JWT" })}.${part({ role: "service_role", iss: "self-test" })}.${"x".repeat(43)}`;
  const fakeAnonToken = `${part({ alg: "HS256", typ: "JWT" })}.${part({ role: "anon", iss: "self-test" })}.${"y".repeat(43)}`;
  const fakeSecretValue = "self-test-value-not-a-real-key-000";

  const cases = [];
  const check = (label, passed, detail) => cases.push({ label, passed, detail });

  // 1 · a full-rights token in a browser file
  const bad1 = join(root, "one", ".next");
  write(join(bad1, "static", "chunks", "app.js"), `const k="${fakeServiceToken}";export default k;`);
  const r1 = findKeysInBrowserFiles({ buildDir: bad1, settings: new Map(), isProduction: false });
  check("a full-rights database token in a browser file is caught", r1.findings.length > 0, r1.findings[0] ?? "nothing found");

  // 2 · a server-only setting's value in a browser file, named but never printed
  const bad2 = join(root, "two", ".next");
  write(join(bad2, "server", "app", "page.html"), `<script>window.x=${JSON.stringify(fakeSecretValue)}</script>`);
  const settings2 = new Map([["RESEND_API_KEY", fakeSecretValue]]);
  const r2 = findKeysInBrowserFiles({ buildDir: bad2, settings: settings2, isProduction: false });
  check("a server-only setting's value in a page is caught", r2.findings.length > 0, r2.findings[0] ?? "nothing found");
  check("the finding names the setting and never prints its value", r2.findings.every((f) => !f.includes(fakeSecretValue)) && r2.findings.some((f) => f.includes("RESEND_API_KEY")), r2.findings[0] ?? "");

  // 3 · a NEXT_PUBLIC_ setting that holds something it should not
  const clean = join(root, "three", ".next");
  write(join(clean, "static", "chunks", "app.js"), `const k="${fakeAnonToken}";export default k;`);
  const settings3 = new Map([["NEXT_PUBLIC_PAYMENTS_SECRET_KEY", "anything"]]);
  const r3 = findKeysInBrowserFiles({ buildDir: clean, settings: settings3, isProduction: false });
  check("a NEXT_PUBLIC_ setting named like a secret is caught", r3.findings.some((f) => f.includes("NEXT_PUBLIC_PAYMENTS_SECRET_KEY")), r3.findings[0] ?? "nothing found");

  // 4 · a clean build passes: the public key is a token too, and must not fire
  const r4 = findKeysInBrowserFiles({ buildDir: clean, settings: new Map([["NEXT_PUBLIC_SUPABASE_ANON_KEY", fakeAnonToken]]), isProduction: false });
  check("the public database key does not fire the rule", r4.findings.length === 0, r4.findings[0] ?? "");

  // 5 · a live payment key is refused in a preview build and allowed in the live one
  const bad5 = join(root, "five", ".next");
  write(join(bad5, "static", "chunks", "pay.js"), `const key="rzp_live_selftest0000";`);
  const preview5 = findKeysInBrowserFiles({ buildDir: bad5, settings: new Map(), isProduction: false });
  const live5 = findKeysInBrowserFiles({ buildDir: bad5, settings: new Map(), isProduction: true });
  check("a live payment key in a preview build is caught", preview5.findings.length > 0, preview5.findings[0] ?? "nothing found");
  check("the same key in the live build is allowed", live5.findings.length === 0, live5.findings[0] ?? "");

  // 6 · the review-only pages
  const withExports = join(root, "six", ".next");
  write(join(withExports, "server", "app-paths-manifest.json"), JSON.stringify({ "/(export)/gallery/page": "app/(export)/gallery/page.js", "/(mode)/[mode]/page": "x" }));
  const six = reviewPagesInBuild(withExports);
  check("a review-only page in the build is spotted", six.inBuild.includes("gallery"), JSON.stringify(six));

  const withoutExports = join(root, "seven", ".next");
  write(join(withoutExports, "server", "app-paths-manifest.json"), JSON.stringify({ "/(mode)/[mode]/page": "x" }));
  const seven = reviewPagesInBuild(withoutExports);
  check("a build without them is clean", seven.known && seven.inBuild.length === 0, JSON.stringify(seven));

  rmSync(root, { recursive: true, force: true });

  console.log("gates --self-test\n");
  for (const c of cases) console.log(`${c.passed ? "ok  " : "FAIL"} ${c.label}${c.passed ? "" : `\n       ${c.detail}`}`);
  const failed = cases.filter((c) => !c.passed).length;
  console.log(`\n${failed === 0 ? `all ${cases.length} checks bite.` : `${failed} of ${cases.length} checks did not bite.`}`);
  process.exit(failed === 0 ? 0 : 1);
}

/* ===========================================================================
   The run
   ======================================================================== */

if (LIST_ONLY) {
  console.log("gate line, in order:\n");
  for (const [i, stage] of STAGES.entries()) {
    console.log(`${String(i + 1).padStart(2)}. ${stage.name.padEnd(10)} ${stage.what}${stage.needsServer ? "  (needs a server)" : ""}`);
  }
  process.exit(0);
}

if (SELF_TEST) selfTest();

const chosen = STAGES.filter((s) => (ONLY ? ONLY.includes(s.name) : true)).filter((s) => !SKIP.includes(s.name));
if (chosen.length === 0) {
  console.error(`No stage matched. Known stages: ${STAGES.map((s) => s.name).join(", ")}`);
  process.exit(1);
}

console.log(`gates: ${chosen.length} stage${chosen.length === 1 ? "" : "s"} — ${chosen.map((s) => s.name).join(" → ")}`);
console.log(`build kind: ${IS_PRODUCTION_BUILD ? "live site" : "preview"}\n`);

const results = [];
let stopServer = () => {};
let serverBase = GIVEN_BASE ?? null;
let exitCode = 0;

for (const stage of chosen) {
  // The last two stages need a copy of the site running. Find one, or start one.
  if (stage.needsServer && !serverBase) {
    if (GIVEN_BASE) serverBase = GIVEN_BASE;
    else if (!NO_SERVE && buildRan) {
      const port = await freePortFrom(GIVEN_PORT);
      if (port) {
        console.log(`\n--- starting the built site on port ${port} ---`);
        const started = await startBuiltSite(port);
        serverBase = started.base;
        stopServer = started.stop;
      }
    }
  }
  if (stage.needsServer) {
    const reachable = serverBase ? await answers(serverBase) : false;
    if (!reachable) {
      results.push({ name: stage.name, state: "skipped", note: "no server to read" });
      console.log(`\n--- ${stage.name} — skipped, no server to read ---`);
      continue;
    }
  }

  console.log(`\n--- ${stage.name} — ${stage.what} ---`);
  const started = Date.now();
  const result = await stage.run(serverBase);
  const seconds = Math.round((Date.now() - started) / 1000);
  if (result.skipped) {
    results.push({ name: stage.name, state: "skipped", note: result.note ?? "" });
    console.log(`skipped: ${result.note ?? ""}`);
    continue;
  }
  results.push({ name: stage.name, state: result.ok ? "ok" : "failed", note: result.note ?? "", seconds });
  if (!result.ok) {
    exitCode = 1;
    break;
  }
}

stopServer();

console.log("\n────────────────────────────────────────");
for (const r of results) {
  const state = r.state === "ok" ? "ok  " : r.state === "skipped" ? "skip" : "FAIL";
  console.log(`${state} ${r.name.padEnd(10)}${r.seconds !== undefined ? `${String(r.seconds).padStart(4)}s` : "     "}  ${r.note}`);
}
const notRun = chosen.length - results.length;
if (exitCode === 0) {
  console.log(`\ngates: every stage that ran is green (${results.filter((r) => r.state === "ok").length} passed, ${results.filter((r) => r.state === "skipped").length} skipped).`);
} else {
  const failed = results.find((r) => r.state === "failed");
  console.log(`\ngates: ${failed?.name} failed, so the ${notRun} stage${notRun === 1 ? "" : "s"} after it did not run. Fix that one and run again.`);
}
process.exit(exitCode);
