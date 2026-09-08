import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // vendored and generated static files are not ours to lint
    "public/**",
  ]),
  {
    // The full-rights database client ignores every "is this person allowed?"
    // rule in the database. It belongs only in our own API routes and in the
    // nightly jobs, where there is no person on the other end. Anywhere else
    // it would happily fetch a stranger's phone number.
    files: ["src/**/*.{ts,tsx,mts}", "tests/**/*.{ts,tsx}"],
    ignores: [
      "src/app/api/**",
      "src/server/jobs/**",
      "src/server/db/service.ts", // the file itself
      "tests/unit/dal.spec.ts", // proves the runtime guard throws
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/db/service", "**/server/db/service", "./service", "../db/service"],
              message:
                "The full-rights database client is allowed only in src/app/api/** and src/server/jobs/**. Use getServerDbClient() from @/server/db/client instead - it carries the person's own session, so the database's own rules still apply.",
            },
          ],
        },
      ],
    },
  },
  // One mode never reads another mode's code.
  //
  // Plain English: Stay, Buy and Jobs share a shell and nothing else. If Stay
  // could import from Buy, a change made for one would quietly move the other,
  // and the promise that nothing from one mode ever appears inside another
  // would be a hope rather than a rule. Anything genuinely shared between the
  // three belongs in src/features/mode-registry.ts.
  //
  // Three separate blocks, one per mode, because the banned list differs each
  // time. (Build plan Part 3, decision 2.)
  {
    files: ["src/features/stay/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/buy/*", "@/features/jobs/*", "**/features/buy/*", "**/features/jobs/*", "../buy/*", "../jobs/*"],
              message:
                "Stay may not read Buy or Jobs. Anything shared between modes belongs in src/features/mode-registry.ts.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/buy/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/stay/*", "@/features/jobs/*", "**/features/stay/*", "**/features/jobs/*", "../stay/*", "../jobs/*"],
              message:
                "Buy may not read Stay or Jobs. Anything shared between modes belongs in src/features/mode-registry.ts.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/jobs/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/stay/*", "@/features/buy/*", "**/features/stay/*", "**/features/buy/*", "../stay/*", "../buy/*"],
              message:
                "Jobs may not read Stay or Buy. Anything shared between modes belongs in src/features/mode-registry.ts.",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
