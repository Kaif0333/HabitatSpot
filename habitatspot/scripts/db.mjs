// Database helper: one place to see the migrations and to run the two commands
// we ever need. Nothing here touches the live database on its own.
//
// Usage, from the habitatspot/ folder:
//   node scripts/db.mjs list                 show every migration, oldest first
//   node scripts/db.mjs new <name>           create the next empty migration file
//   node scripts/db.mjs push                 apply anything not yet applied
//   node scripts/db.mjs push --dry-run       show what push WOULD do, and stop
//   node scripts/db.mjs types                rewrite src/server/db/types.ts
//   node scripts/db.mjs status               show the project reference and paths
//
// Where things live:
//   · the migrations sit at the REPOSITORY ROOT, in ../supabase/migrations/,
//     not inside habitatspot/. That is where the hosting integration looks for
//     them, so moving them would quietly stop deployments applying them.
//   · the project reference is read from .env.local (falling back to .env, then
//     .env.example): either SUPABASE_PROJECT_REF, or the first part of
//     NEXT_PUBLIC_SUPABASE_URL.
//
// This is a tool, not a gate. It is never part of `npm run gates`.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = resolve(APP_DIR, "..");
const SUPABASE_DIR = join(REPO_ROOT, "supabase");
const MIGRATIONS_DIR = join(SUPABASE_DIR, "migrations");
const TYPES_FILE = join(APP_DIR, "src", "server", "db", "types.ts");

/** Reads NAME=value lines out of an environment file. Quotes are stripped. */
function readEnvFile(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const rawLine of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const at = line.indexOf("=");
    if (at === -1) continue;
    const name = line.slice(0, at).trim();
    let value = line.slice(at + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[name] = value;
  }
  return out;
}

/** The settings, with the real one winning over the example. */
function loadEnv() {
  return {
    ...readEnvFile(join(APP_DIR, ".env.example")),
    ...readEnvFile(join(APP_DIR, ".env")),
    ...readEnvFile(join(APP_DIR, ".env.local")),
    ...process.env,
  };
}

/** The short project reference, e.g. `qejonbtwlpnmlgwgdkyt`. */
function projectRef(env) {
  if (env.SUPABASE_PROJECT_REF) return env.SUPABASE_PROJECT_REF.trim();
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return null;
  try {
    const host = new URL(url).hostname;
    // A placeholder in .env.example must not be mistaken for a real project.
    if (host.startsWith("your-project-ref")) return null;
    return host.split(".")[0] ?? null;
  } catch {
    return null;
  }
}

/** Every migration file, oldest first. */
function migrations() {
  if (!existsSync(MIGRATIONS_DIR)) return [];
  return readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith(".sql"))
    .sort();
}

/** Runs the Supabase command-line tool, showing its output as it goes. */
function runSupabase(args) {
  const result = spawnSync(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["--no-install", "supabase", ...args],
    { cwd: REPO_ROOT, stdio: "inherit" },
  );
  if (result.error) {
    console.error(
      "\nCould not start the Supabase command-line tool.\n" +
        "It is fetched on demand by npx; check the network connection and try again.",
    );
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}

/** Prints the reference and the paths, so a wrong project is obvious. */
function printStatus(env) {
  const ref = projectRef(env);
  console.log("HabitatSpot database");
  console.log(`  project reference : ${ref ?? "not set — see .env.local"}`);
  console.log(`  migrations folder : ${MIGRATIONS_DIR}`);
  console.log(`  config file       : ${join(SUPABASE_DIR, "config.toml")}`);
  console.log(`  generated types   : ${TYPES_FILE}`);
}

function printList() {
  const files = migrations();
  if (files.length === 0) {
    console.log(`No migrations yet in ${MIGRATIONS_DIR}`);
    console.log("Create the first one with:  node scripts/db.mjs new public");
    return;
  }
  console.log(`${files.length} migration${files.length === 1 ? "" : "s"} in ${MIGRATIONS_DIR}\n`);
  for (const file of files) console.log(`  ${file}`);
}

function usage() {
  console.log(
    [
      "Usage: node scripts/db.mjs <command>",
      "",
      "  list              show every migration, oldest first",
      "  new <name>        create the next empty migration file",
      "  push [--dry-run]  apply anything not yet applied to the project",
      "  types             rewrite src/server/db/types.ts from the real tables",
      "  status            show the project reference and the paths in use",
    ].join("\n"),
  );
}

function main() {
  const [command, ...rest] = process.argv.slice(2);
  const env = loadEnv();

  if (!existsSync(SUPABASE_DIR)) {
    console.error(
      `No supabase/ folder at the repository root (${SUPABASE_DIR}).\n` +
        "Run `npx supabase init` there first.",
    );
    process.exit(1);
  }

  switch (command) {
    case "list":
      printList();
      return;

    case "status":
      printStatus(env);
      return;

    case "new": {
      const name = rest[0];
      if (!name) {
        console.error("A name is needed, e.g. `node scripts/db.mjs new public`.");
        process.exit(1);
      }
      runSupabase(["migration", "new", name]);
      return;
    }

    case "push": {
      const ref = projectRef(env);
      if (!ref) {
        console.error(
          "No project reference. Set SUPABASE_PROJECT_REF in .env.local, or\n" +
            "set NEXT_PUBLIC_SUPABASE_URL to the real project address.",
        );
        process.exit(1);
      }
      const dryRun = rest.includes("--dry-run");
      console.log(
        `${dryRun ? "Dry run: " : ""}pushing ${migrations().length} migration(s) to project ${ref}\n`,
      );
      runSupabase([
        "db",
        "push",
        "--project-ref",
        ref,
        ...(dryRun ? ["--dry-run"] : []),
      ]);
      return;
    }

    case "types": {
      const ref = projectRef(env);
      if (!ref) {
        console.error(
          "No project reference. Set SUPABASE_PROJECT_REF in .env.local first.",
        );
        process.exit(1);
      }
      console.log(
        `Writing ${TYPES_FILE} from project ${ref}.\n` +
          "Run this after every migration, and commit the result.\n" +
          "If the command below prints nothing, redirect it yourself:\n" +
          `  npx supabase gen types typescript --project-id ${ref} --schema public > "${TYPES_FILE}"\n`,
      );
      runSupabase([
        "gen",
        "types",
        "typescript",
        "--project-id",
        ref,
        "--schema",
        "public",
      ]);
      return;
    }

    default:
      usage();
      process.exit(command ? 1 : 0);
  }
}

main();
